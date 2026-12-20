import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createScopeApproval, type ApprovalEvaluationContext } from "../../packages/core/src/approval.ts";
import { createMissionManifest, type MissionManifest, type MissionPolicyContext } from "../../packages/core/src/mission.ts";
import {
  createVerificationReport,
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
    acceptanceCriteria: [
      { criterionId: "T007-AC-01", evidenceType: "automated" },
      { criterionId: "T007-AC-03", evidenceType: "manual" },
    ],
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
  reviewedRef: string;
}

function git(repository: string, ...args: string[]): string {
  return execFileSync("git", ["-C", repository, ...args], { encoding: "utf8" }).trim();
}

function createRunnerScenario(unitScript = "process.stdout.write('ghp_ABCDEFGHIJKLMNOPQRSTUVWXYZ123456\\n')", changedPath = "src/first/result.txt", budgetSeconds = 30): RunnerScenario {
  const temp = mkdtempSync(join(tmpdir(), "grimoire-verification-"));
  const repository = join(temp, "repository");
  mkdirSync(repository);
  git(repository, "init", "--quiet");
  git(repository, "config", "user.name", "Verification Fixture");
  git(repository, "config", "user.email", "verification-fixture@example.invalid");
  mkdirSync(join(repository, "src/first"), { recursive: true });
  writeFileSync(join(repository, "src/first/verification.test.js"), "// approved test evidence\n");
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
    ["unit", { state: "executable", steps: [{ argv: [process.execPath, "-e", unitScript], timeoutMs: 5_000 }] }],
    ["contract", { state: "executable", steps: [{ argv: [process.execPath, "-e", "process.stdout.write('contract passed\\n')"], timeoutMs: 5_000 }] }],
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
  git(worktree, "checkout", "--quiet", "--detach", baseCommit);
  mkdirSync(join(worktree, changedPath, ".."), { recursive: true });
  writeFileSync(join(worktree, changedPath), "reviewed implementation\n");
  git(worktree, "add", "--all");
  git(worktree, "commit", "--quiet", "-m", "implementation after existing test evidence");
  const reviewedRef = git(worktree, "rev-parse", "HEAD");
  return { temp, repository, worktree, mission: created.mission, policy, reviewedRef };
}

function closeRunnerScenario(scenario: RunnerScenario): void {
  rmSync(scenario.temp, { recursive: true, force: true });
}

function acceptanceInputs(): { acceptanceCriteria: VerificationAcceptanceCriterion[]; acceptanceEvidence: VerificationAcceptanceEvidence[] } {
  const acceptanceCriteria = [
    { criterionId: "T007-AC-01", evidenceType: "automated" as const },
    { criterionId: "T007-AC-02", evidenceType: "automated" as const },
    { criterionId: "T007-AC-03", evidenceType: "automated" as const },
  ];
  const acceptanceEvidence = acceptanceCriteria.map(criterion => ({
    criterionId: criterion.criterionId,
    evidenceType: "automated" as const,
    evidenceRefs: ["check:unit:1", "check:contract:1"],
  }));
  return { acceptanceCriteria, acceptanceEvidence };
}

function testFirstEvidence(scenario: RunnerScenario, implementationPath = "src/first/result.txt"): NonNullable<VerificationEvidenceInput["testFirstEvidence"]> {
  return {
    kind: "test-first",
    testCommit: scenario.mission.baseCommit,
    testPath: "src/first/verification.test.js",
    implementationCommit: scenario.reviewedRef,
    implementationPath,
  };
}

test("passing evidence binds exact checks and ref while leaving human acceptance pending", () => {
  const report = createVerificationReport(receipt());
  assert.equal(report.automatedStatus, "passed");
  assert.equal(report.readyForHumanReview, true);
  assert.equal(report.evaluatedRef, reviewedRef);
  assert.equal(report.checks.length, 2);
  assert.deepEqual(report.outOfScopePaths, []);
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

test("independent verifier runs reviewed checks on the exact ref and returns redacted evidence", () => {
  const scenario = createRunnerScenario();
  try {
    const result = runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.reviewedRef,
      ...acceptanceInputs(),
      testFirstEvidence: testFirstEvidence(scenario),
    });
    assert.equal(result.ok, true, result.ok ? undefined : result.message);
    if (!result.ok) return;
    assert.equal(result.report.automatedStatus, "passed");
    assert.equal(result.report.evaluatedRef, scenario.reviewedRef);
    assert.deepEqual(result.report.changedPaths, ["src/first/result.txt"]);
    assert.equal(result.report.checks.length, 2);
    assert.ok(result.report.redactedLogs.length >= 2);
    assert.ok(result.report.redactedLogs.every(log => log.content.includes("[REDACTED TOKEN]") || log.content.includes("contract passed")));
    assert.equal(result.report.humanAcceptance.status, "pending");
  } finally {
    closeRunnerScenario(scenario);
  }
});

test("independent verifier records failed checks and blocks out-of-scope reviewed changes", () => {
  const scenario = createRunnerScenario("process.exit(1)", "README.md");
  try {
    const result = runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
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

test("independent verifier rejects a different reviewed ref before running checks", () => {
  const scenario = createRunnerScenario();
  try {
    const result = runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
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

test("independent verifier blocks checks that mutate the evaluated worktree", () => {
  const scenario = createRunnerScenario("require('node:fs').writeFileSync('src/first/generated.txt', 'check output\\n')");
  try {
    const result = runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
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

test("independent verifier records checks not run after the verification budget expires", () => {
  const scenario = createRunnerScenario("while (true) {}", "src/first/result.txt", 2);
  try {
    const result = runIndependentVerification({
      manifestValue: scenario.mission,
      policy: scenario.policy,
      repositoryRoot: scenario.repository,
      worktreePath: scenario.worktree,
      reviewedRef: scenario.reviewedRef,
      ...acceptanceInputs(),
      testFirstEvidence: testFirstEvidence(scenario),
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.report?.checks.find(item => item.checkId === "unit")?.status, "failed");
      assert.equal(result.report?.checks.find(item => item.checkId === "contract")?.status, "not-run");
      assert.equal(result.report?.verificationDeadlineMet, false);
    }
  } finally {
    closeRunnerScenario(scenario);
  }
});
