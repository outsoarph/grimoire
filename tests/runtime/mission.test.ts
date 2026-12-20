import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createScopeApproval, type ApprovalEvaluationContext } from "../../packages/core/src/approval.ts";
import { createMissionManifest, validateMissionManifest, type MissionManifest, type MissionPolicyContext } from "../../packages/core/src/mission.ts";
import type { RuntimeCapabilities, RuntimeCheckCommand, RuntimeCheckReceipt } from "../../packages/core/src/runtime.ts";
import type { ChangeBundlePaths } from "../../packages/core/src/artifacts.ts";
import { executeMission } from "../../packages/cli/src/mission-runner.ts";
import { listWorktreeChangedPaths } from "../../packages/git/src/worktree.ts";
import { CodexRuntimeAdapter } from "../../packages/runtime-codex/src/adapter.ts";
import { FakeRuntimeAdapter } from "./fake-runtime.ts";

const repositoryRoot = new URL("../../", import.meta.url).pathname;
const validFixture = "fixtures/artifacts/valid";

interface Scenario {
  temp: string;
  repository: string;
  worktreeRoot: string;
  baseCommit: string;
  headCommit: string;
  paths: ChangeBundlePaths;
  approvalContext: ApprovalEvaluationContext;
  policy: MissionPolicyContext;
  mission: MissionManifest;
}

function git(repository: string, ...args: string[]): string {
  return execFileSync("git", ["-C", repository, ...args], { encoding: "utf8" }).trim();
}

function createScenario(runtime = "fake", budgetSeconds = 60, unitArgv = ["node", "-e", "process.exit(0)"]): Scenario {
  const temp = mkdtempSync(join(tmpdir(), "grimoire-mission-"));
  const repository = join(temp, "repository");
  mkdirSync(repository);
  git(repository, "init", "--quiet");
  git(repository, "config", "user.name", "Runtime Fixture");
  git(repository, "config", "user.email", "runtime-fixture@example.invalid");
  mkdirSync(join(repository, "src"));
  writeFileSync(join(repository, "src/base.txt"), "base checkout\n");
  writeFileSync(join(repository, ".gitignore"), "ignored.out\n");
  git(repository, "add", "--all");
  git(repository, "commit", "--quiet", "-m", "approved base");
  const baseCommit = git(repository, "rev-parse", "HEAD");

  cpSync(join(repositoryRoot, validFixture), repository, { recursive: true });
  const changePath = join(repository, "change.json");
  const change = JSON.parse(readFileSync(changePath, "utf8")) as Record<string, unknown>;
  change.baseCommit = baseCommit;
  writeFileSync(changePath, JSON.stringify(change, null, 2) + "\n");
  git(repository, "add", "--all");
  git(repository, "commit", "--quiet", "-m", "validated task bundle");
  const headCommit = git(repository, "rev-parse", "HEAD");

  const definitions = new Map<string, unknown>([["unit", {
    state: "executable",
    steps: [{ argv: unitArgv, timeoutMs: 30_000 }],
  }]]);
  const paths: ChangeBundlePaths = {
    change: "change.json",
    proposal: "proposal.md",
    baseline: "baseline.md",
    taskGraph: "tasks.json",
    design: "design.md",
    plan: "plan.md",
    deltas: ["specs/core/delta.md"],
    approvalInputs: {
      constitution: "constitution.md",
      standards: ["standard.md"],
      policies: ["policy.md"],
      configs: ["config.json"],
    },
    registeredCheckIds: new Set(["unit"]),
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
    configuredRuntime: runtime,
    maximumWallSeconds: 120,
    maximumAttempts: 1,
    now,
  };
  const intent = {
    runId: "run-11111111-1111-4111-8111-111111111111",
    repoId: "runtime-fixture",
    taskId: "T001",
    runtime,
    contextRefs: ["proposal.md", "tasks.json"],
    deadline: new Date(now + budgetSeconds * 1_000).toISOString(),
    maxAttempts: 1,
    budget: { wallSeconds: budgetSeconds },
    networkPolicy: "deny-by-default" as const,
    remoteEffects: [] as Array<"draft-pr-if-authorized" | "issue-update-if-authorized">,
  };
  const created = createMissionManifest(intent, policy);
  assert.equal(created.ok, true, created.ok ? undefined : created.message);
  if (!created.ok) throw new Error(created.message);
  const worktreeRoot = join(temp, "worktrees");
  mkdirSync(worktreeRoot);
  return { temp, repository, worktreeRoot, baseCommit, headCommit, paths, approvalContext, policy, mission: created.mission };
}

