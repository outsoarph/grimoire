import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { hostname, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { createScopeApproval, type ApprovalEvaluationContext } from "../../packages/core/src/approval.ts";
import { loadChange, type ChangeBundlePaths } from "../../packages/core/src/artifacts.ts";
import {
  applyArchivePlan as applyArchivePlanCore,
  archiveSpecPathForCapability,
  planArchive as planArchiveCore,
  recoverArchiveTransaction,
  withArchiveTransaction,
  type ArchivePlanRequest,
  type ArchiveTransactionJournal,
  type ArchiveTransactionContext,
  type VerifiedArchiveBaseSnapshots,
} from "../../packages/core/src/archive.ts";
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

function fixtureVerifiedBaseSnapshots(request: ArchivePlanRequest): VerifiedArchiveBaseSnapshots {
  return new Map(request.specTargets.map(target => [archiveSpecPathForCapability(target.capability), target.baseSnapshot])) as unknown as VerifiedArchiveBaseSnapshots;
}

function planArchive(request: ArchivePlanRequest, transaction?: ArchiveTransactionContext) {
  return planArchiveCore(request, fixtureVerifiedBaseSnapshots(request), transaction);
}

function applyArchivePlan(request: ArchivePlanRequest, plan: ReturnType<typeof planArchive>, transaction?: ArchiveTransactionContext) {
  return applyArchivePlanCore(request, plan, fixtureVerifiedBaseSnapshots(request), transaction);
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

function afterIdentity(path: string): { afterDev: string; afterIno: string } {
  const stat = statSync(path, { bigint: true });
  return { afterDev: stat.dev.toString(), afterIno: stat.ino.toString() };
}

function writeStagedFile(path: string, content: string | Buffer, mode = 0o644): { afterDev: string; afterIno: string } {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, { mode });
  return afterIdentity(path);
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

test("the exported archive planner rejects unverified caller-supplied base snapshots", () => {
  withFixture(root => {
    const request = createRequest(root);
    const unverifiedPlanner = planArchiveCore as unknown as (input: ArchivePlanRequest) => unknown;
    assert.throws(() => unverifiedPlanner(request), /ARCHIVE_BASE_INVALID/);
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
    assert.equal(existsSync(join(root, ".grimoire/.grim-archive-transaction.json")), false);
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

test("archive rejects missing and out-of-window verification timestamps", () => {
  withFixture(root => {
    const request = createRequest(root);
    const source = request.verificationReports[0];
    assert.ok(source);
    const corruptions: Array<(report: Record<string, unknown>) => void> = [
      report => { delete report.startedAt; },
      report => { report.completedAt = "not-a-time"; },
      report => { report.completedAt = "2026-12-19T23:59:59.000Z"; },
      report => {
        const checks = report.checks as Array<Record<string, unknown>>;
        delete checks[0].startedAt;
      },
      report => {
        const checks = report.checks as Array<Record<string, unknown>>;
        delete checks[0].finishedAt;
      },
      report => {
        const checks = report.checks as Array<Record<string, unknown>>;
        delete checks[0].observedAt;
      },
      report => {
        const checks = report.checks as Array<Record<string, unknown>>;
        checks[0].startedAt = "2026-12-19T23:59:59.000Z";
      },
      report => {
        const checks = report.checks as Array<Record<string, unknown>>;
        checks[0].finishedAt = "2026-12-20T00:00:03.000Z";
      },
      report => {
        const checks = report.checks as Array<Record<string, unknown>>;
        checks[0].observedAt = "2026-12-20T00:00:00.500Z";
      },
    ];
    for (const corrupt of corruptions) {
      const malformed = JSON.parse(JSON.stringify(source)) as Record<string, unknown>;
      corrupt(malformed);
      const verificationReports = [malformed as unknown as VerificationReport, ...request.verificationReports.slice(1)];
      assert.throws(() => planArchive({ ...request, verificationReports }), /ARCHIVE_EVIDENCE_INVALID/);
    }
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

test("manual acceptance evidence rejects credentials in reference strings", () => {
  withFixture(root => {
    const seed = createRequest(root);
    const taskGraphPath = join(root, seed.paths.taskGraph);
    const taskGraph = JSON.parse(readFileSync(taskGraphPath, "utf8")) as {
      tasks: Array<{ acceptance: Array<{ criterionId: string; evidenceType: string }> }>;
    };
    const criterion = taskGraph.tasks[0].acceptance[0];
    assert.ok(criterion);
    criterion.evidenceType = "manual";
    writeFileSync(taskGraphPath, JSON.stringify(taskGraph, null, 2) + "\n");

    const request = createRequest(root);
    const report = request.verificationReports.find(item => item.acceptanceCriteria.some(value => value.criterionId === criterion.criterionId));
    assert.ok(report);
    const mutableReport = report as unknown as {
      acceptanceCriteria: Array<{ criterionId: string; evidenceType: string }>;
      acceptanceEvidence: Array<{ criterionId: string; evidenceType: string; evidenceRefs: string[] }>;
    };
    for (const item of mutableReport.acceptanceCriteria) {
      if (item.criterionId === criterion.criterionId) item.evidenceType = "manual";
    }
    for (const item of mutableReport.acceptanceEvidence) {
      if (item.criterionId === criterion.criterionId) {
        item.evidenceType = "manual";
        item.evidenceRefs = ["manual:password=leaked-value"];
      }
    }
    assert.throws(() => planArchive(request), /ARCHIVE_ACCEPTANCE_INVALID/);
  });
});

test("archived verification evidence omits unrecognized top-level and nested fields", () => {
  withFixture(root => {
    const request = structuredClone(createRequest(root)) as ArchivePlanRequest;
    const report = request.verificationReports[0] as unknown as Record<string, unknown>;
    report.privateNote = "top-level-secret-marker";
    (report.checks as Array<Record<string, unknown>>)[0].debugOutput = "check-secret-marker";
    (report.redactedLogs as Array<Record<string, unknown>>)[0].providerPayload = "log-secret-marker";
    (report.acceptanceEvidence as Array<Record<string, unknown>>)[0].privateContext = "evidence-secret-marker";

    const plan = planArchive(request);
    const evidence = plan.writes.find(write => write.path.endsWith("/evidence/T001.json"))?.content;
    assert.ok(evidence);
    assert.match(evidence, /"redactedLogs"/);
    assert.doesNotMatch(evidence, /secret-marker/);
  });
});

test("archive recovery rolls back an interrupted partial update from its durable journal", () => {
  withFixture(root => {
    const path = archiveSpecPathForCapability("core");
    const absolutePath = join(root, path);
    const before = readFileSync(absolutePath);
    const after = Buffer.from("Simulated archive write before process interruption.\n");
    const transactionId = "11111111-1111-4111-8111-111111111111";
    const stagedDirectory = join(root, ".grimoire/changes/archive/chg-22222222-2222-4222-8222-222222222222");
    const stagedPath = join(stagedDirectory, ".grim-archive-" + transactionId + "-2.tmp");
    writeFileSync(absolutePath, after);
    const specAfterIdentity = afterIdentity(absolutePath);
    const proposalStageIdentity = writeStagedFile(stagedPath, "Archived proposal.\n");
    const journal: ArchiveTransactionJournal = {
      schemaVersion: 1,
      transactionId,
      changeId: "chg-22222222-2222-4222-8222-222222222222",
      writes: [{
        path,
        beforeSha256: createHash("sha256").update(before).digest("hex"),
        beforeContentBase64: before.toString("base64"),
        beforeMode: statSync(absolutePath).mode & 0o777,
        afterSha256: createHash("sha256").update(after).digest("hex"),
        afterMode: statSync(absolutePath).mode & 0o777,
        ...specAfterIdentity,
        temporaryPath: ".grimoire/specs/core/.grim-archive-" + transactionId + "-1.tmp",
      }, {
        path: ".grimoire/changes/archive/chg-22222222-2222-4222-8222-222222222222/proposal.md",
        beforeSha256: null,
        beforeContentBase64: null,
        beforeMode: null,
        afterSha256: createHash("sha256").update("Archived proposal.\n").digest("hex"),
        afterMode: 0o644,
        ...proposalStageIdentity,
        temporaryPath: ".grimoire/changes/archive/chg-22222222-2222-4222-8222-222222222222/.grim-archive-" + transactionId + "-2.tmp",
      }],
    };
    writeFileSync(join(root, ".grimoire/.grim-archive-transaction.json"), JSON.stringify(journal));

    assert.equal(recoverArchiveTransaction(root), "rolled-back");
    assert.deepEqual(readFileSync(absolutePath), before);
    assert.equal(existsSync(stagedPath), false);
    assert.equal(existsSync(join(root, ".grimoire/.grim-archive-transaction.json")), false);
  });
});

test("archive recovery leaves a concurrent destination change intact and reports conflict", () => {
  withFixture(root => {
    const path = archiveSpecPathForCapability("core");
    const absolutePath = join(root, path);
    const before = readFileSync(absolutePath);
    const after = Buffer.from("Planned archive write.\n");
    const concurrent = Buffer.from("Concurrent user edit.\n");
    const transactionId = "22222222-2222-4222-8222-222222222222";
    const stagePath = join(root, ".grimoire/specs/core/.grim-archive-" + transactionId + "-1.tmp");
    const stagedIdentity = writeStagedFile(stagePath, after, statSync(absolutePath).mode & 0o777);
    writeFileSync(absolutePath, concurrent);
    const journal: ArchiveTransactionJournal = {
      schemaVersion: 1,
      transactionId,
      changeId: "chg-22222222-2222-4222-8222-222222222222",
      writes: [{
        path,
        beforeSha256: createHash("sha256").update(before).digest("hex"),
        beforeContentBase64: before.toString("base64"),
        beforeMode: statSync(absolutePath).mode & 0o777,
        afterSha256: createHash("sha256").update(after).digest("hex"),
        afterMode: statSync(absolutePath).mode & 0o777,
        ...stagedIdentity,
        temporaryPath: ".grimoire/specs/core/.grim-archive-" + transactionId + "-1.tmp",
      }],
    };
    writeFileSync(join(root, ".grimoire/.grim-archive-transaction.json"), JSON.stringify(journal));

    assert.throws(() => recoverArchiveTransaction(root), /ARCHIVE_RECOVERY_CONFLICT/);
    assert.deepEqual(readFileSync(absolutePath), concurrent);
    assert.equal(existsSync(join(root, ".grimoire/.grim-archive-transaction.json")), true);
  });
});

test("archive recovery rejects a same-content destination replacement", () => {
  withFixture(root => {
    const path = archiveSpecPathForCapability("core");
    const absolutePath = join(root, path);
    const before = readFileSync(absolutePath);
    const after = Buffer.from("Planned archive write.\n");
    const transactionId = "88888888-8888-4888-8888-888888888888";
    const expectedIdentityPath = join(root, ".grimoire/specs/core/.expected-archive-after");
    const expectedIdentity = writeStagedFile(expectedIdentityPath, after, statSync(absolutePath).mode & 0o777);
    const replacementPath = join(root, ".grimoire/specs/core/.replacement-archive-after");
    writeStagedFile(replacementPath, after, statSync(absolutePath).mode & 0o777);
    renameSync(replacementPath, absolutePath);
    const journal: ArchiveTransactionJournal = {
      schemaVersion: 1,
      transactionId,
      changeId: "chg-22222222-2222-4222-8222-222222222222",
      writes: [{
        path,
        beforeSha256: createHash("sha256").update(before).digest("hex"),
        beforeContentBase64: before.toString("base64"),
        beforeMode: statSync(expectedIdentityPath).mode & 0o777,
        afterSha256: createHash("sha256").update(after).digest("hex"),
        afterMode: statSync(absolutePath).mode & 0o777,
        ...expectedIdentity,
        temporaryPath: ".grimoire/specs/core/.grim-archive-" + transactionId + "-1.tmp",
      }],
    };
    const journalPath = join(root, ".grimoire/.grim-archive-transaction.json");
    writeFileSync(journalPath, JSON.stringify(journal));

    assert.throws(() => recoverArchiveTransaction(root), /ARCHIVE_RECOVERY_CONFLICT/);
    assert.deepEqual(readFileSync(absolutePath), after);
    assert.equal(existsSync(journalPath), true);
  });
});

test("archive recovery preserves an unrelated file at a staged temp path", () => {
  withFixture(root => {
    const path = archiveSpecPathForCapability("core");
    const absolutePath = join(root, path);
    const before = readFileSync(absolutePath);
    const after = Buffer.from("Planned archive write.\n");
    const transactionId = "44444444-4444-4444-8444-444444444444";
    const expectedIdentityPath = join(root, ".grimoire/specs/core/.expected-archive-stage");
    const expectedIdentity = writeStagedFile(expectedIdentityPath, after, statSync(absolutePath).mode & 0o777);
    const journal: ArchiveTransactionJournal = {
      schemaVersion: 1,
      transactionId,
      changeId: "chg-22222222-2222-4222-8222-222222222222",
      writes: [{
        path,
        beforeSha256: createHash("sha256").update(before).digest("hex"),
        beforeContentBase64: before.toString("base64"),
        beforeMode: statSync(absolutePath).mode & 0o777,
        afterSha256: createHash("sha256").update(after).digest("hex"),
        afterMode: statSync(absolutePath).mode & 0o777,
        ...expectedIdentity,
        temporaryPath: ".grimoire/specs/core/.grim-archive-" + transactionId + "-1.tmp",
      }],
    };
    const stagedPath = join(root, journal.writes[0].temporaryPath);
    writeFileSync(stagedPath, after, { mode: statSync(absolutePath).mode & 0o777 });
    const unrelated = readFileSync(stagedPath);
    writeFileSync(join(root, ".grimoire/.grim-archive-transaction.json"), JSON.stringify(journal));

    assert.throws(() => recoverArchiveTransaction(root), /ARCHIVE_RECOVERY_CONFLICT/);
    assert.deepEqual(readFileSync(stagedPath), unrelated);
    assert.equal(existsSync(join(root, ".grimoire/.grim-archive-transaction.json")), true);
  });
});

test("archive recovery restores and reports a journal changed during cleanup", () => {
  withFixture(root => {
    const path = archiveSpecPathForCapability("core");
    const absolutePath = join(root, path);
    const before = readFileSync(absolutePath);
    const after = Buffer.from("Already applied archive write.\n");
    const transactionId = "55555555-5555-4555-8555-555555555555";
    writeFileSync(absolutePath, after);
    const appliedIdentity = afterIdentity(absolutePath);
    const journal: ArchiveTransactionJournal = {
      schemaVersion: 1,
      transactionId,
      changeId: "chg-22222222-2222-4222-8222-222222222222",
      writes: [{
        path,
        beforeSha256: createHash("sha256").update(before).digest("hex"),
        beforeContentBase64: before.toString("base64"),
        beforeMode: statSync(absolutePath).mode & 0o777,
        afterSha256: createHash("sha256").update(after).digest("hex"),
        afterMode: statSync(absolutePath).mode & 0o777,
        ...appliedIdentity,
        temporaryPath: ".grimoire/specs/core/.grim-archive-" + transactionId + "-1.tmp",
      }],
    };
    const journalPath = join(root, ".grimoire/.grim-archive-transaction.json");
    writeFileSync(journalPath, JSON.stringify(journal));
    const originalUnlink = fs.unlinkSync;
    fs.unlinkSync = ((path: fs.PathLike) => {
      if (String(path).endsWith("/.grim-archive-transaction.json.remove")) {
        writeFileSync(path, "Modified journal during cleanup.\n");
      }
      originalUnlink(path);
    }) as typeof fs.unlinkSync;
    syncBuiltinESMExports();
    try {
      assert.throws(() => recoverArchiveTransaction(root), /ARCHIVE_RECOVERY_CONFLICT/);
    } finally {
      fs.unlinkSync = originalUnlink;
      syncBuiltinESMExports();
    }
    assert.equal(readFileSync(journalPath, "utf8"), "Modified journal during cleanup.\n");
    assert.deepEqual(readFileSync(absolutePath), after);
  });
});

test("archive recovery restores a journal interrupted during cleanup", () => {
  withFixture(root => {
    const path = archiveSpecPathForCapability("core");
    const absolutePath = join(root, path);
    const before = readFileSync(absolutePath);
    const after = Buffer.from("Applied before interrupted journal cleanup.\n");
    const transactionId = "66666666-6666-4666-8666-666666666666";
    writeFileSync(absolutePath, after);
    const appliedIdentity = afterIdentity(absolutePath);
    const journal: ArchiveTransactionJournal = {
      schemaVersion: 1,
      transactionId,
      changeId: "chg-22222222-2222-4222-8222-222222222222",
      writes: [{
        path,
        beforeSha256: createHash("sha256").update(before).digest("hex"),
        beforeContentBase64: before.toString("base64"),
        beforeMode: statSync(absolutePath).mode & 0o777,
        afterSha256: createHash("sha256").update(after).digest("hex"),
        afterMode: statSync(absolutePath).mode & 0o777,
        ...appliedIdentity,
        temporaryPath: ".grimoire/specs/core/.grim-archive-" + transactionId + "-1.tmp",
      }],
    };
    const pendingPath = join(root, ".grimoire/.grim-archive-transaction.json.remove");
    writeFileSync(pendingPath, JSON.stringify(journal));

    assert.equal(recoverArchiveTransaction(root), "completed");
    assert.deepEqual(readFileSync(absolutePath), after);
    assert.equal(existsSync(join(root, ".grimoire/.grim-archive-transaction.json")), false);
    assert.equal(existsSync(pendingPath), false);
  });
});

test("archive recovery rejects a rollback staging file changed before replacement", () => {
  withFixture(root => {
    const path = archiveSpecPathForCapability("core");
    const absolutePath = join(root, path);
    const before = readFileSync(absolutePath);
    const after = Buffer.from("Planned archive write before rollback.\n");
    const tampered = Buffer.from("Different rollback bytes.\n");
    const transactionId = "77777777-7777-4777-8777-777777777777";
    writeFileSync(absolutePath, after);
    const appliedIdentity = afterIdentity(absolutePath);
    const proposalPath = ".grimoire/changes/archive/chg-22222222-2222-4222-8222-222222222222/proposal.md";
    const proposalStagePath = join(root, dirname(proposalPath), ".grim-archive-" + transactionId + "-2.tmp");
    const proposalStageIdentity = writeStagedFile(proposalStagePath, "Archived proposal.\n");
    const journal: ArchiveTransactionJournal = {
      schemaVersion: 1,
      transactionId,
      changeId: "chg-22222222-2222-4222-8222-222222222222",
      writes: [{
        path,
        beforeSha256: createHash("sha256").update(before).digest("hex"),
        beforeContentBase64: before.toString("base64"),
        beforeMode: statSync(absolutePath).mode & 0o777,
        afterSha256: createHash("sha256").update(after).digest("hex"),
        afterMode: statSync(absolutePath).mode & 0o777,
        ...appliedIdentity,
        temporaryPath: ".grimoire/specs/core/.grim-archive-" + transactionId + "-1.tmp",
      }, {
        path: proposalPath,
        beforeSha256: null,
        beforeContentBase64: null,
        beforeMode: null,
        afterSha256: createHash("sha256").update("Archived proposal.\n").digest("hex"),
        afterMode: 0o644,
        ...proposalStageIdentity,
        temporaryPath: ".grimoire/changes/archive/chg-22222222-2222-4222-8222-222222222222/.grim-archive-" + transactionId + "-2.tmp",
      }],
    };
    const journalPath = join(root, ".grimoire/.grim-archive-transaction.json");
    writeFileSync(journalPath, JSON.stringify(journal));
    const originalLstat = fs.lstatSync;
    let changed = false;
    let rollbackStagePath = "";
    fs.lstatSync = ((...args: Parameters<typeof fs.lstatSync>) => {
      const target = args[0];
      if (!changed && String(target).endsWith(".rollback.tmp")) {
        changed = true;
        rollbackStagePath = join(dirname(absolutePath), String(target).split("/").at(-1)!);
        writeFileSync(target, tampered);
      }
      return originalLstat(...args);
    }) as typeof fs.lstatSync;
    syncBuiltinESMExports();
    try {
      assert.throws(() => recoverArchiveTransaction(root), /ARCHIVE_RECOVERY_CONFLICT/);
    } finally {
      fs.lstatSync = originalLstat;
      syncBuiltinESMExports();
    }
    assert.equal(changed, true);
    assert.deepEqual(readFileSync(absolutePath), after);
    assert.deepEqual(readFileSync(rollbackStagePath), tampered);
    assert.equal(existsSync(journalPath), true);
  });
});

test("stale archive-lock cleanup is fenced from an active acquisition", () => {
  withFixture(root => {
    const lockPath = join(root, ".grimoire/.grim-archive-lock");
    const gatePath = join(root, ".grimoire/.grim-archive-lock-acquire");
    const staleLock = JSON.stringify({ schemaVersion: 1, pid: 99999999, hostname: hostname(), token: "stale-lock-token-0001" }) + "\n";
    const activeGate = JSON.stringify({ schemaVersion: 1, pid: process.pid, hostname: hostname(), token: "active-gate-token-0001" }) + "\n";
    writeFileSync(lockPath, staleLock, { mode: 0o600 });
    writeFileSync(gatePath, activeGate, { mode: 0o600 });

    assert.throws(() => withArchiveTransaction(root, () => "entered"), /ARCHIVE_BUSY/);
    assert.equal(readFileSync(lockPath, "utf8"), staleLock);
    assert.equal(readFileSync(gatePath, "utf8"), activeGate);

    rmSync(gatePath);
    assert.equal(withArchiveTransaction(root, () => "entered"), "entered");
    assert.equal(existsSync(lockPath), false);
    assert.equal(existsSync(gatePath), false);
  });
});

test("archive transaction refuses a replaced project root", () => {
  withFixture(root => {
    const request = createRequest(root);
    const movedRoot = root + ".moved";
    withArchiveTransaction(root, transaction => {
      renameSync(root, movedRoot);
      mkdirSync(root);
      assert.throws(() => planArchive(request, transaction), /ARCHIVE_ROOT_CHANGED/);
      assert.equal(existsSync(join(root, ".grimoire")), false);
    });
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

    const transactionId = "33333333-3333-4333-8333-333333333333";
    const interruptedSpecIndex = preview.plan.writes.findIndex(write => write.kind === "specification");
    const journal: ArchiveTransactionJournal = {
      schemaVersion: 1,
      transactionId,
      changeId: preview.plan.changeId,
      writes: preview.plan.writes.map((write, index) => {
        const target = join(root, write.path);
        const exists = existsSync(target);
        const before = exists ? readFileSync(target) : null;
        const mode = exists ? statSync(target).mode & 0o777 : 0o644;
        const temporaryPath = write.path.slice(0, write.path.lastIndexOf("/") + 1) + ".grim-archive-" + transactionId + "-" + String(index + 1) + ".tmp";
        const stageIdentity = writeStagedFile(join(root, temporaryPath), write.content, mode);
        if (index === interruptedSpecIndex) renameSync(join(root, temporaryPath), target);
        return {
          path: write.path,
          beforeSha256: before ? createHash("sha256").update(before).digest("hex") : null,
          beforeContentBase64: before ? before.toString("base64") : null,
          beforeMode: exists ? mode : null,
          afterSha256: write.contentSha256,
          afterMode: mode,
          ...stageIdentity,
          temporaryPath,
        };
      }),
    };
    writeFileSync(join(root, ".grimoire/.grim-archive-transaction.json"), JSON.stringify(journal));
    const wrapperDirectory = join(root, "..", "git-wrapper");
    mkdirSync(wrapperDirectory);
    const realGit = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
    const marker = join(root, "..", "git-lock-checks.log");
    const wrapper = join(wrapperDirectory, "git");
    writeFileSync(wrapper, "#!/bin/sh\nif [ -f \"$GRIM_ARCHIVE_TEST_LOCK\" ]; then echo locked >> \"$GRIM_ARCHIVE_TEST_MARKER\"; else echo missing >> \"$GRIM_ARCHIVE_TEST_MARKER\"; fi\nexec \"$GRIM_ARCHIVE_TEST_REAL_GIT\" \"$@\"\n");
    chmodSync(wrapper, 0o755);
    const previousPath = process.env.PATH;
    const previousLock = process.env.GRIM_ARCHIVE_TEST_LOCK;
    const previousMarker = process.env.GRIM_ARCHIVE_TEST_MARKER;
    const previousRealGit = process.env.GRIM_ARCHIVE_TEST_REAL_GIT;
    let applied: ReturnType<typeof runArchive> | undefined;
    try {
      process.env.PATH = wrapperDirectory + ":" + (previousPath ?? "");
      process.env.GRIM_ARCHIVE_TEST_LOCK = join(root, ".grimoire/.grim-archive-lock");
      process.env.GRIM_ARCHIVE_TEST_MARKER = marker;
      process.env.GRIM_ARCHIVE_TEST_REAL_GIT = realGit;
      applied = runArchive(request, false);
    } finally {
      if (previousPath === undefined) delete process.env.PATH; else process.env.PATH = previousPath;
      if (previousLock === undefined) delete process.env.GRIM_ARCHIVE_TEST_LOCK; else process.env.GRIM_ARCHIVE_TEST_LOCK = previousLock;
      if (previousMarker === undefined) delete process.env.GRIM_ARCHIVE_TEST_MARKER; else process.env.GRIM_ARCHIVE_TEST_MARKER = previousMarker;
      if (previousRealGit === undefined) delete process.env.GRIM_ARCHIVE_TEST_REAL_GIT; else process.env.GRIM_ARCHIVE_TEST_REAL_GIT = previousRealGit;
    }
    assert.ok(applied);
    assert.equal(applied.state, "applied");
    assert.ok(applied.appliedPaths.includes(".grimoire/specs/core/spec.md"));
    assert.equal(existsSync(join(root, ".grimoire/.grim-archive-transaction.json")), false);
    const lockChecks = readFileSync(marker, "utf8").trim().split("\n");
    assert.ok(lockChecks.length > 0);
    assert.ok(lockChecks.every(value => value === "locked"));
  });
});

test("CLI adapter distinguishes an absent base path from a Git read failure", () => {
  withFixture(root => {
    execFileSync("git", ["-C", root, "init", "-q"]);
    execFileSync("git", ["-C", root, "add", "."]);
    execFileSync("git", ["-C", root, "-c", "user.name=Archive Test", "-c", "user.email=archive@example.invalid", "commit", "-qm", "approved baseline"]);
    const actualBase = execFileSync("git", ["-C", root, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    const changePath = join(root, fixture, "change.json");
    const change = JSON.parse(readFileSync(changePath, "utf8")) as Record<string, unknown>;
    change.baseCommit = actualBase;
    writeFileSync(changePath, JSON.stringify(change, null, 2) + "\n");
    execFileSync("git", ["-C", root, "add", fixture + "/change.json"]);
    execFileSync("git", ["-C", root, "-c", "user.name=Archive Test", "-c", "user.email=archive@example.invalid", "commit", "-qm", "accepted change"]);
    const actualHead = execFileSync("git", ["-C", root, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    const request = createRequest(root, { baseCommit: actualBase, currentCommit: actualHead });
    const specTargets = request.specTargets.map(target => ({
      ...target,
      baseSnapshot: { commit: actualBase, content: null },
    }));
    const wrapperDirectory = join(root, "..", "git-failure-wrapper");
    mkdirSync(wrapperDirectory);
    const realGit = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
    const wrapper = join(wrapperDirectory, "git");
    writeFileSync(wrapper, "#!/bin/sh\nfor arg in \"$@\"; do if [ \"$arg\" = show ]; then exit 1; fi; done\nexec \"$GRIM_ARCHIVE_TEST_REAL_GIT\" \"$@\"\n");
    chmodSync(wrapper, 0o755);
    const previousPath = process.env.PATH;
    const previousRealGit = process.env.GRIM_ARCHIVE_TEST_REAL_GIT;
    try {
      process.env.PATH = wrapperDirectory + ":" + (previousPath ?? "");
      process.env.GRIM_ARCHIVE_TEST_REAL_GIT = realGit;
      assert.throws(() => runArchive({ ...request, specTargets }, true), /GIT_STATE_UNAVAILABLE/);
    } finally {
      if (previousPath === undefined) delete process.env.PATH; else process.env.PATH = previousPath;
      if (previousRealGit === undefined) delete process.env.GRIM_ARCHIVE_TEST_REAL_GIT; else process.env.GRIM_ARCHIVE_TEST_REAL_GIT = previousRealGit;
    }
  });
});

test("CLI adapter classifies merge-base failures other than status 1 as unavailable Git state", () => {
  withFixture(root => {
    execFileSync("git", ["-C", root, "init", "-q"]);
    execFileSync("git", ["-C", root, "add", "."]);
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
    const wrapperDirectory = join(root, "..", "git-merge-base-failure-wrapper");
    mkdirSync(wrapperDirectory);
    const realGit = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
    const wrapper = join(wrapperDirectory, "git");
    writeFileSync(wrapper, "#!/bin/sh\nfor arg in \"$@\"; do if [ \"$arg\" = merge-base ]; then exit 128; fi; done\nexec \"$GRIM_ARCHIVE_TEST_REAL_GIT\" \"$@\"\n");
    chmodSync(wrapper, 0o755);
    const previousPath = process.env.PATH;
    const previousRealGit = process.env.GRIM_ARCHIVE_TEST_REAL_GIT;
    try {
      process.env.PATH = wrapperDirectory + ":" + (previousPath ?? "");
      process.env.GRIM_ARCHIVE_TEST_REAL_GIT = realGit;
      assert.throws(() => runArchive(request, true), /GIT_STATE_UNAVAILABLE/);
    } finally {
      if (previousPath === undefined) delete process.env.PATH; else process.env.PATH = previousPath;
      if (previousRealGit === undefined) delete process.env.GRIM_ARCHIVE_TEST_REAL_GIT; else process.env.GRIM_ARCHIVE_TEST_REAL_GIT = previousRealGit;
    }
  });
});
