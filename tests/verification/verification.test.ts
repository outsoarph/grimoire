import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createScopeApproval, type ApprovalEvaluationContext } from "../../packages/core/src/approval.ts";
import { createMissionManifest, type MissionManifest, type MissionPolicyContext } from "../../packages/core/src/mission.ts";
import { runtimeMissionBinding, type RuntimeAdapter, type RuntimeCapabilities, type RuntimeCheckCommand, type RuntimeCheckReceipt, type RuntimeReceipt } from "../../packages/core/src/runtime.ts";
import {
  createVerificationReport,
  type VerificationAcceptanceCriterion,
  type VerificationAcceptanceEvidence,
  type VerificationEvidenceInput,
} from "../../packages/core/src/verification.ts";
import { renderVerificationReport, runIndependentVerification } from "../../packages/cli/src/verification-runner.ts";
import type { ChangeBundlePaths } from "../../packages/core/src/artifacts.ts";

const baseCommit = "1".repeat(40);
const reviewedRef = "2".repeat(40);
const approvalDigest = "sha256:" + "a".repeat(64);
const logText = "unit check passed\n";
const logRef = "sha256:" + createHash("sha256").update(logText).digest("hex");
const generatedAt = "2026-12-21T00:00:00.000Z";

function receipt(overrides: Partial<VerificationEvidenceInput> = {}): VerificationEvidenceInput {
  const acceptanceCriteria: VerificationAcceptanceCriterion[] = [
    { criterionId: "T007-AC-01", evidenceType: "automated" },
    { criterionId: "T007-AC-03", evidenceType: "manual" },
  ];
  return {
    runId: "run-11111111-1111-4111-8111-111111111111",
    changeId: "chg-11111111-1111-4111-8111-111111111111",
    taskId: "T007",
    approvalDigest,
    baseCommit,
    reviewedRef,
    evaluatedRef: reviewedRef,
    startedAt: "2026-12-21T00:00:00.000Z",
    completedAt: generatedAt,
    expectedChecks: [
      { checkId: "unit", step: 1, commandDigest: "sha256:" + "b".repeat(64), timeoutMs: 10_000 },
      { checkId: "contract", step: 1, commandDigest: "sha256:" + "c".repeat(64), timeoutMs: 10_000 },
    ],
    checkResults: [
      {
        runId: "run-11111111-1111-4111-8111-111111111111",
        baseCommit,
        evaluatedRef: reviewedRef,
        checkId: "unit",
        step: 1,
        commandDigest: "sha256:" + "b".repeat(64),
        status: "passed",
        startedAt: "2026-12-21T00:00:00.000Z",
        finishedAt: generatedAt,
        observedAt: generatedAt,
        exitCode: 0,
        redactedLogRef: logRef,
      },
      {
        runId: "run-11111111-1111-4111-8111-111111111111",
        baseCommit,
        evaluatedRef: reviewedRef,
        checkId: "contract",
        step: 1,
        commandDigest: "sha256:" + "c".repeat(64),
        status: "passed",
        startedAt: "2026-12-21T00:00:00.000Z",
        finishedAt: generatedAt,
        observedAt: generatedAt,
        exitCode: 0,
        redactedLogRef: logRef,
      },
    ],
    redactedLogs: [{ ref: logRef, redacted: true, content: logText }],
    changedPaths: ["packages/core/src/verification.ts"],
    writePaths: ["packages/core/**", "packages/cli/**", "tests/verification/**"],
    acceptanceCriteria,
    acceptanceEvidence: [
      { criterionId: "T007-AC-01", evidenceType: "automated", evidenceRefs: ["check:unit:1", `log:${logRef}`] },
      { criterionId: "T007-AC-03", evidenceType: "manual", evidenceRefs: ["manual:maintainer-review"] },
    ],
    testFirstEvidence: {
      kind: "test-first",
      testCommit: baseCommit,
      testPath: "tests/verification/verification.test.ts",
      implementationCommit: reviewedRef,
      implementationPath: "packages/core/src/verification.ts",
    },
    authorizedReviewers: ["maintainer"],
    registryComplete: true,
    evaluatedTreeClean: true,
    testFirstEvidenceValid: true,
    scopeDiffVerified: true,
    verificationDeadlineMet: true,
    ...overrides,
  };
}

