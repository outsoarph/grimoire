import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { installSkills } from "../../packages/core/src/skill-installer.ts";

const source = "examples/codex-handoff/.codex/agents";
const legacyAgents = ["agent01", "agent02", "agent03", "agent04"];
const agents = [...legacyAgents, "agent05"];
const manifestName = ".grimoire-manifest.json";
const hash = (value: Buffer) => createHash("sha256").update(value).digest("hex");

function fixture(t: { after(callback: () => void): void }) {
  const repo = mkdtempSync(join(tmpdir(), "grim-agent-installer-"));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const run = (...args: string[]) => {
    const result = spawnSync(process.execPath, [
      "packages/cli/bin/grim-install-agents.ts", "--repo", repo, "--json", ...args,
    ], { encoding: "utf8", timeout: 10_000 });
    assert.ifError(result.error);
    const output = JSON.parse(result.stdout);
    assert.equal(output.command, "grim-install-agents");
    return { status: result.status, output };
  };
  const target = join(repo, ".codex", "agents");
  const manifest = join(target, manifestName);
  return { repo, target, manifest, run };
}

function seedLegacy(target: string) {
  mkdirSync(target, { recursive: true });
  const skills = legacyAgents.map(name => {
    const file = name + ".toml";
    const bytes = readFileSync(join(source, file));
    writeFileSync(join(target, file), bytes);
    return { name: file, sha256: hash(bytes) };
  });
  writeFileSync(join(target, manifestName), JSON.stringify({
    schemaVersion: 1, managedBy: "grimoire", packageVersion: "0.1.0-draft", skills,
  }, null, 2) + "\n");
}

function snapshot(target: string): Array<[string, Buffer]> {
  return readdirSync(target).sort().map(name => [name, readFileSync(join(target, name))]);
}

test("grim-install-agents previews, preserves local profiles, and installs exactly five bundled profiles", t => {
  const { target, manifest, run } = fixture(t);
  assert.deepEqual(readdirSync(source).filter(name => /^agent\d+\.toml$/.test(name)).sort(), agents.map(name => name + ".toml"));
  const preview = run("--dry-run");
  assert.equal(preview.status, 0);
  assert.equal(preview.output.data.state, "planned");
  assert.deepEqual(preview.output.data.actions.filter((item: { action: string }) => item.action === "install")
    .map((item: { name: string }) => item.name), agents.map(name => name + ".toml"));
  assert.equal(existsSync(target), false);

  mkdirSync(target, { recursive: true });
  const agent = join(target, "agent01.toml");
  writeFileSync(agent, "local profile");
  const collision = run();
  assert.equal(collision.status, 3);
  assert.equal(collision.output.diagnostics[0].code, "AGENT_COLLISION");
  assert.equal(readFileSync(agent, "utf8"), "local profile");
  assert.equal(existsSync(join(target, "agent02.toml")), false);
  rmSync(agent);

  const installed = run();
  assert.equal(installed.status, 0);
  assert.equal(installed.output.data.state, "installed");
  for (const name of agents) {
    assert.deepEqual(readFileSync(join(target, name + ".toml")), readFileSync(join(source, name + ".toml")));
    assert.match(readFileSync(join(target, name + ".toml"), "utf8"), new RegExp('name = "' + name + '"'));
  }
  const bell = readFileSync(join(target, "agent05.toml"), "utf8");
  assert.match(bell, /Bell/);
  assert.match(bell, /grim-clarify/);
  assert.equal(existsSync(join(target, "agent06.toml")), false);
  assert.deepEqual(JSON.parse(readFileSync(manifest, "utf8")).skills,
    agents.map(name => ({ name: name + ".toml", sha256: hash(readFileSync(join(source, name + ".toml"))) })));
  const before = snapshot(target);
  assert.equal(run().output.data.state, "already-installed");
  assert.deepEqual(snapshot(target), before);
  writeFileSync(agent, "edited profile");
  assert.equal(run().output.diagnostics[0].code, "AGENT_LOCAL_EDIT");
  assert.equal(readFileSync(agent, "utf8"), "edited profile");
});

