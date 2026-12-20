import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { isAbsolute, relative, sep } from "node:path";
import { createVerificationReport, type AcceptanceEvidenceType, type ExpectedVerificationCheck, type RedactedLogEvidence, type TestFirstEvidence, type VerificationAcceptanceCriterion, type VerificationAcceptanceEvidence, type VerificationCheckEvidence, type VerificationReport } from "../../core/src/verification.ts";
import { validateMissionManifest, type MissionManifest, type MissionPolicyContext } from "../../core/src/mission.ts";
import { callBounded, resolveCheckCommands, validCapabilities } from "./mission-runner.ts";
import type { RuntimeAdapter, RuntimeCapabilities, RuntimeCheckCommand, RuntimeCheckReceipt } from "../../core/src/runtime.ts";
import { matchesWriteScope } from "../../core/src/artifacts.ts";
import { listWorktreeChangedPaths, WorktreeError } from "../../git/src/worktree.ts";

const MAX_GIT_TIMEOUT_MS = 15_000;

export interface IndependentVerificationRequest {
  manifestValue: unknown;
  policy: MissionPolicyContext;
  runtime: RuntimeAdapter;
  repositoryRoot: string;
  worktreePath: string;
  reviewedRef: string;
  acceptanceEvidence: VerificationAcceptanceEvidence[];
  testFirstEvidence?: TestFirstEvidence;
}

export type IndependentVerificationResult =
  | { ok: true; report: VerificationReport }
  | { ok: false; code: string; message: string; report?: VerificationReport; indeterminate?: boolean };

interface GitResult {
  status: number | null;
  stdout: string;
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

function isWithin(root: string, candidate: string): boolean {
  const pathFromRoot = relative(root, candidate);
  return pathFromRoot === "" || (pathFromRoot !== ".." && !pathFromRoot.startsWith(`..${sep}`) && !isAbsolute(pathFromRoot));
}

function copyMission(mission: MissionManifest): MissionManifest {
  return {
    ...mission,
    contextRefs: [...mission.contextRefs],
    writePaths: [...mission.writePaths],
    checks: [...mission.checks],
    budget: { ...mission.budget },
    remoteEffects: [...mission.remoteEffects],
  };
}

function resolveChecks(mission: MissionManifest, policy: MissionPolicyContext): {
  expected: ExpectedVerificationCheck[];
  commands: Map<string, RuntimeCheckCommand>;
  complete: boolean;
} {
  const resolution = resolveCheckCommands(mission, policy);
  if (!resolution.ok) {
    return {
      expected: mission.checks.map(checkId => ({
        checkId,
        step: 1,
        commandDigest: null,
        timeoutMs: 1,
        unavailableReason: resolution.code,
      })),
      commands: new Map(),
      complete: false,
    };
  }
  if (resolution.commands.some(command => !isAbsolute(command.argv[0]!))) {
    return {
      expected: resolution.commands.map(command => ({
        checkId: command.checkId,
        step: command.step,
        commandDigest: null,
        timeoutMs: command.timeoutMs,
        unavailableReason: "CHECK_EXECUTABLE_UNTRUSTED",
      })),
      commands: new Map(),
      complete: false,
    };
  }
  return {
    expected: resolution.commands.map(command => ({
      checkId: command.checkId,
      step: command.step,
      commandDigest: command.commandDigest,
      timeoutMs: command.timeoutMs,
    })),
    commands: new Map(resolution.commands.map(command => [`${command.checkId}\0${command.step}`, command])),
    complete: true,
  };
}

function redactLog(value: string): string {
  return value
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "[REDACTED PRIVATE KEY]")
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{16,})\b/g, "[REDACTED TOKEN]")
    .replace(/\bBearer\s+"(?:\\.|[^"\\])*"/gi, "Bearer [REDACTED]")
    .replace(/\bBearer\s+'(?:\\.|[^'\\])*'/gi, "Bearer [REDACTED]")
    .replace(/\bBearer\s+\S+/gi, "Bearer [REDACTED]")
    .replace(/((?:api[_-]?key|access[_-]?token|password|secret)\s*[:=]\s*)"(?:\\.|[^"\\])*"/gi, '$1"[REDACTED]"')
    .replace(/((?:api[_-]?key|access[_-]?token|password|secret)\s*[:=]\s*)'(?:\\.|[^'\\])*'/gi, "$1'[REDACTED]'")
    .replace(/((?:api[_-]?key|access[_-]?token|password|secret)\s*[:=]\s*)(?!["']?\[REDACTED(?: [A-Z]+)*\])[^\s"',;]+/gi, "$1[REDACTED]");
}

function logEvidence(content: string): RedactedLogEvidence {
  const ref = "sha256:" + createHash("sha256").update(content).digest("hex");
  return { ref, redacted: true, content };
}

function checkEvidenceFromRuntime(
  value: unknown,
  mission: MissionManifest,
  evaluatedRef: string,
): { checks: VerificationCheckEvidence[]; logs: RedactedLogEvidence[] } {
  const checks: VerificationCheckEvidence[] = [];
  const logs: RedactedLogEvidence[] = [];
  if (!Array.isArray(value)) return { checks, logs };
  for (const item of value) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) continue;
    const receipt = item as Partial<RuntimeCheckReceipt>;
    if (typeof receipt.checkId !== "string" || !Number.isSafeInteger(receipt.step)) continue;
    const status = receipt.status === "passed" || receipt.status === "failed" || receipt.status === "not-run"
      ? receipt.status
      : "failed";
    let redactedLogRef: string | undefined;
    if (status !== "not-run" && typeof receipt.stdoutSummary === "string" && typeof receipt.stderrSummary === "string") {
      const log = logEvidence(redactLog(`stdout:\n${receipt.stdoutSummary}\nstderr:\n${receipt.stderrSummary}`));
      logs.push(log);
      redactedLogRef = log.ref;
    }
    checks.push({
      runId: typeof receipt.runId === "string" ? receipt.runId : "",
      baseCommit: typeof receipt.baseCommit === "string" ? receipt.baseCommit : "",
      evaluatedRef,
      checkId: receipt.checkId,
      step: receipt.step as number,
      commandDigest: typeof receipt.commandDigest === "string" ? receipt.commandDigest : null,
      status,
      startedAt: status === "not-run" ? null : typeof receipt.startedAt === "string" ? receipt.startedAt : null,
      finishedAt: status === "not-run" ? null : typeof receipt.finishedAt === "string" ? receipt.finishedAt : null,
      observedAt: new Date().toISOString(),
      exitCode: status === "not-run" || receipt.exitCode === null ? null : typeof receipt.exitCode === "number" ? receipt.exitCode : null,
      ...(redactedLogRef ? { redactedLogRef } : {}),
      ...(status === "not-run" ? { reason: "The trusted runtime recorded this check as not run." } : {}),
    });
  }
  return { checks, logs };
}