interface RunnerScenario {
  temp: string;
  repository: string;
  worktree: string;
  mission: MissionManifest;
  policy: MissionPolicyContext;
  testCommit: string;
  reviewedRef: string;
  runtime: VerificationRuntime;
}

interface VerificationRuntimeOptions {
  networkDenyEnforced?: boolean;
  filesystemSandboxEnforced?: boolean;
  supportsCancellation?: boolean;
  failedChecks?: readonly string[];
  delayMs?: number;
  hangAfterAbort?: boolean;
  mutateWorktree?: boolean;
  identicalOutput?: boolean;
  unitOutput?: string;
}

class VerificationRuntime implements RuntimeAdapter {
  readonly runtimeId = "fake";
  checksStarted = 0;
  private readonly options: VerificationRuntimeOptions;

  constructor(options: VerificationRuntimeOptions = {}) {
    this.options = options;
  }

  async capabilities(mission: MissionManifest, timeoutMs: number, _signal: AbortSignal): Promise<RuntimeCapabilities> {
    return {
      runtimeId: this.runtimeId,
      available: true,
      maximumWallSeconds: 120,
      supportsCancellation: this.options.supportsCancellation ?? true,
      networkDenyEnforced: this.options.networkDenyEnforced ?? true,
      filesystemSandboxEnforced: this.options.filesystemSandboxEnforced ?? true,
      binding: runtimeMissionBinding(mission, timeoutMs),
    };
  }

  async start(mission: MissionManifest, _workspace: string, _timeoutMs: number, _signal: AbortSignal): Promise<RuntimeReceipt> {
    return {
      runId: mission.runId,
      status: "completed",
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      exitCode: 0,
      processId: null,
      stdoutSummary: "",
      stderrSummary: "",
    };
  }

  async runChecks(
    mission: MissionManifest,
    workspace: string,
    checks: readonly RuntimeCheckCommand[],
    _timeoutMs: number,
    signal: AbortSignal,
  ): Promise<RuntimeCheckReceipt[]> {
    this.checksStarted += 1;
    if (this.options.hangAfterAbort) {
      return new Promise(resolve => {
        const timer = setTimeout(() => resolve([]), 10_000);
        timer.unref();
      });
    }
    if (this.options.delayMs !== undefined) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, this.options.delayMs);
        signal.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(new Error("Verification runtime stopped the check process tree."));
        }, { once: true });
      });
    }
    if (this.options.mutateWorktree) writeFileSync(join(workspace, "src/first/generated.txt"), "sandboxed check output\n");
    return checks.map(command => {
      const failed = this.options.failedChecks?.includes(command.checkId) ?? false;
      const output = this.options.unitOutput ?? (this.options.identicalOutput
        ? "shared check output\n"
        : command.checkId === "unit" ? "ghp_ABCDEFGHIJKLMNOPQRSTUVWXYZ123456\n" : "contract passed\n");
      const now = new Date().toISOString();
      return {
        runId: mission.runId,
        baseCommit: mission.baseCommit,
        checkId: command.checkId,
        step: command.step,
        commandDigest: command.commandDigest,
        status: failed ? "failed" as const : "passed" as const,
        startedAt: now,
        finishedAt: now,
        exitCode: failed ? 1 : 0,
        stdoutSummary: output,
        stderrSummary: "",
      };
    });
  }
}

function git(repository: string, ...args: string[]): string {
  return execFileSync("git", ["-C", repository, ...args], { encoding: "utf8" }).trim();
}

