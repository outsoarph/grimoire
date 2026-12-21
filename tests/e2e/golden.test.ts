import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { tmpdir, userInfo } from "node:os";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createScopeApproval } from "../../packages/core/src/approval.ts";
import { loadChange, type ChangeBundlePaths, type Task } from "../../packages/core/src/artifacts.ts";
import type { VerificationReport } from "../../packages/core/src/verification.ts";
import { CHECKS, getCheck } from "../../scripts/bootstrap/check-registry.ts";

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const archiveFixture = "fixtures/archive/valid";
const archiveChangeId = "chg-22222222-2222-4222-8222-222222222222";
const executableFor = (command: "grim-init" | "grim-archive"): string =>
  join(repositoryRoot, "packages/cli/bin/" + command + ".ts");

type CliResult = Readonly<{
  status: number | null;
  stdout: string;
  stderr: string;
}>;

type CliEnvelope = Readonly<{
  ok: boolean;
  exitCode: number;
  data: Record<string, unknown>;
  diagnostics: Array<{ code: string; message: string }>;
}>;

function invoke(command: "grim-init" | "grim-archive", args: readonly string[]): CliResult {
  const result = spawnSync(process.execPath, ["--experimental-strip-types", executableFor(command), ...args], {
    cwd: repositoryRoot,
    encoding: "utf8",
    timeout: 20_000,
    windowsHide: true,
    shell: false,
    env: { PATH: process.env.PATH ?? "", LANG: "C", LC_ALL: "C" },
  });
  return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

function envelope(result: CliResult): CliEnvelope {
  assert.notEqual(result.status, null, result.stderr + result.stdout);
  return JSON.parse(result.stdout) as CliEnvelope;
}

function git(root: string, ...args: string[]): string {
  return execFileSync("git", ["-C", root, ...args], {
    encoding: "utf8",
    timeout: 10_000,
    windowsHide: true,
  }).trim();
}

function runInit(root: string, mode: "greenfield" | "brownfield", dryRun = false): CliResult {
  return invoke("grim-init", [
    "--json",
    "--repo", root,
    "--mode", mode,
    ...(dryRun ? ["--dry-run"] : []),
  ]);
}

function reportFor(task: Task, digest: string, baseCommit: string, evaluatedRef: string): VerificationReport {
  const runId = "golden-" + task.id;
  const startedAt = Date.now() - 5_000;
  const finishedAt = startedAt + 1_000;
  const observedAt = finishedAt + 1_000;
  const completedAt = observedAt + 1_000;
  const checks = task.checks.flatMap(checkId => {
    const definition = getCheck(checkId);
    if (!definition || definition.state !== "executable") throw new Error("Missing executable golden check: " + checkId);
    return definition.steps.map((step, index) => {
      const content = "synthetic passing " + checkId + " step " + String(index + 1);
      return {
        runId,
        baseCommit,
        evaluatedRef,
        checkId,
        step: index + 1,
        commandDigest: "sha256:" + createHash("sha256")
          .update(JSON.stringify([checkId, index + 1, step.argv, step.timeoutMs]))
          .digest("hex"),
        status: "passed" as const,
        startedAt: new Date(startedAt).toISOString(),
        finishedAt: new Date(finishedAt).toISOString(),
        observedAt: new Date(observedAt).toISOString(),
        exitCode: 0,
        redactedLogRef: "sha256:" + createHash("sha256").update(content).digest("hex"),
      };
    });
  });
  const redactedLogs = checks.map(check => {
    const content = "synthetic passing " + check.checkId + " step " + String(check.step);
    return { ref: check.redactedLogRef!, redacted: true as const, content };
  });
  return {
    schemaVersion: 1,
    runId,
    changeId: archiveChangeId,
    taskId: task.id,
    approvalDigest: digest,
    baseCommit,
    reviewedRef: evaluatedRef,
    evaluatedRef,
    startedAt: new Date(startedAt).toISOString(),
    completedAt: new Date(completedAt).toISOString(),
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
      evidenceRefs: ["check:" + task.checks[0] + ":1"],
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

function createAcceptedScenario(directory: string, mode: "greenfield" | "brownfield"): {
  root: string;
  requestPath: string;
  request: Record<string, any>;
} {
  const root = join(directory, "repo-" + mode);
  mkdirSync(root, { recursive: true });
  if (mode === "brownfield") {
    const brownfieldFixture = join(repositoryRoot, "fixtures/e2e/brownfield");
    cpSync(join(brownfieldFixture, "README.md"), join(root, "README.md"));
    mkdirSync(join(root, "src"), { recursive: true });
    cpSync(join(brownfieldFixture, "src/legacy.ts"), join(root, "src/legacy.ts"));
  }

  const preview = envelope(runInit(root, mode, true));
  assert.equal(preview.ok, true);
  assert.equal(preview.data.state, "planned");
  assert.equal(existsSync(join(root, ".grimoire")), false);

  const initialized = envelope(runInit(root, mode));
  assert.equal(initialized.ok, true);
  assert.equal(initialized.data.state, "initialized");
  const repeated = envelope(runInit(root, mode));
  assert.equal(repeated.ok, true);
  assert.equal(repeated.data.state, "already-initialized");
  const projectConfig = JSON.parse(readFileSync(join(root, ".grimoire/config.json"), "utf8")) as { mode: string };
  assert.equal(projectConfig.mode, mode);
  if (mode === "brownfield") {
    assert.equal(readFileSync(join(root, "README.md"), "utf8"), readFileSync(join(repositoryRoot, "fixtures/e2e/brownfield/README.md"), "utf8"));
    assert.equal(readFileSync(join(root, "src/legacy.ts"), "utf8"), readFileSync(join(repositoryRoot, "fixtures/e2e/brownfield/src/legacy.ts"), "utf8"));
  }

  mkdirSync(join(root, ".grimoire/specs/core"), { recursive: true });
  cpSync(join(repositoryRoot, archiveFixture, "specs/core.md"), join(root, ".grimoire/specs/core/spec.md"));
  git(root, "-c", "init.defaultBranch=main", "init", "-q");
  git(root, "config", "user.name", "Grimoire Golden Test");
  git(root, "config", "user.email", "grimoire-golden@example.invalid");
  git(root, "add", "-A");
  git(root, "commit", "-m", "synthetic " + mode + " project baseline");
  const baseCommit = git(root, "rev-parse", "HEAD");

  const fixtureRoot = join(root, archiveFixture);
  mkdirSync(dirname(fixtureRoot), { recursive: true });
  cpSync(join(repositoryRoot, archiveFixture), fixtureRoot, { recursive: true });
  const changePath = join(fixtureRoot, "change.json");
  const change = JSON.parse(readFileSync(changePath, "utf8")) as Record<string, unknown>;
  change.baseCommit = baseCommit;
  change.mode = mode;
  writeFileSync(changePath, JSON.stringify(change, null, 2) + "\n");
  const configPath = join(fixtureRoot, "config.json");
  const config = JSON.parse(readFileSync(configPath, "utf8")) as Record<string, unknown>;
  config.mode = mode;
  writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
  git(root, "add", archiveFixture);
  git(root, "commit", "-m", "add synthetic accepted change draft");
  const evaluatedRef = git(root, "rev-parse", "HEAD");

  const paths: ChangeBundlePaths = {
    change: archiveFixture + "/change.json",
    proposal: archiveFixture + "/proposal.md",
    baseline: archiveFixture + "/baseline.md",
    taskGraph: archiveFixture + "/tasks.json",
    design: archiveFixture + "/design.md",
    plan: archiveFixture + "/plan.md",
    deltas: [archiveFixture + "/specs/core/delta.md"],
    approvalInputs: {
      constitution: archiveFixture + "/constitution.md",
      standards: [archiveFixture + "/standard.md"],
      policies: [archiveFixture + "/policy.md"],
      configs: [archiveFixture + "/config.json"],
    },
    registeredCheckIds: new Set(CHECKS.keys()),
  };
  const loaded = loadChange(root, paths);
  const reviewer = userInfo().username;
  if (!reviewer) throw new Error("The golden environment has no local reviewer identity.");
  const acceptanceRecord = createScopeApproval({
    root,
    paths,
    trustedCheckDefinitions: CHECKS,
    gate: "acceptance",
    currentCommit: evaluatedRef,
    reviewer,
    decision: "approved",
    reviewRef: "review:golden-" + mode,
    timestamp: new Date().toISOString(),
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
    verificationReports: loaded.tasks.map(task => reportFor(task, loaded.digest, baseCommit, evaluatedRef)),
  };
  const requestPath = join(directory, "request-" + mode + ".json");
  writeFileSync(requestPath, JSON.stringify(request, null, 2) + "\n");
  return { root, requestPath, request };
}

function invokeArchive(root: string, changeId: string, requestPath: string, flags: { confirm?: boolean; apply?: boolean } = {}): CliResult {
  return invoke("grim-archive", [
    "--json",
    "--repo", root,
    "--change", changeId,
    "--request", requestPath,
    ...(flags.confirm === false ? [] : ["--confirm-local-acceptance"]),
    ...(flags.apply ? ["--apply"] : ["--dry-run"]),
  ]);
}

test("public executable and skill identifiers use the grim-* prefix", () => {
  const packageManifest = JSON.parse(readFileSync(join(repositoryRoot, "package.json"), "utf8")) as {
    bin?: Record<string, string>;
  };
  const commands = Object.keys(packageManifest.bin ?? {});
  assert.ok(commands.length > 0);
  assert.ok(commands.every(name => /^grim-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)));

  const skillRoot = join(repositoryRoot, "skills");
  const skills = readdirSync(skillRoot, { withFileTypes: true }).filter(entry => entry.isDirectory());
  assert.ok(skills.length > 0);
  for (const skill of skills) {
    assert.match(skill.name, /^grim-[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.equal(existsSync(join(skillRoot, skill.name, "SKILL.md")), true);
  }
  const golden = getCheck("golden");
  assert.ok(golden?.state === "executable");
  assert.deepEqual(golden.steps, [{ argv: ["--test", "tests/e2e/golden.test.ts"], timeoutMs: 240_000 }]);
});

test("greenfield and brownfield golden workflows apply a reviewed archive", () => {
  const directory = mkdtempSync(join(tmpdir(), "grimoire-golden-positive-"));
  try {
    for (const mode of ["greenfield", "brownfield"] as const) {
      const scenario = createAcceptedScenario(directory, mode);
      const preview = envelope(invokeArchive(scenario.root, archiveChangeId, scenario.requestPath));
      assert.equal(preview.ok, true, JSON.stringify(preview.diagnostics));
      assert.equal(preview.data.state, "planned");
      assert.equal(git(scenario.root, "status", "--porcelain"), "");

      const applied = envelope(invokeArchive(scenario.root, archiveChangeId, scenario.requestPath, { apply: true }));
      assert.equal(applied.ok, true, JSON.stringify(applied.diagnostics));
      assert.equal(applied.data.state, "applied");
      const archiveRoot = join(scenario.root, ".grimoire/changes/archive/" + archiveChangeId);
      assert.equal(existsSync(join(archiveRoot, "proposal.md")), true);
      assert.equal(existsSync(join(archiveRoot, "acceptance.json")), true);
      assert.equal(existsSync(join(archiveRoot, "evidence/T001.json")), true);
      const livingSpec = readFileSync(join(scenario.root, ".grimoire/specs/core/spec.md"), "utf8");
      assert.match(livingSpec, /REQ-CORE-001/);
      assert.match(livingSpec, /REQ-CORE-020/);
      assert.equal(existsSync(join(scenario.root, ".grimoire/.grim-archive-transaction.json")), false);
      if (mode === "brownfield") {
        assert.equal(readFileSync(join(scenario.root, "README.md"), "utf8"), readFileSync(join(repositoryRoot, "fixtures/e2e/brownfield/README.md"), "utf8"));
        assert.equal(readFileSync(join(scenario.root, "src/legacy.ts"), "utf8"), readFileSync(join(repositoryRoot, "fixtures/e2e/brownfield/src/legacy.ts"), "utf8"));
      }
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("golden policy failures reject stale approval, out-of-scope evidence, failed checks, invalid data, and noninteractive prompts", () => {
  const directory = mkdtempSync(join(tmpdir(), "grimoire-golden-negative-"));
  try {
    const scenario = createAcceptedScenario(directory, "brownfield");
    const noMode = invoke("grim-init", ["--json", "--repo", join(directory, "empty-project"), "--non-interactive"]);
    assert.equal(noMode.status, 2);
    assert.match(noMode.stdout, /--mode is required/);

    const missingConfirmation = invokeArchive(scenario.root, archiveChangeId, scenario.requestPath, { confirm: false });
    assert.equal(missingConfirmation.status, 2);
    assert.match(missingConfirmation.stdout, /--confirm-local-acceptance is required/);

    const cases: Array<{ name: string; code: string; mutate: (value: Record<string, any>) => void }> = [
      {
        name: "stale-approval",
        code: "STALE_APPROVAL",
        mutate: value => { value.acceptanceRecord.digest = "sha256:" + "0".repeat(64); },
      },
      {
        name: "out-of-scope",
        code: "ARCHIVE_SCOPE_INVALID",
        mutate: value => { value.verificationReports[0].changedPaths = ["README.md"]; },
      },
      {
        name: "required-check-failed",
        code: "ARCHIVE_CHECKS_INCOMPLETE",
        mutate: value => { value.verificationReports[0].checks[0].status = "failed"; },
      },
      {
        name: "invalid-request",
        code: "ARCHIVE_REQUEST_INVALID",
        mutate: value => { value.schemaVersion = 2; },
      },
    ];
    for (const scenarioCase of cases) {
      const changed = structuredClone(scenario.request);
      scenarioCase.mutate(changed);
      const requestPath = join(directory, scenarioCase.name + ".json");
      writeFileSync(requestPath, JSON.stringify(changed, null, 2) + "\n");
      const result = envelope(invokeArchive(scenario.root, archiveChangeId, requestPath));
      assert.equal(result.ok, false, scenarioCase.name);
      assert.equal(result.diagnostics[0]?.code, scenarioCase.code, JSON.stringify(result.diagnostics));
      assert.equal(existsSync(join(scenario.root, ".grimoire/changes/archive/" + archiveChangeId)), false);
      assert.equal(git(scenario.root, "status", "--porcelain"), "");
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