function verifyTestFirstEvidence(
  worktreePath: string,
  baseCommit: string,
  reviewedRef: string,
  writePaths: readonly string[],
  evidence: TestFirstEvidence | undefined,
  deadlineMs: number,
  authorizedReviewers: ReadonlySet<string>,
): boolean {
  if (!evidence) return false;
  if (evidence.kind === "reviewed-exception") {
    return typeof evidence.reviewer === "string" && authorizedReviewers.has(evidence.reviewer) &&
      typeof evidence.reason === "string" && evidence.reason.trim().length >= 10 &&
      typeof evidence.reviewRef === "string" && evidence.reviewRef.trim().length >= 8;
  }
  if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(evidence.testCommit) ||
      !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(evidence.implementationCommit) ||
      evidence.testCommit === evidence.implementationCommit) return false;
  if (!matchesWriteScope(evidence.testPath, writePaths) || !matchesWriteScope(evidence.implementationPath, writePaths)) return false;
  try {
    if (gitUntil(worktreePath, ["merge-base", "--is-ancestor", baseCommit, evidence.testCommit], deadlineMs).status !== 0 ||
        gitUntil(worktreePath, ["merge-base", "--is-ancestor", evidence.testCommit, evidence.implementationCommit], deadlineMs).status !== 0 ||
        gitUntil(worktreePath, ["merge-base", "--is-ancestor", evidence.implementationCommit, reviewedRef], deadlineMs).status !== 0) return false;
    const testPathChanged = scalar(gitUntil(worktreePath, ["diff-tree", "--no-commit-id", "--name-only", "-r", "--first-parent", evidence.testCommit, "--", evidence.testPath], deadlineMs).stdout) === evidence.testPath;
    const implementationPathChanged = scalar(gitUntil(worktreePath, ["diff-tree", "--no-commit-id", "--name-only", "-r", "--first-parent", evidence.implementationCommit, "--", evidence.implementationPath], deadlineMs).stdout) === evidence.implementationPath;
    return testPathChanged && implementationPathChanged &&
      gitUntil(worktreePath, ["cat-file", "-e", `${evidence.testCommit}:${evidence.testPath}`], deadlineMs).status === 0 &&
      gitUntil(worktreePath, ["cat-file", "-e", `${evidence.implementationCommit}:${evidence.implementationPath}`], deadlineMs).status === 0;
  } catch {
    return false;
  }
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
export async function runIndependentVerification(request: IndependentVerificationRequest): Promise<IndependentVerificationResult> {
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
  if (isWithin(repositoryRoot, worktreePath)) {
    return { ok: false, code: "VERIFICATION_SOURCE_CHECKOUT_REJECTED", message: "Independent verification requires a separate worktree outside the source checkout." };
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
  const acceptanceCriteria: VerificationAcceptanceCriterion[] = validation.task.acceptance.map(criterion => ({
    criterionId: criterion.criterionId,
    evidenceType: criterion.evidenceType as AcceptanceEvidenceType,
  }));
  let changedPaths: string[];
  try {
    changedPaths = listWorktreeChangedPaths(worktreePath, mission.baseCommit, deadlineMs - Date.now());
  } catch {
    return { ok: false, code: deadlineMs <= Date.now() ? "VERIFICATION_TIMEOUT" : "VERIFICATION_DIFF_FAILED", message: "The evaluated ref diff could not be inspected." };
  }
  let checkResults: VerificationCheckEvidence[] = [];
  let redactedLogs: RedactedLogEvidence[] = [];
  let verificationDeadlineMet = true;
  if (checks.complete && checks.expected.length > 0) {
    if (request.runtime.runtimeId !== mission.runtime) {
      return { ok: false, code: "VERIFICATION_RUNTIME_MISMATCH", message: "The verification runtime does not match the validated mission." };
    }
    const capabilityTimeoutMs = deadlineMs - Date.now();
    if (capabilityTimeoutMs <= 0) {
      verificationDeadlineMet = false;
    } else {
      const capabilityController = new AbortController();
      const capabilityCall = await callBounded(
        deadlineMs,
        capabilityController,
        () => request.runtime.capabilities(copyMission(mission), capabilityTimeoutMs, capabilityController.signal),
      );
      if (!capabilityCall.ok) {
        return {
          ok: false,
          code: capabilityCall.indeterminate ? "VERIFICATION_RUNTIME_INDETERMINATE" : "VERIFICATION_RUNTIME_CAPABILITY_FAILED",
          message: capabilityCall.indeterminate
            ? "The verification runtime did not settle its capability probe after cancellation."
            : "The verification runtime capability check failed before checks could run.",
          ...(capabilityCall.indeterminate ? { indeterminate: true } : {}),
        };
      }
      const capabilities: RuntimeCapabilities = capabilityCall.value;
      if (!validCapabilities(capabilities, mission, capabilityTimeoutMs) || !capabilities.available ||
          !capabilities.networkDenyEnforced || !capabilities.filesystemSandboxEnforced ||
          !capabilities.supportsCancellation || capabilities.maximumWallSeconds < mission.budget.wallSeconds) {
        return { ok: false, code: "VERIFICATION_RUNTIME_UNSAFE", message: "The verification runtime cannot prove network isolation, workspace containment, cancellation and budget enforcement for this mission." };
      }
      if (Date.now() >= deadlineMs) {
        verificationDeadlineMet = false;
      } else {
        const checkController = new AbortController();
        const checkStartedAt = Date.now();
        const checkCall = await callBounded(
          deadlineMs,
          checkController,
          () => request.runtime.runChecks(
            copyMission(mission),
            worktreePath,
            [...checks.commands.values()].map(command => ({ ...command, argv: [...command.argv] })),
            deadlineMs - Date.now(),
            checkController.signal,
          ),
        );
        if (!checkCall.ok && checkCall.indeterminate) {
          return {
            ok: false,
            code: "VERIFICATION_RUNTIME_INDETERMINATE",
            message: "The verification runtime did not acknowledge that the complete check process tree stopped; final evidence was not collected.",
            indeterminate: true,
          };
        }
        if (!checkCall.ok) {
          verificationDeadlineMet = !checkCall.timedOut && Date.now() <= deadlineMs;
        } else {
          const runtimeEvidence = checkEvidenceFromRuntime(checkCall.value, mission, request.reviewedRef);
          checkResults = runtimeEvidence.checks;
          redactedLogs = runtimeEvidence.logs;
          verificationDeadlineMet = Date.now() <= deadlineMs;
        }
        if (checkStartedAt >= deadlineMs) verificationDeadlineMet = false;
      }
    }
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
    mission.baseCommit,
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
    acceptanceCriteria,
    acceptanceEvidence: request.acceptanceEvidence,
    ...(request.testFirstEvidence ? { testFirstEvidence: request.testFirstEvidence } : {}),
    authorizedReviewers: [...request.policy.approvalContext.authorizedReviewers],
    registryComplete: checks.complete,
    evaluatedTreeClean,
    testFirstEvidenceValid,
    scopeDiffVerified,
    verificationDeadlineMet: verificationDeadlineMet && Date.now() <= deadlineMs,
  });
  return report.readyForHumanReview
    ? { ok: true, report }
    : { ok: false, code: "VERIFICATION_BLOCKED", message: "Independent verification recorded blockers; human acceptance remains pending.", report };
}
