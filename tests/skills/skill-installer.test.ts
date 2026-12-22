import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { type TestContext } from "node:test";
import { installSkills, type SkillInstallWritePort } from "../../packages/core/src/skill-installer.ts";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const BUNDLED_SKILLS = join(ROOT, "skills");

function directory(t: TestContext, prefix: string): string {
  const path = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
}

function putSkill(root: string, name: string, body: string): string {
  const path = join(root, name, "SKILL.md");
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body, "utf8");
  return path;
}

test("install records hashes and preserves unrelated skills", t => {
  const root = directory(t, "grimoire-skill-install-");
  const unrelated = putSkill(join(root, ".agents", "skills"), "team-notes", "team owned\n");

  const result = installSkills(root, BUNDLED_SKILLS, "0.1.0-draft");
  assert.equal(result.ok, true);
  assert.equal(result.data.state, "installed");
  assert.equal(readFileSync(unrelated, "utf8"), "team owned\n");

  const manifestPath = join(root, ".agents", "skills", ".grimoire-manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
    schemaVersion: number;
    managedBy: string;
    packageVersion: string;
    skills: Array<{ name: string; sha256: string }>;
  };
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.managedBy, "grimoire");
  assert.equal(manifest.packageVersion, "0.1.0-draft");
  assert.deepEqual(manifest.skills.map(skill => skill.name), [
    "grim-clarify", "grim-design", "grim-explore", "grim-implement", "grim-plan",
    "grim-propose", "grim-review", "grim-specify", "grim-tasks", "grim-verify",
  ]);
  assert.equal(manifest.skills.every(skill => /^[a-f0-9]{64}$/.test(skill.sha256)), true);
  assert.equal(installSkills(root, BUNDLED_SKILLS, "0.1.0-draft").data.state, "already-installed");
});

test("an unowned colliding skill is refused without changing it", t => {
  const root = directory(t, "grimoire-skill-collision-");
  const collision = putSkill(join(root, ".agents", "skills"), "grim-propose", "user content\n");

  const result = installSkills(root, BUNDLED_SKILLS, "0.1.0-draft");
  assert.equal(result.ok, false);
  assert.equal(result.diagnostics[0]?.code, "SKILL_COLLISION");
  assert.equal(readFileSync(collision, "utf8"), "user content\n");
  assert.equal(readdirSync(join(root, ".agents", "skills")).includes(".grimoire-manifest.json"), false);
});

test("a locally edited managed skill blocks upgrade and is preserved", t => {
  const root = directory(t, "grimoire-skill-edit-");
  assert.equal(installSkills(root, BUNDLED_SKILLS, "0.1.0-draft").ok, true);
  const editedPath = join(root, ".agents", "skills", "grim-propose", "SKILL.md");
  writeFileSync(editedPath, "local customization\n", "utf8");

  const result = installSkills(root, BUNDLED_SKILLS, "0.2.0-draft");
  assert.equal(result.ok, false);
  assert.equal(result.diagnostics[0]?.code, "SKILL_LOCAL_EDIT");
  assert.equal(readFileSync(editedPath, "utf8"), "local customization\n");
});

test("an unchanged owned skill upgrades and refreshes its version and hash", t => {
  const root = directory(t, "grimoire-skill-upgrade-");
  const source = directory(t, "grimoire-skill-source-");
  const sourceFile = putSkill(source, "grim-example", "version one\n");
  assert.equal(installSkills(root, source, "1.0.0").ok, true);
  writeFileSync(sourceFile, "version two\n", "utf8");

  const result = installSkills(root, source, "1.1.0");
  assert.equal(result.ok, true);
  assert.equal((result.data.actions as Array<{ action: string }>).some(item => item.action === "upgrade"), true);
  assert.equal(readFileSync(join(root, ".agents", "skills", "grim-example", "SKILL.md"), "utf8"), "version two\n");
  const manifest = JSON.parse(readFileSync(join(root, ".agents", "skills", ".grimoire-manifest.json"), "utf8"));
  assert.equal(manifest.packageVersion, "1.1.0");
  assert.equal(manifest.skills[0].sha256, createHash("sha256").update("version two\n").digest("hex"));
});

test("dry-run plans install files without creating the target", t => {
  const root = directory(t, "grimoire-skill-dry-run-");
  const result = installSkills(root, BUNDLED_SKILLS, "0.1.0-draft", undefined, true);

  assert.equal(result.ok, true);
  assert.equal(result.data.state, "planned");
  assert.equal(result.data.dryRun, true);
  assert.deepEqual(readdirSync(root), []);
});

test("symlinked destination parents are rejected", { skip: process.platform === "win32" }, t => {
  const root = directory(t, "grimoire-skill-symlink-");
  const external = directory(t, "grimoire-skill-external-");
  symlinkSync(external, join(root, ".agents"), "dir");

  const result = installSkills(root, BUNDLED_SKILLS, "0.1.0-draft");
  assert.equal(result.ok, false);
  assert.equal(result.diagnostics[0]?.code, "SKILL_PATH_UNSAFE");
  assert.deepEqual(readdirSync(external), []);
});