function createRunnerScenario(
  changedPath = "src/first/result.txt",
  budgetSeconds = 30,
  executable = process.execPath,
  options: VerificationRuntimeOptions = {},
  preexistingTest = false,
): RunnerScenario {
  const temp = mkdtempSync(join(tmpdir(), "grimoire-verification-"));
  const repository = join(temp, "repository");
  mkdirSync(repository);
  git(repository, "init", "--quiet");
  git(repository, "config", "user.name", "Verification Fixture");
  git(repository, "config", "user.email", "verification-fixture@example.invalid");
  mkdirSync(join(repository, "src/first"), { recursive: true });
  if (preexistingTest) writeFileSync(join(repository, "src/first/verification.test.js"), "// test predates implementation\n");
  writeFileSync(join(repository, "src/base.txt"), "base checkout\n");
  git(repository, "add", "--all");
  git(repository, "commit", "--quiet", "-m", "approved base");
  const baseCommit = git(repository, "rev-parse", "HEAD");

  const fixtureRoot = new URL("../../fixtures/artifacts/valid/", import.meta.url);
  cpSync(fixtureRoot, repository, { recursive: true });
  const changePath = join(repository, "change.json");
  const change = JSON.parse(readFileSync(changePath, "utf8")) as Record<string, unknown>;
  change.baseCommit = baseCommit;
  writeFileSync(changePath, JSON.stringify(change, null, 2) + "\n");
  const taskGraphPath = join(repository, "tasks.json");
  const taskGraph = JSON.parse(readFileSync(taskGraphPath, "utf8")) as { tasks: Array<{ id: string; checks: string[] }> };
  const task = taskGraph.tasks.find(item => item.id === "T001");
  assert.ok(task);
  task.checks = ["unit", "contract"];
  writeFileSync(taskGraphPath, JSON.stringify(taskGraph, null, 2) + "\n");
  const definitions = new Map<string, unknown>([
    ["unit", { state: "executable", steps: [{ argv: [executable, "-e", "unit"], timeoutMs: 5_000 }] }],
    ["contract", { state: "executable", steps: [{ argv: [process.execPath, "-e", "contract"], timeoutMs: 5_000 }] }],
  ]);
  git(repository, "add", "--all");
  git(repository, "commit", "--quiet", "-m", "validated verification task");
  const headCommit = git(repository, "rev-parse", "HEAD");
  const paths: ChangeBundlePaths = {
    change: "change.json",
    proposal: "proposal.md",
    baseline: "baseline.md",
    taskGraph: "tasks.json",
    design: "design.md",
    plan: "plan.md",
    deltas: ["specs/core/delta.md"],
    approvalInputs: { constitution: "constitution.md", standards: ["standard.md"], policies: ["policy.md"], configs: ["config.json"] },
    registeredCheckIds: new Set(["unit", "contract"]),
  };
  const approvalContext: ApprovalEvaluationContext = {
    root: repository,
    paths,
    trustedCheckDefinitions: definitions,
    gate: "spec",
    currentCommit: headCommit,
    mode: "local",
    trust: "explicit-local-human",
    authorizedReviewers: new Set(["maintainer"]),
  };
  const approvalRecord = createScopeApproval({
    root: repository,
    paths,
    trustedCheckDefinitions: definitions,
    gate: "spec",
    currentCommit: headCommit,
    reviewer: "maintainer",
    decision: "approved",
  });
  const now = Date.now();
  const policy: MissionPolicyContext = {
    approvalRecord,
    approvalContext,
    configuredRuntime: "fake",
    maximumWallSeconds: 60,
    maximumAttempts: 1,
    now,
  };
  const created = createMissionManifest({
    runId: "run-11111111-1111-4111-8111-111111111111",
    repoId: "verification-fixture",
    taskId: "T001",
    runtime: "fake",
    contextRefs: ["proposal.md", "tasks.json"],
    deadline: new Date(now + budgetSeconds * 1_000 - 100).toISOString(),
    maxAttempts: 1,
    budget: { wallSeconds: budgetSeconds },
    networkPolicy: "deny-by-default",
    remoteEffects: [],
  }, policy);
  assert.equal(created.ok, true, created.ok ? undefined : created.message);
  if (!created.ok) throw new Error(created.message);

  const worktree = join(temp, "worktree");
  execFileSync("git", ["clone", "--quiet", repository, worktree]);
  git(worktree, "config", "user.name", "Verification Fixture");
  git(worktree, "config", "user.email", "verification-fixture@example.invalid");
  git(worktree, "checkout", "--quiet", "--detach", baseCommit);
  if (!preexistingTest) {
    mkdirSync(join(worktree, "src/first"), { recursive: true });
    writeFileSync(join(worktree, "src/first/verification.test.js"), "// test added before implementation\n");
    git(worktree, "add", "--", "src/first/verification.test.js");
    git(worktree, "commit", "--quiet", "-m", "add verification test first");
  }
  const testCommit = git(worktree, "rev-parse", "HEAD");
  mkdirSync(join(worktree, changedPath, ".."), { recursive: true });
  writeFileSync(join(worktree, changedPath), "reviewed implementation\n");
  git(worktree, "add", "--all");
  git(worktree, "commit", "--quiet", "-m", "implement after verification test");
  const reviewedRef = git(worktree, "rev-parse", "HEAD");
  return { temp, repository, worktree, mission: created.mission, policy, testCommit, reviewedRef, runtime: new VerificationRuntime(options) };
}