function closeScenario(value: Scenario): void {
  rmSync(value.temp, { recursive: true, force: true });
}

test("mission derives digest, approved base, task scope and checks from validated artifacts", () => {
  const value = createScenario();
  try {
    assert.equal(value.mission.baseCommit, value.baseCommit);
    assert.equal(value.mission.approvalDigest.startsWith("sha256:"), true);
    assert.deepEqual(value.mission.writePaths, ["src/first/**"]);
    assert.deepEqual(value.mission.checks, ["unit"]);
    assert.deepEqual(value.mission.contextRefs, ["proposal.md", "tasks.json"]);
    const validated = validateMissionManifest(value.mission, value.policy);
    assert.equal(validated.ok, true);
    if (validated.ok) assert.ok(validated.timeoutMs > 0 && validated.timeoutMs <= 60_000);
  } finally {
    closeScenario(value);
  }
});

test("mission validation rejects unsafe context, scope drift and blocked approval", () => {
  const value = createScenario();
  try {
    const unsafeContext = validateMissionManifest({ ...value.mission, contextRefs: ["../../outside.txt"] }, value.policy);
    assert.equal(unsafeContext.ok, false);
    if (!unsafeContext.ok) assert.equal(unsafeContext.code, "MISSION_CONTEXT_UNBOUND");

    const wrongScope = validateMissionManifest({ ...value.mission, writePaths: ["../../outside/**"] }, value.policy);
    assert.equal(wrongScope.ok, false);
    if (!wrongScope.ok) assert.equal(wrongScope.code, "MISSION_TASK_SCOPE_MISMATCH");

    const blockedPolicy: MissionPolicyContext = {
      ...value.policy,
      approvalContext: { ...value.approvalContext, trust: "untrusted" },
    };
    const blocked = validateMissionManifest(value.mission, blockedPolicy);
    assert.equal(blocked.ok, false);
    if (!blocked.ok) assert.equal(blocked.code, "MISSION_APPROVAL_BLOCKED");
  } finally {
    closeScenario(value);
  }
});

test("runtime capability binding is checked before any worktree is created", async () => {
  const value = createScenario();
  try {
    const runtime = new FakeRuntimeAdapter({ mismatchBinding: true });
    const result = await executeMission(value.mission, value.policy, runtime, value.repository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "RUNTIME_BINDING_INVALID");
    assert.equal(runtime.starts, 0);
    assert.equal(existsSync(join(value.worktreeRoot, value.mission.runId)), false);
  } finally {
    closeScenario(value);
  }
});

test("runtime capability binding covers context references and network policy", async () => {
  const value = createScenario();
  try {
    for (const mismatchBindingField of ["contextRefs", "networkPolicy"] as const) {
      const runtime = new FakeRuntimeAdapter({ mismatchBindingField });
      const result = await executeMission(value.mission, value.policy, runtime, value.repository, value.worktreeRoot);
      assert.equal(result.ok, false);
      if (!result.ok) assert.equal(result.code, "RUNTIME_BINDING_INVALID");
      assert.equal(runtime.starts, 0);
      assert.equal(existsSync(join(value.worktreeRoot, value.mission.runId)), false);
    }
  } finally {
    closeScenario(value);
  }
});