test("a failure after the first write rolls back installed files and directories", t => {
  const root = directory(t, "grimoire-skill-rollback-");
  const source = directory(t, "grimoire-skill-rollback-source-");
  putSkill(source, "grim-example", "example\n");
  let writes = 0;
  const writePort: SkillInstallWritePort = {
    atomicWrite(path, bytes, exclusive) {
      writes += 1;
      if (writes === 2) throw new Error("synthetic manifest write failure");
      const temporary = path + ".temporary";
      writeFileSync(temporary, bytes, { flag: "wx" });
      if (exclusive) linkSync(temporary, path);
      else writeFileSync(path, bytes);
      rmSync(temporary);
    },
  };

  const result = installSkills(root, source, "1.0.0", undefined, false, writePort);
  assert.equal(result.ok, false);
  assert.equal(result.diagnostics[0]?.code, "SKILL_INSTALL_FAILED");
  assert.equal(writes, 2);
  assert.deepEqual(readdirSync(root), []);
});

test("greenfield and brownfield draft fixtures state their evidence gaps", () => {
  for (const mode of ["greenfield", "brownfield"]) {
    const sample = join(ROOT, "fixtures", "skills", mode);
    const graph = JSON.parse(readFileSync(join(sample, "tasks.json"), "utf8")) as {
      schemaVersion: number;
      tasks: Array<{ id: string; checks: string[]; acceptance: unknown[] }>;
    };
    assert.equal(graph.schemaVersion, 1);
    assert.equal(graph.tasks.length > 0, true);
    assert.equal(graph.tasks.every(task => task.id.startsWith("T") && task.checks.length > 0 && task.acceptance.length > 0), true);
    assert.equal(readFileSync(join(sample, "evidence-gaps.md"), "utf8").includes("not"), true);
  }
});

test("the install command and skill templates are included in package metadata and registry", () => {
  const packageJson = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
    bin: Record<string, string>;
    files: string[];
  };
  const lock = JSON.parse(readFileSync(join(ROOT, "package-lock.json"), "utf8")) as {
    packages: { "": { bin: Record<string, string> } };
  };
  const registry = readFileSync(join(ROOT, "docs", "04-command-registry.md"), "utf8");
  assert.equal(packageJson.bin["grim-install-skills"], "./packages/cli/bin/grim-install-skills.ts");
  assert.equal(lock.packages[""].bin["grim-install-skills"], "packages/cli/bin/grim-install-skills.ts");
  assert.equal(packageJson.files.includes("skills"), true);
  assert.equal(registry.includes("| grim-install-skills |"), true);
});

test("grim-install-skills CLI dry-run emits the stable JSON envelope", t => {
  const root = directory(t, "grimoire-skill-cli-");
  const result = spawnSync(process.execPath, [
    "--experimental-strip-types",
    join(ROOT, "packages", "cli", "bin", "grim-install-skills.ts"),
    "--repo", root, "--dry-run", "--json",
  ], {
    cwd: ROOT,
    shell: false,
    timeout: 5_000,
    encoding: "utf8",
    env: { PATH: process.env.PATH ?? "", LANG: "C", LC_ALL: "C" },
  });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout) as {
    schemaVersion: number;
    command: string;
    ok: boolean;
    data: { state: string; dryRun: boolean };
  };
  assert.equal(output.schemaVersion, 1);
  assert.equal(output.command, "grim-install-skills");
  assert.equal(output.ok, true);
  assert.equal(output.data.state, "planned");
  assert.equal(output.data.dryRun, true);
  assert.deepEqual(readdirSync(root), []);
});

test("upgrade from the original nine adds the standalone implementation skill", t => {
  const repo = directory(t, "grim-upgrade-");
  const old = directory(t, "grim-nine-");
  const name = "grim-implement";
  for (const entry of readdirSync(BUNDLED_SKILLS)) {
    if (entry.startsWith("grim-") && entry !== name) {
      putSkill(old, entry, readFileSync(join(BUNDLED_SKILLS, entry, "SKILL.md"), "utf8"));
    }
  }
  assert.equal(installSkills(repo, old, "0.1.0-draft").ok, true);
  const target = join(repo, ".agents", "skills", name, "SKILL.md");
  assert.equal(installSkills(repo, BUNDLED_SKILLS, "0.1.0-draft", undefined, true).ok, true);
  assert.throws(() => readFileSync(target), { code: "ENOENT" });
  assert.equal(installSkills(repo, BUNDLED_SKILLS, "0.1.0-draft").ok, true);
  const installed = readFileSync(target, "utf8");
  assert.equal(installed, readFileSync(join(BUNDLED_SKILLS, name, "SKILL.md"), "utf8"));
  assert.match(installed, /^---\nname: grim-implement\ndescription: .+\n---/);
  for (const file of ["skills/README.md", "docs/04a-skill-registry.md"]) {
    const guide = readFileSync(join(ROOT, file), "utf8");
    for (const mode of ["--task", "--eligible", "--resume"]) {
      assert.ok(installed.includes(mode) && guide.includes(mode), mode);
    }
  }
});