function closeRunnerScenario(scenario: RunnerScenario): void {
  rmSync(scenario.temp, { recursive: true, force: true });
}

function acceptanceInputs(): { acceptanceEvidence: VerificationAcceptanceEvidence[] } {
  return {
    acceptanceEvidence: [{
      criterionId: "T001-AC-01",
      evidenceType: "automated",
      evidenceRefs: ["check:unit:1", "check:contract:1"],
    }],
  };
}

function testFirstEvidence(scenario: RunnerScenario, implementationPath = "src/first/result.txt"): NonNullable<VerificationEvidenceInput["testFirstEvidence"]> {
  return {
    kind: "test-first",
    testCommit: scenario.testCommit,
    testPath: "src/first/verification.test.js",
    implementationCommit: scenario.reviewedRef,
    implementationPath,
  };
}

test("passing evidence binds exact checks and ref while leaving human acceptance pending", () => {
  const report = createVerificationReport(receipt());
  assert.equal(report.automatedStatus, "passed");
  assert.equal(report.readyForHumanReview, true, JSON.stringify(report.blockers));
  assert.equal(report.evaluatedRef, reviewedRef);
  assert.equal(report.checks.length, 2);
  assert.deepEqual(report.outOfScopePaths, []);
  assert.deepEqual(report.writePaths, ["packages/core/**", "packages/cli/**", "tests/verification/**"]);
  assert.equal(report.acceptanceEvidence.length, 2);
  assert.equal(report.humanAcceptance.status, "pending");
});

test("missing, failed and not-run required checks block readiness and are recorded", () => {
  const value = receipt({ checkResults: [receipt().checkResults[0]!] });
  const report = createVerificationReport(value);
  assert.equal(report.automatedStatus, "blocked");
  assert.equal(report.readyForHumanReview, false);
  assert.equal(report.checks.find(item => item.checkId === "contract")?.status, "not-run");

  const failed = receipt({ checkResults: receipt().checkResults.map(item => item.checkId === "unit" ? { ...item, status: "failed", exitCode: 1 } : item) });
  assert.equal(createVerificationReport(failed).readyForHumanReview, false);

  const notRun = receipt({ checkResults: receipt().checkResults.map(item => item.checkId === "unit" ? { ...item, status: "not-run", startedAt: null, finishedAt: null, exitCode: null, redactedLogRef: undefined } : item) });
  assert.equal(createVerificationReport(notRun).readyForHumanReview, false);
});