test("runtime cannot mutate the validated mission base during capability probing", async () => {
  const value = createScenario();
  try {
    const runtime = new FakeRuntimeAdapter();
    const mutatingRuntime = {
      runtimeId: runtime.runtimeId,
      async capabilities(mission: MissionManifest, timeoutMs: number, signal: AbortSignal): Promise<RuntimeCapabilities> {
        mission.baseCommit = value.headCommit;
        return runtime.capabilities(mission, timeoutMs, signal);
      },
      start: runtime.start.bind(runtime),
      runChecks(mission: MissionManifest, workspace: string, checks: readonly RuntimeCheckCommand[], timeoutMs: number, signal: AbortSignal): Promise<RuntimeCheckReceipt[]> {
        return runtime.runChecks(mission, workspace, checks, timeoutMs, signal);
      },
    };
    const result = await executeMission(value.mission, value.policy, mutatingRuntime, value.repository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "RUNTIME_BINDING_INVALID");
    assert.equal(value.mission.baseCommit, value.baseCommit);
    assert.equal(runtime.starts, 0);
    assert.equal(existsSync(join(value.worktreeRoot, value.mission.runId)), false);
  } finally {
    closeScenario(value);
  }
});

test("runtime without enforced network denial is rejected before any worktree is created", async () => {
  const value = createScenario();
  try {
    const runtime = new FakeRuntimeAdapter({ networkDenyEnforced: false });
    const result = await executeMission(value.mission, value.policy, runtime, value.repository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "RUNTIME_NETWORK_POLICY_UNENFORCED");
    assert.equal(runtime.starts, 0);
    assert.equal(existsSync(join(value.worktreeRoot, value.mission.runId)), false);
  } finally {
    closeScenario(value);
  }
});

test("runtime without enforced filesystem containment is rejected before worktree creation", async () => {
  const value = createScenario();
  try {
    const runtime = new FakeRuntimeAdapter({ filesystemSandboxEnforced: false });
    const result = await executeMission(value.mission, value.policy, runtime, value.repository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "RUNTIME_FILESYSTEM_SANDBOX_UNENFORCED");
    assert.equal(runtime.starts, 0);
    assert.equal(existsSync(join(value.worktreeRoot, value.mission.runId)), false);
  } finally {
    closeScenario(value);
  }
});

test("execution repository must be the repository whose approval was validated", async () => {
  const value = createScenario();
  try {
    const otherRepository = join(value.temp, "other-repository");
    execFileSync("git", ["clone", "--quiet", value.repository, otherRepository]);
    const runtime = new FakeRuntimeAdapter();
    const result = await executeMission(value.mission, value.policy, runtime, otherRepository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "MISSION_REPOSITORY_MISMATCH");
    assert.equal(runtime.starts, 0);
    assert.equal(existsSync(join(value.worktreeRoot, value.mission.runId)), false);
  } finally {
    closeScenario(value);
  }
});

test("required trusted checks execute and a failed check blocks mission success", async () => {
  const value = createScenario("fake", 60, ["node", "-e", "process.exit(1)"]);
  try {
    const result = await executeMission(value.mission, value.policy, new FakeRuntimeAdapter(), value.repository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.code, "CHECK_FAILED");
      assert.equal(result.checks?.length, 1);
      assert.equal(result.checks?.[0]?.status, "failed");
      assert.equal(result.checks?.[0]?.exitCode, 1);
    }
  } finally {
    closeScenario(value);
  }
});

test("runtime cannot replace the approved check command after validation", async () => {
  const value = createScenario("fake", 60, ["node", "-e", "process.exit(1)"]);
  try {
    const runtime = new FakeRuntimeAdapter();
    const adapter = {
      runtimeId: runtime.runtimeId,
      capabilities: runtime.capabilities.bind(runtime),
      start: runtime.start.bind(runtime),
      runChecks(mission: MissionManifest, workspace: string, checks: readonly RuntimeCheckCommand[], timeoutMs: number, signal: AbortSignal): Promise<RuntimeCheckReceipt[]> {
        const command = checks[0] as RuntimeCheckCommand;
        command.argv = ["node", "-e", "process.exit(0)"];
        command.commandDigest = "sha256:" + createHash("sha256")
          .update(JSON.stringify([command.checkId, command.step, command.argv, command.timeoutMs]))
          .digest("hex");
        return runtime.runChecks(mission, workspace, checks, timeoutMs, signal);
      },
    };
    const result = await executeMission(value.mission, value.policy, adapter, value.repository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "CHECK_RECEIPT_INVALID");
  } finally {
    closeScenario(value);
  }
});

