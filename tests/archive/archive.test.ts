import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createScopeApproval, type ApprovalEvaluationContext } from "../../packages/core/src/approval.ts";
import { loadChange, type ChangeBundlePaths } from "../../packages/core/src/artifacts.ts";
import { applyArchivePlan, archiveSpecPathForCapability, planArchive, type ArchivePlanRequest } from "../../packages/core/src/archive.ts";
import { runArchive } from "../../packages/cli/src/archive-runner.ts";
import type { VerificationReport } from "../../packages/core/src/verification.ts";

const repositoryRoot = new URL("../../", import.meta.url).pathname;
const fixture = "fixtures/archive/valid";
const baseCommit = "1111111111111111111111111111111111111111";
const evaluatedRef = "2222222222222222222222222222222222222222";
const paths: ChangeBundlePaths = {
  change: fixture + "/change.json",
  proposal: fixture + "/proposal.md",
  baseline: fixture + "/baseline.md",
  taskGraph: fixture + "/tasks.json",
  design: fixture + "/design.md",
  plan: fixture + "/plan.md",
  deltas: [fixture + "/specs/core/delta.md"],
  approvalInputs: {
    constitution: fixture + "/constitution.md",
    standards: [fixture + "/standard.md"],
    policies: [fixture + "/policy.md"],
    configs: [fixture + "/config.json"],
  },
  registeredCheckIds: new Set(["unit", "contract"]),
};

function reportFor(
  taskId: string,
  criterionId: string,
  digest: string,
  checkIds: readonly string[],
  reportBaseCommit = baseCommit,
  reportEvaluatedRef = evaluatedRef,
): VerificationReport {
  const observedAt = "2026-12-20T00:00:02.000Z";
  const logs = checkIds.map(checkId => ({
    ref: "sha256:" + createHash("sha256").update(checkId).digest("hex"),
    redacted: true as const,
    content: checkId,
  }));
  return {
    schemaVersion: 1,
    runId: "run-" + taskId,
    changeId: "chg-22222222-2222-4222-8222-222222222222",
    taskId,
    approvalDigest: digest,
    baseCommit: reportBaseCommit,
    reviewedRef: reportEvaluatedRef,
    evaluatedRef: reportEvaluatedRef,
    startedAt: "2026-12-20T00:00:00.000Z",
    completedAt: observedAt,
    automatedStatus: "passed",
    readyForHumanReview: true,
    humanAcceptance: { status: "pending", evaluatedRef: reportEvaluatedRef },
    checks: checkIds.map((checkId, index) => ({
      runId: "run-" + taskId,
      baseCommit: reportBaseCommit,
      evaluatedRef: reportEvaluatedRef,
      checkId,
      step: 1,
      commandDigest: "sha256:" + createHash("sha256")
        .update(JSON.stringify([checkId, 1, ["/usr/bin/node", "--test"], 30_000]))
        .digest("hex"),
      status: "passed" as const,
      startedAt: "2026-12-20T00:00:00.000Z",
      finishedAt: "2026-12-20T00:00:01.000Z",
      observedAt,
      exitCode: 0,
      redactedLogRef: logs[index].ref,
    })),
    redactedLogs: logs,
    changedPaths: [taskId === "T001" ? "packages/core/src/archive.ts" : "tests/archive/archive.test.ts"],
    writePaths: ["packages/core/**", "tests/archive/**"],
    outOfScopePaths: [],
    evaluatedTreeClean: true,
    scopeDiffVerified: true,
    verificationDeadlineMet: true,
    acceptanceCriteria: [{ criterionId, evidenceType: "automated" }],
    acceptanceEvidence: [{ criterionId, evidenceType: "automated", evidenceRefs: ["check:unit:1"] }],
    testFirstEvidence: {
      kind: "test-first",
      testCommit: "3333333333333333333333333333333333333333",
      testPath: "tests/archive/archive.test.ts",
      implementationCommit: reportEvaluatedRef,
      implementationPath: "packages/core/src/archive.ts",
    },
    testFirstEvidenceValidated: true,
    blockers: [],
  };
}