test("wrong reviewed ref, unscoped changes and invalid log evidence block readiness", () => {
  const wrongRef = createVerificationReport(receipt({ evaluatedRef: baseCommit }));
  assert.ok(wrongRef.blockers.some(blocker => blocker.code === "VERIFICATION_REF_MISMATCH"));

  const outOfScope = createVerificationReport(receipt({ changedPaths: ["README.md"] }));
  assert.deepEqual(outOfScope.outOfScopePaths, ["README.md"]);
  assert.equal(outOfScope.readyForHumanReview, false);

  const missingLog = createVerificationReport(receipt({ redactedLogs: [] }));
  assert.ok(missingLog.blockers.some(blocker => blocker.code === "CHECK_LOG_EVIDENCE_MISSING"));
});

test("acceptance gaps and unreviewed test-first exceptions block readiness", () => {
  const missingMapping = createVerificationReport(receipt({ acceptanceEvidence: [] }));
  assert.ok(missingMapping.blockers.some(blocker => blocker.code === "ACCEPTANCE_EVIDENCE_MISSING"));

  const unauthorizedException = createVerificationReport(receipt({ testFirstEvidence: {
    kind: "reviewed-exception", reviewer: "someone-else", reason: "No practical test-first route.", reviewRef: "https://github.com/outsoarph/grimoire/pull/22#pullrequestreview-1",
  } }));
  assert.ok(unauthorizedException.blockers.some(blocker => blocker.code === "TEST_FIRST_EXCEPTION_UNAUTHORIZED"));
  assert.equal(unauthorizedException.humanAcceptance.status, "pending");

  const authorizedException = createVerificationReport(receipt({ testFirstEvidence: {
    kind: "reviewed-exception", reviewer: "maintainer", reason: "Existing tests cover this behavior and test-first edits are impractical.", reviewRef: "https://github.com/outsoarph/grimoire/pull/22#pullrequestreview-1",
  } }));
  assert.equal(authorizedException.readyForHumanReview, true);
});

test("automated acceptance log references must belong to a passing check", () => {
  const unrelatedContent = "unrelated diagnostic\n";
  const unrelatedRef = "sha256:" + createHash("sha256").update(unrelatedContent).digest("hex");
  const unrelated = createVerificationReport(receipt({
    redactedLogs: [...receipt().redactedLogs, { ref: unrelatedRef, redacted: true, content: unrelatedContent }],
    acceptanceEvidence: [
      { criterionId: "T007-AC-01", evidenceType: "automated", evidenceRefs: [`log:${unrelatedRef}`] },
      { criterionId: "T007-AC-03", evidenceType: "manual", evidenceRefs: ["manual:maintainer-review"] },
    ],
  }));
  assert.ok(unrelated.blockers.some(blocker => blocker.code === "ACCEPTANCE_EVIDENCE_REFERENCE_INVALID"));

  const failedContent = "unit failed\n";
  const failedRef = "sha256:" + createHash("sha256").update(failedContent).digest("hex");
  const failedCheckLog = createVerificationReport(receipt({
    checkResults: receipt().checkResults.map(result => result.checkId === "unit"
      ? { ...result, status: "failed" as const, exitCode: 1, redactedLogRef: failedRef }
      : result),
    redactedLogs: [...receipt().redactedLogs, { ref: failedRef, redacted: true, content: failedContent }],
    acceptanceEvidence: [
      { criterionId: "T007-AC-01", evidenceType: "automated", evidenceRefs: [`log:${failedRef}`] },
      { criterionId: "T007-AC-03", evidenceType: "manual", evidenceRefs: ["manual:maintainer-review"] },
    ],
  }));
  assert.ok(failedCheckLog.blockers.some(blocker => blocker.code === "ACCEPTANCE_EVIDENCE_REFERENCE_INVALID"));
});