test("worktree changes outside the approved write paths block mission success", async () => {
  const value = createScenario();
  try {
    const runtime = new FakeRuntimeAdapter({ resultPath: "README.md" });
    const result = await executeMission(value.mission, value.policy, runtime, value.repository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.code, "WORKTREE_SCOPE_VIOLATION");
      assert.deepEqual(result.outOfScopePaths, ["README.md"]);
    }
  } finally {
    closeScenario(value);
  }
});

test("ignored untracked writes outside the approved scope block mission success", async () => {
  const value = createScenario();
  try {
    const result = await executeMission(value.mission, value.policy, new FakeRuntimeAdapter({ resultPath: "ignored.out" }), value.repository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.code, "WORKTREE_SCOPE_VIOLATION");
      assert.deepEqual(result.outOfScopePaths, ["ignored.out"]);
    }
  } finally {
    closeScenario(value);
  }
});

test("NUL-delimited Git path inventory preserves leading whitespace", async () => {
  const value = createScenario();
  try {
    const result = await executeMission(value.mission, value.policy, new FakeRuntimeAdapter(), value.repository, value.worktreeRoot);
    assert.equal(result.ok, true, result.ok ? undefined : result.message);
    if (!result.ok) return;
    writeFileSync(join(result.worktree.path, " leading-space.txt"), "outside scope\n");
    assert.ok(listWorktreeChangedPaths(result.worktree.path, value.baseCommit).includes(" leading-space.txt"));
  } finally {
    closeScenario(value);
  }
});

test("future runtime receipt timestamps are rejected", async () => {
  const value = createScenario();
  try {
    const result = await executeMission(
      value.mission,
      value.policy,
      new FakeRuntimeAdapter({ receiptTimeOffsetMs: 60_000 }),
      value.repository,
      value.worktreeRoot,
    );
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "RUNTIME_RECEIPT_INVALID");
  } finally {
    closeScenario(value);
  }
});

test("capability checks consume the mission deadline and cannot extend the run budget", async () => {
  const value = createScenario("fake", 1);
  try {
    const runtime = new FakeRuntimeAdapter({ capabilityDelayMs: 1_200 });
    const result = await executeMission(value.mission, value.policy, runtime, value.repository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "MISSION_TIMEOUT");
    assert.equal(runtime.starts, 0);
    assert.equal(existsSync(join(value.worktreeRoot, value.mission.runId)), false);
  } finally {
    closeScenario(value);
  }
});

test("a capability probe that ignores abort returns an indeterminate blocker within a bound", async () => {
  const value = createScenario("fake", 1);
  try {
    const runtime = new FakeRuntimeAdapter();
    const adapter = { ...runtime, runtimeId: runtime.runtimeId,
      capabilities: async (): Promise<RuntimeCapabilities> => new Promise(() => {}),
      start: runtime.start.bind(runtime),
      runChecks: runtime.runChecks.bind(runtime),
    };
    const startedAt = Date.now();
    const result = await executeMission(value.mission, value.policy, adapter, value.repository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.code, "RUNTIME_CAPABILITY_INDETERMINATE");
      assert.equal(result.indeterminate, true);
    }
    assert.ok(Date.now() - startedAt < 3_000);
    assert.equal(existsSync(join(value.worktreeRoot, value.mission.runId)), false);
  } finally {
    closeScenario(value);
  }
});