function createRequest(root: string, opts: { currentCommit?: string; baseCommit?: string; includeAllReports?: boolean } = {}): ArchivePlanRequest {
  const currentCommit = opts.currentCommit ?? evaluatedRef;
  const reportBaseCommit = opts.baseCommit ?? baseCommit;
  const loaded = loadChange(root, paths);
  const trustedCheckDefinitions = new Map([
    ["unit", { state: "executable", steps: [{ argv: ["/usr/bin/node", "--test"], timeoutMs: 30_000 }] }],
    ["contract", { state: "executable", steps: [{ argv: ["/usr/bin/node", "--test"], timeoutMs: 30_000 }] }],
  ]);
  const acceptanceContext: ApprovalEvaluationContext = {
    root,
    paths,
    trustedCheckDefinitions,
    gate: "acceptance",
    currentCommit,
    mode: "local",
    trust: "explicit-local-human",
    authorizedReviewers: new Set(["reviewer"]),
  };
  const approvalRecord = createScopeApproval({
    root,
    paths,
    trustedCheckDefinitions,
    gate: "acceptance",
    currentCommit,
    reviewer: "reviewer",
    decision: "approved",
    reviewRef: "review:archive-fixture",
    timestamp: "2026-12-20T00:00:03.000Z",
  });
  const tasks = loaded.tasks;
  const verificationReports = tasks
    .slice(0, opts.includeAllReports === false ? 1 : undefined)
    .map(task => reportFor(task.id, task.acceptance[0].criterionId, loaded.digest, task.checks, reportBaseCommit, currentCommit));
  return {
    root,
    paths,
    acceptanceRecord: approvalRecord,
    acceptanceContext,
    verificationReports,
    specTargets: [{
      capability: "core",
      deltaPaths: paths.deltas,
      baseSnapshot: {
        commit: reportBaseCommit,
        content: readFileSync(join(root, archiveSpecPathForCapability("core")), "utf8"),
      },
    }],
  };
}