test("canonical redaction markers are not treated as live secrets", () => {
  const content = 'stdout:\nBearer [REDACTED]\npassword="[REDACTED]"\napi_key=[REDACTED]\nstderr:\n';
  const ref = "sha256:" + createHash("sha256").update(content).digest("hex");
  const input = receipt();
  const report = createVerificationReport({
    ...input,
    checkResults: input.checkResults.map(result => ({ ...result, redactedLogRef: ref })),
    redactedLogs: [{ ref, redacted: true, content }],
    acceptanceEvidence: [
      { criterionId: "T007-AC-01", evidenceType: "automated", evidenceRefs: ["check:unit:1"] },
      { criterionId: "T007-AC-03", evidenceType: "manual", evidenceRefs: ["manual:maintainer-review"] },
    ],
  });
  assert.equal(report.readyForHumanReview, true, JSON.stringify(report.blockers));
  assert.equal(report.blockers.some(blocker => blocker.code === "CHECK_LOG_UNREDACTED_OR_INVALID"), false);
});

test("verification evidence serializes as a review gate contract without accepting the change", () => {
  const report = JSON.parse(JSON.stringify(createVerificationReport(receipt()))) as ReturnType<typeof createVerificationReport>;
  assert.equal(report.schemaVersion, 1);
  assert.equal(report.checks.every(check => check.commandDigest?.startsWith("sha256:") && check.evaluatedRef === reviewedRef), true);
  assert.equal(report.redactedLogs.every(log => log.ref.startsWith("sha256:") && log.redacted), true);
  assert.equal(report.acceptanceEvidence.length, report.acceptanceCriteria.length);
  assert.deepEqual(report.humanAcceptance, { status: "pending", evaluatedRef: reviewedRef });
    const markdown = renderVerificationReport(report);
    assert.match(markdown, /## Registered checks/);
    assert.match(markdown, /human acceptance pending/);
    assert.doesNotMatch(markdown, /unit check passed/);
});

test("independent verifier runs reviewed checks on the exact ref and returns redacted evidence", async () => {
  const scenario = createRunnerScenario();
  try {
    const result = await runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      runtime: scenario.runtime,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.reviewedRef,
      ...acceptanceInputs(),
      testFirstEvidence: testFirstEvidence(scenario),
    });
    assert.equal(result.ok, true, result.ok ? undefined : JSON.stringify(result.report?.blockers));
    if (!result.ok) return;
    assert.equal(result.report.automatedStatus, "passed");
    assert.equal(result.report.evaluatedRef, scenario.reviewedRef);
    assert.deepEqual(result.report.changedPaths, ["src/first/result.txt", "src/first/verification.test.js"]);
    assert.equal(result.report.checks.length, 2);
    assert.ok(result.report.redactedLogs.length >= 2);
    assert.ok(result.report.redactedLogs.every(log => log.content.includes("[REDACTED TOKEN]") || log.content.includes("contract passed")));
    assert.deepEqual(result.report.acceptanceCriteria, [{ criterionId: "T001-AC-01", evidenceType: "automated" }]);
    assert.equal(result.report.humanAcceptance.status, "pending");
  } finally {
    closeRunnerScenario(scenario);
  }
});

test("identical redacted check logs share one content-addressed evidence entry", async () => {
  const scenario = createRunnerScenario("src/first/result.txt", 30, process.execPath, { identicalOutput: true });
  try {
    const result = await runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      runtime: scenario.runtime,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.reviewedRef,
      ...acceptanceInputs(),
      testFirstEvidence: testFirstEvidence(scenario),
    });
    assert.equal(result.ok, true, result.ok ? undefined : result.message);
    if (result.ok) {
      assert.equal(result.report.redactedLogs.length, 1);
      assert.equal(new Set(result.report.checks.map(check => check.redactedLogRef)).size, 1);
    }
  } finally {
    closeRunnerScenario(scenario);
  }
});

