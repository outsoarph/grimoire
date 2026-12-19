import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { type TestContext } from "node:test";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const COMMANDS = {
  "grim-init": join(ROOT, "packages/cli/bin/grim-init.ts"),
  "grim-status": join(ROOT, "packages/cli/bin/grim-status.ts"),
  "grim-doctor": join(ROOT, "packages/cli/bin/grim-doctor.ts"),
} as const;

function fixture(t: TestContext): string {
  const path = mkdtempSync(join(tmpdir(), "grimoire-t002-"));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
}

function run(command: keyof typeof COMMANDS, args: string[], cwd: string) {
  return spawnSync(process.execPath, [COMMANDS[command], ...args], {
    cwd,
    shell: false,
    timeout: 5_000,
    encoding: "utf8",
    env: {
      PATH: process.env.PATH ?? "",
      LANG: "C",
      LC_ALL: "C",
    },
  });
}

function json(result: ReturnType<typeof run>) {
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.stderr, "");
  return JSON.parse(result.stdout) as {
    schemaVersion: number;
    command: string;
    ok: boolean;
    code: string;
    message: string;
    data: Record<string, unknown>;
    diagnostics: Array<{ code: string; severity: string; message: string }>;
    warnings: Array<{ code: string; severity: string; message: string }>;
    exitCode: number;
  };
}

test("grim-init creates a validated safe greenfield scaffold", t => {
  const root = fixture(t);
  const result = run("grim-init", ["--repo", root, "--mode", "greenfield", "--json"], root);
  const output = json(result);
  assert.equal(result.status, 0);
  assert.equal(output.command, "grim-init");
  assert.equal(output.data.state, "initialized");

  const config = JSON.parse(readFileSync(join(root, ".grimoire/config.json"), "utf8"));
  assert.deepEqual(config, {
    schemaVersion: 1,
    projectSlug: root.split(/[\\/]/).pop()?.replace(/[^a-z0-9]+/gi, "-").toLowerCase(),
    mode: "greenfield",
    runtime: "unconfigured",
    workProvider: "local",
    policyPreset: "local-review",
    checks: [],
  });

  const labels = JSON.parse(readFileSync(join(root, ".github/labels.json"), "utf8"));
  assert.equal(labels.schemaVersion, 1);
  assert.deepEqual(labels.labels.map((label: { id: string; name: string }) => [label.id, label.name]), [
    ["grimoire", "📜 grimoire"],
    ["zero-blockers", "✨ zero-blockers"],
    ["overnight-ready", "🌙 overnight-ready"],
    ["blocked", "🕸️ blocked"],
    ["needs-decision", "🧭 needs-decision"],
    ["security", "🛡️ security"],
    ["agent-failed", "⚠️ agent-failed"],
  ]);
});

test("grim-init requires an explicit mode and rejects unknown flags", t => {
  const root = fixture(t);
  const missingMode = json(run("grim-init", ["--repo", root, "--json"], root));
  assert.equal(missingMode.exitCode, 2);
  assert.equal(missingMode.diagnostics[0]?.code, "CLI_USAGE");
  const unknown = json(run("grim-status", ["--surprise", "--json"], root));
  assert.equal(unknown.exitCode, 2);
});

test("grim-init dry-run lists changes and leaves the consumer untouched", t => {
  const root = fixture(t);
  const before = readdirSync(root).sort().join("\n");
  const result = run("grim-init", ["--repo", root, "--mode", "brownfield", "--dry-run", "--json"], root);
  const output = json(result);
  assert.equal(result.status, 0);
  assert.equal(output.data.state, "planned");
  assert.equal(output.data.dryRun, true);
  assert.equal((output.data.createdPaths as string[]).includes(".grimoire/config.json"), true);
  assert.equal((output.data.createdPaths as string[]).includes(".github/labels.json"), true);
  assert.equal(readdirSync(root).sort().join("\n"), before);
});

test("repeat init validates and preserves label overrides and custom entries", t => {
  const root = fixture(t);
  assert.equal(run("grim-init", ["--repo", root, "--mode", "greenfield"], root).status, 0);
  const labelsPath = join(root, ".github/labels.json");
  const catalog = JSON.parse(readFileSync(labelsPath, "utf8"));
  catalog.labels[0].name = "📜 managed by Grimoire";
  catalog.labels[0].color = "123ABC";
  catalog.labels[0].description = "Custom repository description.";
  catalog.labels.push({
    id: "team-release",
    name: "🚀 team-release",
    color: "abcdef",
    description: "A team-defined release label.",
  });
  const customized = JSON.stringify(catalog, null, 2) + "\n";
  writeFileSync(labelsPath, customized, "utf8");

  const result = run("grim-init", ["--repo", root, "--mode", "greenfield", "--json"], root);
  const output = json(result);
  assert.equal(result.status, 0);
  assert.equal(output.data.state, "already-initialized");
  assert.equal(readFileSync(labelsPath, "utf8"), customized);
});

