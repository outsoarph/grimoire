import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createVerificationReport, type ExpectedVerificationCheck, type RedactedLogEvidence, type TestFirstEvidence, type VerificationAcceptanceCriterion, type VerificationAcceptanceEvidence, type VerificationCheckEvidence, type VerificationReport } from "../../core/src/verification.ts";
import { validateMissionManifest, type MissionManifest, type MissionPolicyContext } from "../../core/src/mission.ts";
import type { RuntimeCheckCommand } from "../../core/src/runtime.ts";
import { matchesWriteScope } from "../../core/src/artifacts.ts";
import { listWorktreeChangedPaths, WorktreeError } from "../../git/src/worktree.ts";

const MAX_GIT_TIMEOUT_MS = 15_000;
const MAX_TIMER_MS = 2_147_483_647;

export interface IndependentVerificationRequest {
  manifestValue: unknown;
  policy: MissionPolicyContext;
  repositoryRoot: string;
  worktreePath: string;
  reviewedRef: string;
  acceptanceCriteria: VerificationAcceptanceCriterion[];
  acceptanceEvidence: VerificationAcceptanceEvidence[];
  testFirstEvidence?: TestFirstEvidence;
}

export type IndependentVerificationResult =
  | { ok: true; report: VerificationReport }
  | { ok: false; code: string; message: string; report?: VerificationReport };

interface GitResult {
  status: number | null;
  stdout: string;
}

interface ResolvedChecks {
  expected: ExpectedVerificationCheck[];
  commands: Map<string, RuntimeCheckCommand>;
  complete: boolean;
}

function git(cwd: string, args: readonly string[], timeoutMs = MAX_GIT_TIMEOUT_MS): GitResult {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1) throw new Error("The Git operation requires remaining verification time.");
  const result = spawnSync("git", ["-C", cwd, ...args], {
    encoding: "utf8",
    shell: false,
    timeout: Math.min(MAX_GIT_TIMEOUT_MS, timeoutMs),
    killSignal: "SIGKILL",
    windowsHide: true,
    env: { PATH: process.env.PATH ?? "", LANG: "C", LC_ALL: "C" },
  });
  if (result.error || result.status === null) throw new Error("A bounded Git verification operation failed.");
  return { status: result.status, stdout: result.stdout };
}

function gitUntil(cwd: string, args: readonly string[], deadlineMs: number): GitResult {
  return git(cwd, args, Math.min(MAX_GIT_TIMEOUT_MS, deadlineMs - Date.now()));
}

function scalar(value: string): string {
  return value.replace(/\r?\n$/, "");
}

function cleanWorktree(path: string, deadlineMs: number): boolean {
  const status = gitUntil(path, ["status", "--porcelain=v1", "--untracked-files=all"], deadlineMs).stdout;
  const untracked = gitUntil(path, ["ls-files", "--others", "-z"], deadlineMs).stdout;
  return status.length === 0 && untracked.length === 0;
}

function commandDigest(checkId: string, step: number, argv: readonly string[], timeoutMs: number): string {
  return "sha256:" + createHash("sha256").update(JSON.stringify([checkId, step, argv, timeoutMs])).digest("hex");
}