test("grim-install-agents upgrades the old four-profile manifest without changing existing profiles or unrelated files", t => {
  const { target, manifest, run } = fixture(t);
  seedLegacy(target);
  writeFileSync(join(target, "agent06.toml"), "unrelated consumer profile");
  writeFileSync(join(target, "custom.toml"), "another consumer profile");
  const before = snapshot(target);
  const preview = run("--dry-run");
  assert.equal(preview.status, 0);
  assert.deepEqual(preview.output.data.actions.filter((item: { action: string }) => item.action !== "unchanged")
    .map((item: { name: string }) => item.name), ["agent05.toml", manifestName]);
  assert.deepEqual(snapshot(target), before);
  const result = run();
  assert.equal(result.status, 0);
  assert.equal(result.output.data.state, "installed");
  for (const [name, bytes] of before) {
    if (name !== manifestName) assert.deepEqual(readFileSync(join(target, name)), bytes);
  }
  assert.deepEqual(readFileSync(join(target, "agent05.toml")), readFileSync(join(source, "agent05.toml")));
  const managed = JSON.parse(readFileSync(manifest, "utf8")).skills;
  assert.deepEqual(managed, agents.map(name => ({ name: name + ".toml", sha256: hash(readFileSync(join(source, name + ".toml"))) })));
  const installed = snapshot(target);
  assert.equal(run().output.data.state, "already-installed");
  assert.deepEqual(snapshot(target), installed);
});

test("grim-install-agents blocks unowned Bell collisions and legacy local edits before mutation", t => {
  const { target, run } = fixture(t);
  seedLegacy(target);
  const bell = join(target, "agent05.toml");
  writeFileSync(bell, "unowned Bell");
  const collisionBefore = snapshot(target);
  for (const args of [[], ["--dry-run"]]) {
    const collision = run(...args);
    assert.equal(collision.status, 3);
    assert.equal(collision.output.diagnostics[0].code, "AGENT_COLLISION");
    assert.deepEqual(snapshot(target), collisionBefore);
  }
  rmSync(bell);
  writeFileSync(join(target, "agent04.toml"), "local edit");
  const editedBefore = snapshot(target);
  const result = run();
  assert.equal(result.status, 3);
  assert.equal(result.output.diagnostics[0].code, "AGENT_LOCAL_EDIT");
  assert.deepEqual(snapshot(target), editedBefore);
  assert.equal(existsSync(bell), false);
});

test("grim-install-agents rejects a symlinked Bell destination without changing the legacy manifest", { skip: process.platform === "win32" }, t => {
  const { repo, target, manifest, run } = fixture(t);
  seedLegacy(target);
  const outside = join(repo, "outside.toml");
  writeFileSync(outside, "consumer content");
  symlinkSync(outside, join(target, "agent05.toml"));
  const before = readFileSync(manifest);
  const result = run();
  assert.equal(result.status, 3);
  assert.equal(result.output.diagnostics[0].code, "AGENT_COLLISION");
  assert.deepEqual(readFileSync(manifest), before);
  assert.equal(readFileSync(outside, "utf8"), "consumer content");
});

test("agent roster upgrade rolls back the new profile if manifest writing fails", t => {
  const { repo, target } = fixture(t);
  seedLegacy(target);
  const before = snapshot(target);
  const result = installSkills(repo, source, "0.1.0-draft", ".codex/agents", false, {
    atomicWrite(path, bytes, exclusive) {
      if (path.endsWith(manifestName)) throw new Error("simulated manifest write failure");
      writeFileSync(path, bytes, { flag: exclusive ? "wx" : "w" });
    },
  }, true);
  assert.equal(result.ok, false);
  assert.equal(result.data.state, "blocked");
  assert.deepEqual(snapshot(target), before);
  assert.equal(existsSync(join(target, "agent05.toml")), false);
});
