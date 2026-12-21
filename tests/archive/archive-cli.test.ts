import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir, userInfo } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import test from "node:test";
import { createScopeApproval } from "../../packages/core/src/approval.ts";
import { loadChange, type ChangeBundlePaths, type Task } from "../../packages/core/src/artifacts.ts";
import { archiveCommandExitCodeFor } from "../../packages/cli/src/archive-command.ts";
import type { VerificationReport } from "../../packages/core/src/verification.ts";
import { CHECKS, getCheck } from "../../scripts/bootstrap/check-registry.ts";

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const executable = join(repositoryRoot, "packages/cli/bin/grim-archive.ts");

function invoke(args: string[]): ReturnType<typeof spawnSync> {
  return spawnSync(process.execPath, ["--experimental-strip-types", executable, ...args], {
    cwd: repositoryRoot,
    encoding: "utf8",
    timeout: 10_000,
    windowsHide: true,
    shell: false,
  });
}

function git(root: string, ...args: string[]): string {
  return execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
}

function reportFor(task: Task, digest: string, changeId: string, baseCommit: string, evaluatedRef: string): VerificationReport {
  const runId = "run-" + task.id;
  const definitions = task.checks.map(checkId => {
    const definition = getCheck(checkId);
    assert.equal(definition?.state, "executable");
    return { checkId, steps: definition.steps };
  });
  const redactedLogs = definitions.flatMap(({ checkId, steps }) => steps.map((_, index) => {
    const content = "passed " + checkId + " step " + String(index + 1);
    return { ref: "sha256:" + createHash("sha256").update(content).digest("hex"), redacted: true as const, content };
  }));
  const checks = definitions.flatMap(({ checkId, steps }) => steps.map((step, index) => {
    const log = redactedLogs.find(item => item.content === "passed " + checkId + " step " + String(index + 1));
    assert.ok(log);
    return {
      runId,
      baseCommit,
      evaluatedRef,
      checkId,
      step: index + 1,
      commandDigest: "sha256:" + createHash("sha256")
        .update(JSON.stringify([checkId, index + 1, step.argv, step.timeoutMs])).digest("hex"),
      status: "passed" as const,
      startedAt: "2026-12-20T00:00:00.000Z",
      finishedAt: "2026-12-20T00:00:01.000Z",
      observedAt: "2026-12-20T00:00:02.000Z",
      exitCode: 0,
      redactedLogRef: log.ref,
    };
  }));
  return {
    schemaVersion: 1,
    runId,
    changeId,
    taskId: task.id,
    approvalDigest: digest,
    baseCommit,
    reviewedRef: evaluatedRef,
    evaluatedRef,
    startedAt: "2026-12-20T00:00:00.000Z",
    completedAt: "2026-12-20T00:00:02.000Z",
    automatedStatus: "passed",
    readyForHumanReview: true,
    humanAcceptance: { status: "pending", evaluatedRef },
    checks,
    redactedLogs,
    changedPaths: ["packages/core/src/archive.ts"],
    writePaths: [...task.writePaths],
    outOfScopePaths: [],
    evaluatedTreeClean: true,
    scopeDiffVerified: true,
    verificationDeadlineMet: true,
    acceptanceCriteria: task.acceptance.map(item => ({ criterionId: item.criterionId, evidenceType: item.evidenceType })),
    acceptanceEvidence: task.acceptance.map(item => ({
      criterionId: item.criterionId,
      evidenceType: item.evidenceType,
      evidenceRefs: ["check:unit:1"],
    })),
    testFirstEvidence: {
      kind: "test-first",
      testCommit: baseCommit,
      testPath: "tests/archive/archive.test.ts",
      implementationCommit: evaluatedRef,
      implementationPath: "packages/core/src/archive.ts",
    },
    testFirstEvidenceValidated: true,
    blockers: [],
  };
}