test("repeat init adds a missing label catalog without replacing other .github files", t => {
  const root = fixture(t);
  assert.equal(run("grim-init", ["--repo", root, "--mode", "brownfield"], root).status, 0);
  const github = join(root, ".github");
  const labelsPath = join(github, "labels.json");
  rmSync(labelsPath);
  const notesPath = join(github, "OWNER-NOTES.md");
  writeFileSync(notesPath, "preserve repository notes\n", "utf8");

  const output = json(run("grim-init", ["--repo", root, "--mode", "brownfield", "--json"], root));
  assert.equal(output.exitCode, 0);
  assert.equal(output.data.state, "initialized");
  assert.equal(readFileSync(labelsPath, "utf8").includes("zero-blockers"), true);
  assert.equal(readFileSync(notesPath, "utf8"), "preserve repository notes\n");
});

test("grim-init rejects invalid label catalogs without changing the project", t => {
  const root = fixture(t);
  const github = join(root, ".github");
  mkdirSync(github);
  const labelsPath = join(github, "labels.json");
  const labels = [
    { id: "grimoire", name: "duplicate", color: "7057ff", description: "Managed work." },
    { id: "zero-blockers", name: "duplicate", color: "2da44e", description: "No dependency blockers." },
    { id: "overnight-ready", name: "🌙 overnight-ready", color: "0969da", description: "Overnight candidate." },
    { id: "blocked", name: "🕸️ blocked", color: "d1242f", description: "A blocker prevents progress." },
    { id: "needs-decision", name: "🧭 needs-decision", color: "bf8700", description: "A decision is needed." },
    { id: "security", name: "🛡️ security", color: "8250df", description: "Security-sensitive work." },
    { id: "agent-failed", name: "⚠️ agent-failed", color: "6e7781", description: "The agent hit a hard stop." },
  ];
  writeFileSync(labelsPath, JSON.stringify({
    schemaVersion: 1,
    labels,
  }), "utf8");

  const result = run("grim-init", ["--repo", root, "--mode", "greenfield", "--json"], root);
  const output = json(result);
  assert.equal(result.status, 2);
  assert.equal(output.code, "LABEL_CATALOG_INVALID");
  assert.equal(output.diagnostics.some(item => item.message.includes("duplicates another label name")), true);

  labels[1]!.name = "✨ zero-blockers";
  labels[6]!.color = "invalid";
  writeFileSync(labelsPath, JSON.stringify({ schemaVersion: 1, labels }), "utf8");
  const invalidColor = json(run("grim-init", ["--repo", root, "--mode", "greenfield", "--json"], root));
  assert.equal(invalidColor.exitCode, 2);
  assert.equal(invalidColor.diagnostics.some(item => item.message.includes("does not match the required pattern")), true);
  assert.equal(readdirSync(root).sort().join("\n"), ".github");
});

test("repeat init preserves config bytes and unrelated project content", t => {
  const root = fixture(t);
  const first = run("grim-init", ["--repo", root, "--mode", "greenfield", "--json"], root);
  assert.equal(first.status, 0);
  const configPath = join(root, ".grimoire/config.json");
  const original = readFileSync(configPath, "utf8");
  const preservedPath = join(root, ".grimoire/specs/OWNER-NOTES.md");
  writeFileSync(preservedPath, "keep this user content\n", "utf8");

  const second = run("grim-init", ["--repo", root, "--mode", "greenfield", "--json"], root);
  const output = json(second);
  assert.equal(second.status, 0);
  assert.equal(output.data.state, "already-initialized");
  assert.equal(readFileSync(configPath, "utf8"), original);
  assert.equal(readFileSync(preservedPath, "utf8"), "keep this user content\n");
});

test("grim-init refuses a nonempty partial scaffold without overwriting it", t => {
  const root = fixture(t);
  const metadata = join(root, ".grimoire");
  mkdirSync(metadata);
  const userFile = join(metadata, "custom.json");
  writeFileSync(userFile, "{\"owner\":\"keep\"}\n", "utf8");

  const result = run("grim-init", ["--repo", root, "--mode", "greenfield", "--json"], root);
  const output = json(result);
  assert.equal(result.status, 3);
  assert.equal(output.diagnostics[0]?.code, "INIT_CONFLICT");
  assert.equal(readFileSync(userFile, "utf8"), "{\"owner\":\"keep\"}\n");
});