test("fake runtime writes in a detached worktree while the source checkout remains unchanged", async () => {
  const value = createScenario();
  try {
    const runtime = new FakeRuntimeAdapter();
    const sourceHead = git(value.repository, "rev-parse", "HEAD");
    const result = await executeMission(value.mission, value.policy, runtime, value.repository, value.worktreeRoot);
    assert.equal(result.ok, true, result.ok ? undefined : result.message);
    if (!result.ok) return;
    assert.equal(result.worktree.baseCommit, value.baseCommit);
    assert.equal(git(result.worktree.path, "rev-parse", "HEAD"), value.baseCommit);
    assert.equal(git(value.repository, "rev-parse", "HEAD"), sourceHead);
    assert.equal(readFileSync(join(value.repository, "src/base.txt"), "utf8"), "base checkout\n");
    assert.equal(existsSync(join(value.repository, "src/first/fake-runtime-result.txt")), false);
    assert.equal(readFileSync(join(result.worktree.path, "src/first/fake-runtime-result.txt"), "utf8"), "fake runtime completed\n");
    assert.equal(result.checks.length, 1);
    assert.equal(result.checks[0]?.status, "passed");
    assert.equal(runtime.starts, 1);
  } finally {
    closeScenario(value);
  }
});

test("unavailable Codex runtime returns an explicit error without creating a worktree", async () => {
  const value = createScenario("codex");
  try {
    const result = await executeMission(value.mission, value.policy, new CodexRuntimeAdapter(), value.repository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "RUNTIME_UNAVAILABLE");
    assert.equal(existsSync(join(value.worktreeRoot, value.mission.runId)), false);
  } finally {
    closeScenario(value);
  }
});

test("runtime timeout aborts the fake runtime and preserves the isolated worktree", async () => {
  const value = createScenario("fake", 2);
  try {
    const shortDeadline = new Date(value.policy.now! + 1_500).toISOString();
    const runtime = new FakeRuntimeAdapter({ delayMs: 2_000, cancellationDelayMs: 30, writeAfterAbort: true });
    const result = await executeMission(
      { ...value.mission, deadline: shortDeadline },
      value.policy,
      runtime,
      value.repository,
      value.worktreeRoot,
    );
    const returnedAt = Date.now();
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.code, "MISSION_TIMEOUT");
      assert.ok(result.worktree);
      assert.ok(runtime.cancellationAcknowledgedAt);
      assert.ok(runtime.lateWriteCompletedAt);
      assert.ok(runtime.lateWriteCompletedAt <= returnedAt);
      const completedContent = readFileSync(join(result.worktree.path, "src/first/fake-runtime-result.txt"), "utf8");
      assert.equal(completedContent, "fake runtime wrote during cancellation\n");
      await new Promise(resolve => setTimeout(resolve, 40));
      assert.equal(readFileSync(join(result.worktree.path, "src/first/fake-runtime-result.txt"), "utf8"), completedContent);
    }
  } finally {
    closeScenario(value);
  }
});

test("a runtime that ignores abort returns an indeterminate preserved worktree within a bound", async () => {
  const value = createScenario("fake", 1);
  try {
    const runtime = new FakeRuntimeAdapter();
    const adapter = { runtimeId: runtime.runtimeId,
      capabilities: runtime.capabilities.bind(runtime),
      start: async (): Promise<never> => new Promise(() => {}),
      runChecks: runtime.runChecks.bind(runtime),
    };
    const startedAt = Date.now();
    const result = await executeMission(value.mission, value.policy, adapter, value.repository, value.worktreeRoot);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.code, "RUNTIME_INDETERMINATE");
      assert.equal(result.indeterminate, true);
      assert.ok(result.worktree && existsSync(result.worktree.path));
    }
    assert.ok(Date.now() - startedAt < 3_000);
  } finally {
    closeScenario(value);
  }
});

test("unconfigured runtime and excessive budgets are explicit blockers", () => {
  const value = createScenario();
  try {
    const unconfigured = validateMissionManifest(value.mission, { ...value.policy, configuredRuntime: "unconfigured" });
    assert.equal(unconfigured.ok, false);
    if (!unconfigured.ok) assert.equal(unconfigured.code, "RUNTIME_UNCONFIGURED");

    const tooMuchTime = validateMissionManifest({ ...value.mission, budget: { wallSeconds: 121 } }, value.policy);
    assert.equal(tooMuchTime.ok, false);
    if (!tooMuchTime.ok) assert.equal(tooMuchTime.code, "MISSION_BUDGET_EXCEEDED");
  } finally {
    closeScenario(value);
  }
});