function resolveChecks(mission: MissionManifest, policy: MissionPolicyContext): ResolvedChecks {
  const expected: ExpectedVerificationCheck[] = [];
  const commands = new Map<string, RuntimeCheckCommand>();
  let complete = true;
  const definitions = policy.approvalContext.trustedCheckDefinitions;
  for (const checkId of mission.checks) {
    const raw = definitions.get(checkId);
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      expected.push({ checkId, step: 1, commandDigest: null, timeoutMs: 1, unavailableReason: "The reviewed registry definition is missing." });
      complete = false;
      continue;
    }
    const definition = raw as { state?: unknown; steps?: unknown };
    if (definition.state !== "executable" || !Array.isArray(definition.steps) || definition.steps.length === 0) {
      expected.push({ checkId, step: 1, commandDigest: null, timeoutMs: 1, unavailableReason: "The reviewed registry definition is not executable." });
      complete = false;
      continue;
    }
    for (const [index, rawStep] of definition.steps.entries()) {
      if (typeof rawStep !== "object" || rawStep === null || Array.isArray(rawStep)) {
        expected.push({ checkId, step: index + 1, commandDigest: null, timeoutMs: 1, unavailableReason: "The reviewed registry step is malformed." });
        complete = false;
        continue;
      }
      const step = rawStep as { argv?: unknown; timeoutMs?: unknown };
      if (!Array.isArray(step.argv) || step.argv.length === 0 ||
          step.argv.some(argument => typeof argument !== "string" || argument.includes("\0")) ||
          typeof step.argv[0] !== "string" || step.argv[0].length === 0 ||
          !Number.isSafeInteger(step.timeoutMs) || (step.timeoutMs as number) < 1 || (step.timeoutMs as number) > MAX_TIMER_MS) {
        expected.push({ checkId, step: index + 1, commandDigest: null, timeoutMs: 1, unavailableReason: "The reviewed registry step is invalid." });
        complete = false;
        continue;
      }
      const argv = [...step.argv] as string[];
      const timeoutMs = step.timeoutMs as number;
      const commandDigestValue = commandDigest(checkId, index + 1, argv, timeoutMs);
      const command: RuntimeCheckCommand = { checkId, step: index + 1, argv, timeoutMs, commandDigest: commandDigestValue };
      expected.push({ checkId, step: index + 1, commandDigest: commandDigestValue, timeoutMs });
      commands.set(`${checkId}\0${index + 1}`, command);
    }
  }
  return { expected, commands, complete };
}