test("quoted credentials with spaces are fully removed from returned log evidence", async () => {
  const scenario = createRunnerScenario("src/first/result.txt", 30, process.execPath, {
    unitOutput: 'password="one two"\napi_key=\'three four\'\nBearer "five six"\n',
  });
  try {
    const result = await runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      runtime: scenario.runtime,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.reviewedRef,
      ...acceptanceInputs(),
      testFirstEvidence: testFirstEvidence(scenario),
    });
    assert.equal(result.ok, true, result.ok ? undefined : JSON.stringify(result.report?.blockers));
    if (result.ok) {
      const unitLog = result.report.redactedLogs.find(log => log.content.includes("stdout:"));
      assert.ok(unitLog);
      assert.match(unitLog.content, /password="\[REDACTED\]"/);
      assert.match(unitLog.content, /api_key='\[REDACTED\]'/);
      assert.match(unitLog.content, /Bearer \[REDACTED\]/);
      assert.doesNotMatch(unitLog.content, /one|two|three|four|five|six/);
    }
  } finally {
    closeRunnerScenario(scenario);
  }
});

test("independent verifier records failed checks and blocks out-of-scope reviewed changes", async () => {
  const scenario = createRunnerScenario("README.md", 30, process.execPath, { failedChecks: ["unit"] });
  try {
    const result = await runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      runtime: scenario.runtime,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.reviewedRef,
      ...acceptanceInputs(),
      testFirstEvidence: testFirstEvidence(scenario, "README.md"),
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.code, "VERIFICATION_BLOCKED");
      assert.equal(result.report?.checks.find(item => item.checkId === "unit")?.status, "failed");
      assert.deepEqual(result.report?.outOfScopePaths, ["README.md"]);
      assert.ok(result.report?.blockers.some(blocker => blocker.code === "CHECK_FAILED"));
    }
  } finally {
    closeRunnerScenario(scenario);
  }
});

test("independent verifier rejects a different reviewed ref before running checks", async () => {
  const scenario = createRunnerScenario();
  try {
    const result = await runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      runtime: scenario.runtime,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.mission.baseCommit,
      ...acceptanceInputs(),
      testFirstEvidence: testFirstEvidence(scenario),
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "VERIFICATION_REF_MISMATCH");
  } finally {
    closeRunnerScenario(scenario);
  }
});

test("independent verifier blocks checks that mutate the evaluated worktree", async () => {
  const scenario = createRunnerScenario("src/first/result.txt", 30, process.execPath, { mutateWorktree: true });
  try {
    const result = await runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      runtime: scenario.runtime,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.reviewedRef,
      ...acceptanceInputs(),
      testFirstEvidence: testFirstEvidence(scenario),
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.report?.blockers.some(blocker => blocker.code === "VERIFICATION_TREE_MUTATED"));
      assert.ok(result.report?.changedPaths.includes("src/first/generated.txt"));
    }
  } finally {
    closeRunnerScenario(scenario);
  }
});

test("independent verifier records checks not run after the verification budget expires", async () => {
  const scenario = createRunnerScenario("src/first/result.txt", 2, process.execPath, { delayMs: 4_000 });
  try {
    const result = await runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      runtime: scenario.runtime,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.reviewedRef,
      ...acceptanceInputs(),
      testFirstEvidence: testFirstEvidence(scenario),
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.report?.checks.find(item => item.checkId === "unit")?.status, "not-run");
      assert.equal(result.report?.checks.find(item => item.checkId === "contract")?.status, "not-run");
      assert.equal(result.report?.verificationDeadlineMet, false);
    }
  } finally {
    closeRunnerScenario(scenario);
  }
});

test("independent verifier rejects the source checkout and descendants before check execution", async () => {
  const scenario = createRunnerScenario();
  const nested = join(scenario.repository, "nested-worktree");
  mkdirSync(nested);
  try {
    for (const worktreePath of [scenario.repository, nested]) {
      const result = await runIndependentVerification({
        manifestValue: scenario.mission,
        policy: scenario.policy,
        runtime: scenario.runtime,
        repositoryRoot: scenario.repository,
        worktreePath,
        reviewedRef: scenario.reviewedRef,
        ...acceptanceInputs(),
        testFirstEvidence: testFirstEvidence(scenario),
      });
      assert.equal(result.ok, false);
      if (!result.ok) assert.equal(result.code, "VERIFICATION_SOURCE_CHECKOUT_REJECTED");
    }
    assert.equal(scenario.runtime.checksStarted, 0);
  } finally {
    closeRunnerScenario(scenario);
  }
});