test("grim-archive is a registered executable and documents preview and apply modes", () => {
  const packageManifest = JSON.parse(readFileSync(join(repositoryRoot, "package.json"), "utf8")) as {
    bin?: Record<string, string>;
  };
  const packageLock = JSON.parse(readFileSync(join(repositoryRoot, "package-lock.json"), "utf8")) as {
    packages?: { ""?: { bin?: Record<string, string> } };
  };
  assert.equal(packageManifest.bin?.["grim-archive"], "./packages/cli/bin/grim-archive.ts");
  assert.deepEqual(
    Object.fromEntries(Object.entries(packageManifest.bin ?? {}).map(([name, path]) => [name, path.replace(/^\.\//, "")])),
    packageLock.packages?.[""]?.bin,
  );
  const unit = getCheck("unit");
  assert.equal(unit?.state, "executable");
  assert.equal(unit?.state === "executable" && unit.steps.some(step =>
    step.argv.includes("tests/archive/archive.test.ts") && step.argv.includes("tests/archive/archive-cli.test.ts")), true);
  assert.equal(existsSync(executable), true);
  const output = execFileSync(process.execPath, ["--experimental-strip-types", executable, "--help", "--json"], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });
  const result = JSON.parse(output) as { ok: boolean; data: { message: string } };
  assert.equal(result.ok, true);
  assert.match(result.data.message, /grim-archive --change .*--request/);
  assert.match(result.data.message, /--request .*--dry-run\|--apply/);
  assert.match(result.data.message, /--confirm-local-acceptance/);
});

test("archive errors map to the documented CLI exit-code classes", () => {
  assert.equal(archiveCommandExitCodeFor("ARCHIVE_REQUEST_INVALID"), 2);
  assert.equal(archiveCommandExitCodeFor("ARCHIVE_BASE_CONFLICT"), 3);
  assert.equal(archiveCommandExitCodeFor("GIT_STATE_UNAVAILABLE"), 4);
  assert.equal(archiveCommandExitCodeFor("ARCHIVE_EVIDENCE_MISSING"), 5);
  assert.equal(archiveCommandExitCodeFor("ARCHIVE_APPLY_FAILED"), 1);
});

test("grim-archive requires a request and an explicit local acceptance signal", () => {
  const noRequest = invoke(["--json"]);
  assert.equal(noRequest.status, 2);
  assert.match(noRequest.stdout, /--change is required/);

  const noConfirmation = invoke(["--json", "--change", "chg-22222222-2222-4222-8222-222222222222", "--request", "fixtures/archive/valid/request.json"]);
  assert.equal(noConfirmation.status, 2);
  assert.match(noConfirmation.stdout, /--confirm-local-acceptance is required/);
});

test("grim-archive reads a data-only request without adding it to the evaluated worktree", () => {
  const directory = mkdtempSync(join(tmpdir(), "grimoire-archive-cli-"));
  const requestPath = join(directory, "request.json");
  try {
    writeFileSync(requestPath, JSON.stringify({ schemaVersion: 2 }), "utf8");
    const result = invoke([
      "--json",
      "--repo", repositoryRoot,
      "--change", "chg-22222222-2222-4222-8222-222222222222",
      "--request", requestPath,
      "--confirm-local-acceptance",
    ]);
    assert.equal(result.status, 2);
    assert.match(result.stdout, /ARCHIVE_REQUEST_INVALID/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("grim-archive validates a complete accepted request against a clean Git ref", () => {
  const directory = mkdtempSync(join(tmpdir(), "grimoire-archive-cli-valid-"));
  const root = join(directory, "repo");
  const fixture = "fixtures/archive/valid";
  const requestFile = join(directory, "request.json");
  try {
    mkdirSync(root);
    cpSync(join(repositoryRoot, fixture), join(root, fixture), { recursive: true });
    mkdirSync(join(root, ".grimoire/specs/core"), { recursive: true });
    cpSync(join(root, fixture, "specs/core.md"), join(root, ".grimoire/specs/core/spec.md"));
    execFileSync("git", ["-c", "init.defaultBranch=main", "init", "-q", root]);
    git(root, "config", "user.name", "Grimoire test");
    git(root, "config", "user.email", "grimoire@example.invalid");
    git(root, "add", fixture, ".grimoire/specs/core/spec.md");
    git(root, "commit", "-m", "archive fixture baseline");
    const baseCommit = git(root, "rev-parse", "HEAD");

    const changePath = join(root, fixture, "change.json");
    const change = JSON.parse(readFileSync(changePath, "utf8")) as Record<string, unknown>;
    change.baseCommit = baseCommit;
    writeFileSync(changePath, JSON.stringify(change, null, 2) + "\n", "utf8");
    git(root, "add", fixture + "/change.json");
    git(root, "commit", "-m", "accepted archive fixture");
    const evaluatedRef = git(root, "rev-parse", "HEAD");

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
      registeredCheckIds: new Set(CHECKS.keys()),
    };
    const loaded = loadChange(root, paths);
    const reviewer = userInfo().username;
    const acceptanceRecord = createScopeApproval({
      root,
      paths,
      trustedCheckDefinitions: CHECKS,
      gate: "acceptance",
      currentCommit: evaluatedRef,
      reviewer,
      decision: "approved",
      reviewRef: "review:archive-cli-test",
      timestamp: "2026-12-20T00:00:03.000Z",
    });
    const request = {
      schemaVersion: 1,
      paths: {
        change: paths.change,
        proposal: paths.proposal,
        baseline: paths.baseline,
        taskGraph: paths.taskGraph,
        design: paths.design,
        plan: paths.plan,
        deltas: paths.deltas,
        approvalInputs: paths.approvalInputs,
      },
      acceptanceRecord,
      verificationReports: loaded.tasks.map(task =>
        reportFor(task, loaded.digest, loaded.change.changeId as string, baseCommit, evaluatedRef)),
    };
    writeFileSync(requestFile, JSON.stringify(request, null, 2) + "\n", "utf8");

    const result = invoke([
      "--json",
      "--repo", root,
      "--change", loaded.change.changeId as string,
      "--request", requestFile,
      "--confirm-local-acceptance",
      "--dry-run",
    ]);
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const response = JSON.parse(result.stdout) as {
      ok: boolean;
      data: { state: string; integrationFiles: string[] };
    };
    assert.equal(response.ok, true);
    assert.equal(response.data.state, "planned");
    assert.ok(response.data.integrationFiles.includes(".grimoire/specs/core/spec.md"));
    assert.equal(git(root, "status", "--porcelain"), "");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