function redactLog(value: string): string {
  return value
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "[REDACTED PRIVATE KEY]")
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{16,})\b/g, "[REDACTED TOKEN]")
    .replace(/\bBearer\s+\S+/gi, "Bearer [REDACTED]")
    .replace(/((?:api[_-]?key|access[_-]?token|password|secret)\s*[:=]\s*)(["']?)[^\s"',;]+/gi, "$1$2[REDACTED]");
}

function logEvidence(content: string): RedactedLogEvidence {
  const ref = "sha256:" + createHash("sha256").update(content).digest("hex");
  return { ref, redacted: true, content };
}

function verifyTestFirstEvidence(
  worktreePath: string,
  reviewedRef: string,
  writePaths: readonly string[],
  evidence: TestFirstEvidence | undefined,
  deadlineMs: number,
  authorizedReviewers: ReadonlySet<string>,
): boolean {
  if (!evidence) return false;
  if (evidence.kind === "reviewed-exception") {
    return authorizedReviewers.has(evidence.reviewer) && evidence.reason.trim().length >= 10 && evidence.reviewRef.trim().length >= 8;
  }
  if (!matchesWriteScope(evidence.testPath, writePaths) || !matchesWriteScope(evidence.implementationPath, writePaths)) return false;
  try {
    if (gitUntil(worktreePath, ["merge-base", "--is-ancestor", evidence.testCommit, evidence.implementationCommit], deadlineMs).status !== 0 ||
        gitUntil(worktreePath, ["merge-base", "--is-ancestor", evidence.implementationCommit, reviewedRef], deadlineMs).status !== 0) return false;
    return gitUntil(worktreePath, ["cat-file", "-e", `${evidence.testCommit}:${evidence.testPath}`], deadlineMs).status === 0 &&
      gitUntil(worktreePath, ["cat-file", "-e", `${evidence.implementationCommit}:${evidence.implementationPath}`], deadlineMs).status === 0;
  } catch {
    return false;
  }
}

function runCommand(
  command: RuntimeCheckCommand,
  mission: MissionManifest,
  evaluatedRef: string,
  worktreePath: string,
  timeoutMs: number,
): { result: VerificationCheckEvidence; log: RedactedLogEvidence } {
  const commandStartedAt = Date.now();
  const result = spawnSync(command.argv[0]!, command.argv.slice(1), {
    cwd: worktreePath,
    shell: false,
    timeout: Math.min(command.timeoutMs, timeoutMs),
    killSignal: "SIGKILL",
    windowsHide: true,
    encoding: "utf8",
    maxBuffer: 1_048_576,
    env: { PATH: process.env.PATH ?? "", LANG: "C", LC_ALL: "C" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const finishedAt = Date.now();
  const status = !result.error && result.status === 0 && !result.signal ? "passed" : "failed";
  const content = redactLog(JSON.stringify({
    stdout: typeof result.stdout === "string" ? result.stdout : "",
    stderr: typeof result.stderr === "string" ? result.stderr : "",
    error: result.error?.message ?? "",
  }));
  const log = logEvidence(content);
  return {
    result: {
      runId: mission.runId,
      baseCommit: mission.baseCommit,
      evaluatedRef,
      checkId: command.checkId,
      step: command.step,
      commandDigest: command.commandDigest,
      status,
      startedAt: new Date(commandStartedAt).toISOString(),
      finishedAt: new Date(finishedAt).toISOString(),
      observedAt: new Date(finishedAt).toISOString(),
      exitCode: result.status,
      redactedLogRef: log.ref,
    },
    log,
  };
}

function markdownCell(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/`/g, "&#96;").replace(/\|/g, "&#124;").replace(/[\r\n]+/g, " ");
}

/** Render the generated verification receipt as the reviewable `verification.md` artifact. */
export function renderVerificationReport(report: VerificationReport): string {
  const state = report.automatedStatus === "passed"
    ? "verified (human acceptance pending)"
    : report.blockers.some(blocker => blocker.code === "CHECK_FAILED") ? "failed" : "blocked";
  const lines = [
    "# Verification report",
    "",
    `**State:** ${state}`,
    `**Run:** \`${markdownCell(report.runId)}\` · **Change/task:** \`${markdownCell(report.changeId)}\` / \`${markdownCell(report.taskId)}\``,
    `**Approval digest:** \`${markdownCell(report.approvalDigest)}\``,
    `**Base:** \`${markdownCell(report.baseCommit)}\``,
    `**Reviewed/evaluated ref:** \`${markdownCell(report.reviewedRef)}\``,
    `**Verification window:** ${markdownCell(report.startedAt)} to ${markdownCell(report.completedAt)}`,
    `**Human acceptance:** ${report.humanAcceptance.status}`,
    "",
    "## Registered checks",
    "",
    "| Check | Status | Exit code | Started | Finished | Redacted log |",
    "|---|---|---:|---|---|---|",
    ...report.checks.map(check => `| ${markdownCell(check.checkId)} step ${check.step} · \`${markdownCell(check.commandDigest ?? "unavailable")}\` | ${check.status} | ${check.exitCode ?? "—"} | ${markdownCell(check.startedAt ?? "not run")} | ${markdownCell(check.finishedAt ?? "not run")} | ${markdownCell(check.redactedLogRef ?? "—")} |`),
    "",
    "## Changed paths",
    "",
    "**Approved write scope:**",
    ...(report.writePaths.length ? report.writePaths.map(path => `- \`${markdownCell(path)}\``) : ["- No write paths declared."]),
    "",
    "**Changed paths:**",
    ...(report.changedPaths.length ? report.changedPaths.map(path => `- \`${markdownCell(path)}\`${report.outOfScopePaths.includes(path) ? " (outside approved scope)" : ""}`) : ["- No changed paths detected."]),
    "",
    "## Acceptance mapping",
    "",
    ...report.acceptanceCriteria.map(criterion => {
      const evidence = report.acceptanceEvidence.filter(item => item.criterionId === criterion.criterionId)
        .flatMap(item => item.evidenceRefs);
      return `- \`${markdownCell(criterion.criterionId)}\` (${criterion.evidenceType}): ${evidence.length ? evidence.map(reference => `\`${markdownCell(reference)}\``).join(", ") : "missing"}`;
    }),
    "",
    "## Test-first evidence",
    "",
    `**Commit/path evidence check:** ${report.testFirstEvidenceValidated ? "passed" : "failed"}`,
    ...(report.testFirstEvidence?.kind === "test-first"
      ? [`Test commit \`${markdownCell(report.testFirstEvidence.testCommit)}\` contains \`${markdownCell(report.testFirstEvidence.testPath)}\`; implementation commit \`${markdownCell(report.testFirstEvidence.implementationCommit)}\` contains \`${markdownCell(report.testFirstEvidence.implementationPath)}\`.`]
      : report.testFirstEvidence?.kind === "reviewed-exception"
        ? [`Reviewed exception by \`${markdownCell(report.testFirstEvidence.reviewer)}\`: ${markdownCell(report.testFirstEvidence.reason)} (${markdownCell(report.testFirstEvidence.reviewRef)}).`]
        : ["- Missing."]),
    "",
    "## Blockers",
    "",
    ...(report.blockers.length ? report.blockers.map(blocker => `- **${markdownCell(blocker.code)}:** ${markdownCell(blocker.message)}`) : ["- None." ]),
    "",
    "Redacted log contents are returned with the receipt and addressed by the content hashes shown above. This report records automated verification only; it does not approve, merge or accept the change.",
    "",
  ];
  return lines.join("\n");
}

/** Independently run the reviewed local check registry on an exact, clean evaluated ref. */
export function runIndependentVerification(request: IndependentVerificationRequest): IndependentVerificationResult {
  const validation = validateMissionManifest(request.manifestValue, request.policy);
  if (!validation.ok) return { ok: false, code: validation.code, message: validation.message };
  const mission = validation.mission;
  let repositoryRoot: string;
  let worktreePath: string;
  try {
    repositoryRoot = realpathSync(request.repositoryRoot);
    if (repositoryRoot !== realpathSync(request.policy.approvalContext.root)) throw new Error("Approval repository mismatch");
    worktreePath = realpathSync(request.worktreePath);
  } catch {
    return { ok: false, code: "VERIFICATION_REPOSITORY_MISMATCH", message: "The approval repository or evaluated worktree could not be verified." };
  }
  if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(request.reviewedRef)) {
    return { ok: false, code: "VERIFICATION_REF_INVALID", message: "The reviewed ref must be a full commit SHA." };
  }
  const deadlineMs = Math.min(Date.parse(mission.deadline), Date.now() + mission.budget.wallSeconds * 1_000);
  try {
    const topLevel = scalar(gitUntil(worktreePath, ["rev-parse", "--show-toplevel"], deadlineMs).stdout);
    const head = scalar(gitUntil(worktreePath, ["rev-parse", "HEAD"], deadlineMs).stdout);
    if (realpathSync(topLevel) !== worktreePath || head !== request.reviewedRef) {
      return { ok: false, code: "VERIFICATION_REF_MISMATCH", message: "The worktree does not match the exact reviewed ref." };
    }
    if (gitUntil(worktreePath, ["cat-file", "-e", `${mission.baseCommit}^{commit}`], deadlineMs).status !== 0 ||
        gitUntil(worktreePath, ["merge-base", "--is-ancestor", mission.baseCommit, request.reviewedRef], deadlineMs).status !== 0) {
      return { ok: false, code: "VERIFICATION_BASE_MISMATCH", message: "The reviewed ref does not descend from the approved base." };
    }
    if (!cleanWorktree(worktreePath, deadlineMs)) {
      return { ok: false, code: "VERIFICATION_WORKTREE_DIRTY", message: "Independent verification requires a clean worktree at the reviewed ref." };
    }
  } catch {
    return { ok: false, code: deadlineMs <= Date.now() ? "VERIFICATION_TIMEOUT" : "VERIFICATION_GIT_FAILED", message: "The reviewed worktree could not be verified within its bounded time." };
  }

  const checks = resolveChecks(mission, request.policy);
  const startedAt = new Date().toISOString();
  let changedPaths: string[];
  try {
    changedPaths = listWorktreeChangedPaths(worktreePath, mission.baseCommit, deadlineMs - Date.now());
  } catch {
    return { ok: false, code: deadlineMs <= Date.now() ? "VERIFICATION_TIMEOUT" : "VERIFICATION_DIFF_FAILED", message: "The evaluated ref diff could not be inspected." };
  }
  const checkResults: VerificationCheckEvidence[] = [];
  const redactedLogs: RedactedLogEvidence[] = [];
  const failedIds = new Set<string>();
  for (const expected of checks.expected) {
    const key = `${expected.checkId}\0${expected.step}`;
    const command = checks.commands.get(key);
    const observedAt = new Date().toISOString();
    if (!command) continue;
    if (failedIds.has(expected.checkId) || deadlineMs <= Date.now()) {
      checkResults.push({
        runId: mission.runId,
        baseCommit: mission.baseCommit,
        evaluatedRef: request.reviewedRef,
        checkId: expected.checkId,
        step: expected.step,
        commandDigest: expected.commandDigest,
        status: "not-run",
        startedAt: null,
        finishedAt: null,
        observedAt,
        exitCode: null,
        reason: failedIds.has(expected.checkId) ? "A prior step for this check failed." : "The verification deadline expired before this step started.",
      });
      continue;
    }
    const result = runCommand(command, mission, request.reviewedRef, worktreePath, deadlineMs - Date.now());
    checkResults.push(result.result);
    redactedLogs.push(result.log);
    if (result.result.status === "failed") failedIds.add(expected.checkId);
  }
  let scopeDiffVerified = true;
  try {
    changedPaths = listWorktreeChangedPaths(worktreePath, mission.baseCommit, deadlineMs - Date.now());
  } catch {
    scopeDiffVerified = false;
  }
  let evaluatedTreeClean = false;
  try {
    evaluatedTreeClean = scalar(gitUntil(worktreePath, ["rev-parse", "HEAD"], deadlineMs).stdout) === request.reviewedRef && cleanWorktree(worktreePath, deadlineMs);
  } catch {
    evaluatedTreeClean = false;
  }
  const testFirstEvidenceValid = verifyTestFirstEvidence(
    worktreePath,
    request.reviewedRef,
    mission.writePaths,
    request.testFirstEvidence,
    deadlineMs,
    request.policy.approvalContext.authorizedReviewers,
  );
  const completedAt = new Date().toISOString();
  const report = createVerificationReport({
    runId: mission.runId,
    changeId: mission.changeId,
    taskId: mission.taskId,
    approvalDigest: mission.approvalDigest,
    baseCommit: mission.baseCommit,
    reviewedRef: request.reviewedRef,
    evaluatedRef: request.reviewedRef,
    startedAt,
    completedAt,
    expectedChecks: checks.expected,
    checkResults,
    redactedLogs,
    changedPaths,
    writePaths: mission.writePaths,
    acceptanceCriteria: request.acceptanceCriteria,
    acceptanceEvidence: request.acceptanceEvidence,
    ...(request.testFirstEvidence ? { testFirstEvidence: request.testFirstEvidence } : {}),
    authorizedReviewers: [...request.policy.approvalContext.authorizedReviewers],
    registryComplete: checks.complete,
    evaluatedTreeClean,
    testFirstEvidenceValid,
    scopeDiffVerified,
    verificationDeadlineMet: Date.now() <= deadlineMs,
  });
  return report.readyForHumanReview
    ? { ok: true, report }
    : { ok: false, code: "VERIFICATION_BLOCKED", message: "Independent verification recorded blockers; human acceptance remains pending.", report };
}