test("independent verifier requires runtime network, filesystem and cancellation guarantees", async () => {
  for (const options of [
    { networkDenyEnforced: false },
    { filesystemSandboxEnforced: false },
    { supportsCancellation: false },
  ]) {
    const scenario = createRunnerScenario("src/first/result.txt", 30, process.execPath, options);
    try {
      const result = await runIndependentVerification({
        manifestValue: scenario.mission,
        policy: scenario.policy,
        runtime: scenario.runtime,
        repositoryRoot: scenario.repository,
        worktreePath: scenario.worktree,
        reviewedRef: scenario.reviewedRef,
        ...acceptanceInputs(),
        testFirstEvidence: testFirstEvidence(scenario),
      });
      assert.equal(result.ok, false);
      if (!result.ok) assert.equal(result.code, "VERIFICATION_RUNTIME_UNSAFE");
      assert.equal(scenario.runtime.checksStarted, 0);
    } finally {
      closeRunnerScenario(scenario);
    }
  }
});

test("independent verifier rejects PATH-resolved check executables", async () => {
  const scenario = createRunnerScenario("src/first/result.txt", 30, "node");
  try {
    const result = await runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      runtime: scenario.runtime,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.reviewedRef,
      ...acceptanceInputs(),
      testFirstEvidence: testFirstEvidence(scenario),
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.code, "VERIFICATION_BLOCKED");
      assert.ok(result.report?.blockers.some(blocker => blocker.code === "CHECK_EXECUTABLE_UNTRUSTED"));
    }
    assert.equal(scenario.runtime.checksStarted, 0);
  } finally {
    closeRunnerScenario(scenario);
  }
});

test("independent verifier rejects acceptance evidence that differs from the validated task", async () => {
  const scenario = createRunnerScenario();
  try {
    const result = await runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      runtime: scenario.runtime,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.reviewedRef,
      acceptanceEvidence: [{ criterionId: "T007-AC-01", evidenceType: "automated", evidenceRefs: ["check:unit:1"] }],
      testFirstEvidence: testFirstEvidence(scenario),
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.report?.blockers.some(blocker => blocker.code === "ACCEPTANCE_EVIDENCE_UNEXPECTED"));
      assert.ok(result.report?.blockers.some(blocker => blocker.code === "ACCEPTANCE_EVIDENCE_MISSING"));
    }
  } finally {
    closeRunnerScenario(scenario);
  }
});

test("independent verifier rejects test evidence whose commit did not change the test path", async () => {
  const scenario = createRunnerScenario("src/first/result.txt", 30, process.execPath, {}, true);
  try {
    const result = await runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      runtime: scenario.runtime,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.reviewedRef,
      ...acceptanceInputs(),
      testFirstEvidence: testFirstEvidence(scenario),
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.ok(result.report?.blockers.some(blocker => blocker.code === "TEST_FIRST_EVIDENCE_INVALID"));
  } finally {
    closeRunnerScenario(scenario);
  }
});

test("independent verifier does not collect final evidence before process-tree cancellation is acknowledged", async () => {
  const scenario = createRunnerScenario("src/first/result.txt", 3, process.execPath, { hangAfterAbort: true });
  try {
    const result = await runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      runtime: scenario.runtime,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.reviewedRef,
      ...acceptanceInputs(),
      testFirstEvidence: testFirstEvidence(scenario),
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "VERIFICATION_RUNTIME_INDETERMINATE");
  } finally {
    closeRunnerScenario(scenario);
  }
});