test("grim-init refuses to change the mode of an initialized project", t => {
  const root = fixture(t);
  assert.equal(run("grim-init", ["--repo", root, "--mode", "greenfield", "--json"], root).status, 0);
  const before = readFileSync(join(root, ".grimoire/config.json"), "utf8");
  const output = json(run("grim-init", ["--repo", root, "--mode", "brownfield", "--json"], root));
  assert.equal(output.exitCode, 3);
  assert.equal(output.diagnostics[0]?.code, "INIT_MODE_CONFLICT");
  assert.equal(readFileSync(join(root, ".grimoire/config.json"), "utf8"), before);
});

test("grim-status discovers the initialized root from a nested directory", t => {
  const root = fixture(t);
  assert.equal(run("grim-init", ["--repo", root, "--mode", "brownfield"], root).status, 0);
  const nested = join(root, "src", "web");
  mkdirSync(nested, { recursive: true });
  const output = json(run("grim-status", ["--json"], nested));
  assert.equal(output.exitCode, 0);
  assert.equal(output.data.root, realpathSync(root));
  assert.equal(output.data.state, "initialized");
  assert.equal((output.data.readiness as { state: string }).state, "draft");
});

test("grim-status reports an invalid config schema with stable errors", t => {
  const root = fixture(t);
  assert.equal(run("grim-init", ["--repo", root, "--mode", "greenfield"], root).status, 0);
  const configPath = join(root, ".grimoire/config.json");
  const config = JSON.parse(readFileSync(configPath, "utf8"));
  config.schemaVersion = 2;
  writeFileSync(configPath, JSON.stringify(config), "utf8");
  const output = json(run("grim-status", ["--repo", root, "--json"], root));
  assert.equal(output.exitCode, 2);
  assert.equal(output.diagnostics[0]?.code, "CONFIG_SCHEMA_INVALID");
  assert.match(output.diagnostics[0]?.message ?? "", /schemaVersion/);
});

test("grim-status rejects invalid project roots and config symlinks", t => {
  const root = fixture(t);
  const file = join(root, "not-a-directory");
  writeFileSync(file, "file", "utf8");
  const invalidRoot = json(run("grim-status", ["--repo", file, "--json"], root));
  assert.equal(invalidRoot.exitCode, 2);
  assert.equal(invalidRoot.diagnostics[0]?.code, "PROJECT_ROOT_INVALID");

  const elsewhere = fixture(t);
  assert.equal(run("grim-init", ["--repo", elsewhere, "--mode", "greenfield"], elsewhere).status, 0);
  rmSync(join(root, ".grimoire"), { recursive: true, force: true });
  symlinkSync(join(elsewhere, ".grimoire"), join(root, ".grimoire"), "dir");
  const linked = json(run("grim-status", ["--repo", root, "--json"], root));
  assert.equal(linked.exitCode, 2);
  assert.equal(linked.diagnostics[0]?.code, "PROJECT_METADATA_INVALID");
});

test("grim-status reports an uninitialized project without pretending readiness", t => {
  const root = fixture(t);
  const output = json(run("grim-status", ["--repo", root, "--json"], root));
  assert.equal(output.exitCode, 0);
  assert.equal(output.data.state, "not-initialized");
  assert.equal(output.diagnostics[0]?.code, "PROJECT_NOT_INITIALIZED");
});

test("grim-doctor reports local dependencies without contacting providers", t => {
  const root = fixture(t);
  assert.equal(run("grim-init", ["--repo", root, "--mode", "greenfield"], root).status, 0);
  const output = json(run("grim-doctor", ["--repo", root, "--json"], root));
  assert.equal(output.exitCode, 0);
  const findings = output.data.findings as Array<{ code: string; severity: string }>;
  assert.equal(findings.some(item => item.code === "RUNTIME_UNCONFIGURED" && item.severity === "warning"), true);
  assert.equal(findings.some(item => item.code === "WORK_PROVIDER_LOCAL"), true);
  assert.equal(findings.some(item => item.code.startsWith("GIT_EXECUTABLE_")), true);
});

test("grim-init rejects a symlinked .grimoire directory", t => {
  if (process.platform === "win32") return;
  const root = fixture(t);
  const elsewhere = fixture(t);
  mkdirSync(join(elsewhere, ".grimoire"));
  symlinkSync(join(elsewhere, ".grimoire"), join(root, ".grimoire"), "dir");
  const output = json(run("grim-init", ["--repo", root, "--mode", "greenfield", "--json"], root));
  assert.equal(output.exitCode, 2);
  assert.equal(output.diagnostics[0]?.code, "PROJECT_METADATA_INVALID");
});