function withFixture<T>(run: (root: string) => T): T {
  const temp = mkdtempSync(join(tmpdir(), "grimoire-archive-"));
  const root = join(temp, "repo");
  try {
    cpSync(join(repositoryRoot, fixture), join(root, fixture), { recursive: true });
    mkdirSync(join(root, ".grimoire/specs/core"), { recursive: true });
    cpSync(join(root, fixture, "specs/core.md"), join(root, archiveSpecPathForCapability("core")));
    return run(root);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

test("archive planning is nonmutating and includes spec, history, evidence, and source artifacts in one plan", () => {
  withFixture(root => {
    const specPath = join(root, archiveSpecPathForCapability("core"));
    const before = readFileSync(specPath, "utf8");
    const request = createRequest(root);
    const plan = planArchive(request);
    assert.equal(readFileSync(specPath, "utf8"), before);
    assert.equal(plan.evaluatedRef, evaluatedRef);
    assert.ok(plan.writes.some(write => write.kind === "specification" && write.path === ".grimoire/specs/core/spec.md"));
    assert.ok(plan.writes.some(write => write.path.endsWith("/proposal.md")));
    assert.ok(plan.writes.some(write => write.path.endsWith("/design.md")));
    assert.ok(plan.writes.some(write => write.path.endsWith("/tasks.json")));
    assert.ok(plan.writes.some(write => write.path.endsWith("/deltas/01-core-delta.md")));
    assert.ok(plan.writes.some(write => write.path.endsWith("/evidence/T001.json")));
    assert.ok(plan.writes.some(write => write.path.endsWith("/acceptance.json")));
    assert.ok(plan.integrationFiles.includes(".grimoire/specs/core/spec.md"));
  });
});

test("archive apply preserves unrelated requirements and history while updating only the matching capability", () => {
  withFixture(root => {
    const request = createRequest(root);
    const plan = planArchive(request);
    const result = applyArchivePlan(request, plan);
    const spec = readFileSync(join(root, archiveSpecPathForCapability("core")), "utf8");
    assert.equal(result.applied.length, plan.writes.length);
    assert.match(spec, /REQ-CORE-001 — Archive accepted changes/);
    assert.match(spec, /REQ-CORE-010 — Existing behavior with archive support/);
    assert.doesNotMatch(spec, /The previous behavior remains supported\./);
    assert.match(spec, /## History\n\n- Initial baseline recorded before the change\./);
    assert.match(spec, /REQ-CORE-020 — Unrelated preserved behavior/);
    assert.match(spec, /Given an archived change, then retain the earlier audit record\./);
    assert.ok(existsSync(join(root, ".grimoire/changes/archive/chg-22222222-2222-4222-8222-222222222222/proposal.md")));
    assert.ok(existsSync(join(root, ".grimoire/changes/archive/chg-22222222-2222-4222-8222-222222222222/tasks.json")));
  });
});

test("baseline conflict blocks planning before any archive file is created", () => {
  withFixture(root => {
    const request = createRequest(root);
    const specPath = join(root, archiveSpecPathForCapability("core"));
    writeFileSync(specPath, readFileSync(specPath, "utf8").replace("Initial baseline", "Concurrent baseline"));
    const archiveDirectory = ".grimoire/changes/archive/chg-22222222-2222-4222-8222-222222222222";
    assert.throws(() => planArchive(request), /ARCHIVE_BASE_CONFLICT/);
    assert.equal(existsSync(join(root, archiveDirectory)), false);
  });
});

test("apply checks every destination before writing and leaves no partial update on a late conflict", () => {
  withFixture(root => {
    const request = createRequest(root);
    const plan = planArchive(request);
    const specPath = join(root, archiveSpecPathForCapability("core"));
    writeFileSync(specPath, "Concurrent edit after planning.\n");
    assert.throws(() => applyArchivePlan(request, plan), /ARCHIVE_PLAN_STALE|ARCHIVE_BASE_CONFLICT/);
    assert.equal(readFileSync(specPath, "utf8"), "Concurrent edit after planning.\n");
    assert.equal(existsSync(join(root, ".grimoire/changes/archive/chg-22222222-2222-4222-8222-222222222222/proposal.md")), false);
  });
});

test("an already applied archive is an idempotent no-op", () => {
  withFixture(root => {
    const request = createRequest(root);
    applyArchivePlan(request, planArchive(request));
    const retry = planArchive(request);
    assert.deepEqual(retry.writes, []);
    assert.ok(retry.unchangedPaths.includes(".grimoire/specs/core/spec.md"));
    assert.deepEqual(applyArchivePlan(request, retry), { applied: [], unchanged: retry.unchangedPaths });
  });
});

test("an archive destination collision blocks before changing the living specification", () => {
  withFixture(root => {
    const archiveDirectory = ".grimoire/changes/archive/chg-22222222-2222-4222-8222-222222222222";
    mkdirSync(join(root, archiveDirectory), { recursive: true });
    writeFileSync(join(root, archiveDirectory, "proposal.md"), "A different archived proposal.\n");
    const specPath = join(root, archiveSpecPathForCapability("core"));
    const before = readFileSync(specPath, "utf8");
    assert.throws(() => planArchive(createRequest(root)), /ARCHIVE_PATH_CONFLICT/);
    assert.equal(readFileSync(specPath, "utf8"), before);
  });
});

test("missing acceptance and stale evaluated evidence block the archive", () => {
  withFixture(root => {
    const request = createRequest(root);
    assert.throws(() => planArchive({ ...request, acceptanceRecord: undefined }), /APPROVAL_MISSING/);
    assert.throws(() => planArchive({
      ...request,
      acceptanceContext: { ...request.acceptanceContext, currentCommit: "4444444444444444444444444444444444444444" },
    }), /STALE_APPROVAL|VERIFICATION_REF_MISMATCH|ARCHIVE_EVIDENCE_STALE/);
  });
});

test("missing task verification blocks the full change archive", () => {
  withFixture(root => {
    assert.throws(() => planArchive(createRequest(root, { includeAllReports: false })), /ARCHIVE_EVIDENCE_MISSING/);
  });
});

test("missing acceptance evidence and invalid redacted logs block the archive", () => {
  withFixture(root => {
    const request = createRequest(root);
    const missingEvidence = structuredClone(request) as ArchivePlanRequest;
    (missingEvidence.verificationReports[0].acceptanceEvidence as VerificationReport["acceptanceEvidence"]) = [];
    assert.throws(() => planArchive(missingEvidence), /ARCHIVE_ACCEPTANCE_MISSING/);

    const invalidLog = structuredClone(request) as ArchivePlanRequest;
    const log = invalidLog.verificationReports[0].redactedLogs[0];
    (invalidLog.verificationReports[0].redactedLogs as VerificationReport["redactedLogs"])[0] = {
      ...log,
      content: "password=unredacted-value",
    };
    assert.throws(() => planArchive(invalidLog), /ARCHIVE_LOG_INVALID/);
  });
});

test("CLI adapter checks the real Git ref and base snapshot before dry-run or apply", () => {
  withFixture(root => {
    mkdirSync(join(root, ".grimoire/specs/core"), { recursive: true });
    cpSync(join(root, fixture, "specs/core.md"), join(root, archiveSpecPathForCapability("core")));
    execFileSync("git", ["-C", root, "init", "-q"]);
    execFileSync("git", ["-C", root, "add", ".grimoire/specs/core/spec.md"]);
    execFileSync("git", ["-C", root, "-c", "user.name=Archive Test", "-c", "user.email=archive@example.invalid", "commit", "-qm", "approved baseline"]);
    const actualBase = execFileSync("git", ["-C", root, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    const changePath = join(root, fixture, "change.json");
    const change = JSON.parse(readFileSync(changePath, "utf8")) as Record<string, unknown>;
    change.baseCommit = actualBase;
    writeFileSync(changePath, JSON.stringify(change, null, 2) + "\n");
    execFileSync("git", ["-C", root, "add", "."]);
    execFileSync("git", ["-C", root, "-c", "user.name=Archive Test", "-c", "user.email=archive@example.invalid", "commit", "-qm", "accepted change"]);
    const actualHead = execFileSync("git", ["-C", root, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    const request = createRequest(root, { baseCommit: actualBase, currentCommit: actualHead });
    const preview = runArchive(request, true);
    assert.equal(preview.state, "planned");
    assert.deepEqual(preview.appliedPaths, []);
    assert.equal(existsSync(join(root, ".grimoire/changes/archive/chg-22222222-2222-4222-8222-222222222222/proposal.md")), false);
    const applied = runArchive(request, false);
    assert.equal(applied.state, "applied");
    assert.ok(applied.appliedPaths.includes(".grimoire/specs/core/spec.md"));
  });
});
