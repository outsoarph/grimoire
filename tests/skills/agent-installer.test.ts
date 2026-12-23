import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { installAgents, installSkills } from "../../packages/core/src/skill-installer.ts";

const source = "examples/codex-handoff/.codex/agents";
const legacyAgents = ["agent01", "agent02", "agent03", "agent04"];
const bellAgents = [...legacyAgents, "agent05"];
const agents = [...bellAgents, "agent06"];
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

function seedLegacy(target: string, roster = legacyAgents) {
  mkdirSync(target, { recursive: true });
  const skills = roster.map(name => {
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

test("grim-install-agents previews, preserves local profiles, and installs exactly six bundled profiles", t => {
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
  assert.equal(existsSync(join(target, "agent07.toml")), false);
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
  writeFileSync(join(target, "agent07.toml"), "unrelated consumer profile");
  writeFileSync(join(target, "custom.toml"), "another consumer profile");
  const before = snapshot(target);
  const preview = run("--dry-run");
  assert.equal(preview.status, 0);
  assert.deepEqual(preview.output.data.actions.filter((item: { action: string }) => item.action !== "unchanged")
    .map((item: { name: string }) => item.name), ["agent05.toml", "agent06.toml", manifestName]);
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
  assert.equal(existsSync(join(target, "agent06.toml")), false);
});

test("grim-install-agents upgrades the Bell five-profile manifest by adding only Liebe", t => {
  const { target, manifest, run } = fixture(t);
  seedLegacy(target, bellAgents);
  writeFileSync(join(target, "custom.toml"), "unrelated consumer profile");
  const before = snapshot(target);
  const preview = run("--dry-run");
  assert.equal(preview.status, 0);
  assert.deepEqual(preview.output.data.actions.filter((item: { action: string }) => item.action !== "unchanged")
    .map((item: { name: string }) => item.name), ["agent06.toml", manifestName]);
  assert.deepEqual(snapshot(target), before);
  assert.equal(run().output.data.state, "installed");
  for (const [name, bytes] of before) {
    if (name !== manifestName) assert.deepEqual(readFileSync(join(target, name)), bytes);
  }
  assert.deepEqual(readFileSync(join(target, "agent06.toml")), readFileSync(join(source, "agent06.toml")));
  assert.deepEqual(JSON.parse(readFileSync(manifest, "utf8")).skills,
    agents.map(name => ({ name: name + ".toml", sha256: hash(readFileSync(join(source, name + ".toml"))) })));
  const installed = snapshot(target);
  assert.equal(run().output.data.state, "already-installed");
  assert.deepEqual(snapshot(target), installed);
});

test("grim-install-agents refuses unowned or locally edited Liebe without altering the existing roster", t => {
  const { target, run } = fixture(t);
  seedLegacy(target, bellAgents);
  const liebe = join(target, "agent06.toml");
  writeFileSync(liebe, "unowned Liebe");
  const before = snapshot(target);
  for (const args of [[], ["--dry-run"]]) {
    const result = run(...args);
    assert.equal(result.status, 3);
    assert.equal(result.output.diagnostics[0].code, "AGENT_COLLISION");
    assert.deepEqual(snapshot(target), before);
  }
  rmSync(liebe);
  assert.equal(run().output.data.state, "installed");
  writeFileSync(liebe, "locally edited Liebe");
  const edited = snapshot(target);
  const result = run();
  assert.equal(result.status, 3);
  assert.equal(result.output.diagnostics[0].code, "AGENT_LOCAL_EDIT");
  assert.deepEqual(snapshot(target), edited);
});

test("grim-install-agents refuses a symlinked Liebe destination", { skip: process.platform === "win32" }, t => {
  const { repo, target, manifest, run } = fixture(t);
  seedLegacy(target, bellAgents);
  const outside = join(repo, "outside.toml");
  writeFileSync(outside, "consumer content");
  symlinkSync(outside, join(target, "agent06.toml"));
  const before = readFileSync(manifest);
  const result = run();
  assert.equal(result.status, 3);
  assert.equal(result.output.diagnostics[0].code, "AGENT_COLLISION");
  assert.deepEqual(readFileSync(manifest), before);
  assert.equal(readFileSync(outside, "utf8"), "consumer content");
});

test("missing Liebe in a bundled source fails before any installation writes", t => {
  const { repo, target } = fixture(t);
  const incomplete = join(repo, "incomplete-bundle");
  mkdirSync(incomplete);
  for (const name of bellAgents) {
    writeFileSync(join(incomplete, name + ".toml"), readFileSync(join(source, name + ".toml")));
  }
  const result = installAgents(repo, incomplete, "0.1.0-draft");
  assert.equal(result.ok, false);
  assert.equal(result.diagnostics[0].code, "AGENT_SOURCE_INVALID");
  assert.equal(existsSync(target), false);
});

test("Bell-to-Liebe upgrade rolls back Liebe if manifest writing fails", t => {
  const { repo, target } = fixture(t);
  seedLegacy(target, bellAgents);
  const before = snapshot(target);
  let attemptedLiebe = false;
  const result = installSkills(repo, source, "0.1.0-draft", ".codex/agents", false, {
    atomicWrite(path, bytes, exclusive) {
      if (path.endsWith(manifestName)) throw new Error("simulated manifest write failure");
      if (path.endsWith("agent06.toml")) attemptedLiebe = true;
      writeFileSync(path, bytes, { flag: exclusive ? "wx" : "w" });
    },
  }, true);
  assert.equal(attemptedLiebe, true);
  assert.equal(result.ok, false);
  assert.equal(result.data.state, "blocked");
  assert.deepEqual(snapshot(target), before);
  assert.equal(existsSync(join(target, "agent06.toml")), false);
});

test("Liebe profile documents governed skill composition and a non-authorizing Asta handoff", () => {
  const profile = readFileSync(join(source, "agent06.toml"), "utf8");
  assert.match(profile, /name = "agent06"/);
  assert.match(profile, /Liebe/);
  for (const skill of ["grim-explore", "grim-clarify", "grim-specify", "grim-design", "grim-plan", "grim-tasks", "grim-review"]) {
    assert.match(profile, new RegExp(skill));
    assert.ok(existsSync(join("skills", skill, "SKILL.md")));
  }
  assert.match(profile, /explicit human authorization/i);
  assert.match(profile, /canonical tasks\.json/);
  assert.match(profile, /registered check IDs/);
  assert.match(profile, /approval digest/);
  assert.match(profile, /Asta.*preflight/i);
  assert.match(profile, /do not autonomously install/i);
  assert.match(profile, /does not grant execution authority/i);
});

test("Liebe specifies whole-change task graph preparation and gated human-mediated incantations", () => {
  const profile = readFileSync(join(source, "agent06.toml"), "utf8");
  assert.match(profile, /grim-propose/);
  assert.match(profile, /complete canonical tasks\.json/);
  for (const field of ["changeId", "revision", "requirementIds", "dependsOn", "writePaths", "risk", "checks", "acceptance"]) {
    assert.match(profile, new RegExp("\\b" + field + "\\b"));
  }
  assert.match(profile, /change\.json/);
  assert.match(profile, /acyclic/i);
  assert.match(profile, /READY-FOR-PREFLIGHT/);
  assert.match(profile, /AWAITING-AUTHORIZATION/);
  assert.match(profile, /BLOCKED/);
  assert.match(profile, /copy-ready/i);
  assert.match(profile, /agent05 \(Bell\)/);
  assert.match(profile, /agent02 \(Asta\)/);
  assert.match(profile, /grim-implement --change .* --eligible/);
  assert.match(profile, /do not emit a runnable Asta incantation/i);
  assert.match(profile, /do not autonomously summon/i);
  assert.match(profile, /task-specific authority/i);
});

test("Asta supports explicitly authorized single-task and eligible selectors without weakening preflight", () => {
  const profile = readFileSync(join(source, "agent02.toml"), "utf8");
  assert.match(profile, /name = "agent02"/);
  assert.match(profile, /Liebe/);
  assert.match(profile, /exactly one --change/);
  assert.match(profile, /--task/);
  assert.match(profile, /--eligible/);
  assert.match(profile, /canonical tasks\.json/);
  assert.match(profile, /approval digest/);
  assert.match(profile, /pinned base/);
  assert.match(profile, /workspace isolation/);
  assert.match(profile, /fresh task-specific authority/);
  assert.match(profile, /lexically smallest/);
  assert.match(profile, /serially/);
  assert.match(profile, /exclude already attempted IDs/);
  assert.match(profile, /independent\s+acceptance gate/);
  assert.match(profile, /stop at a phase gate/i);
  assert.match(profile, /never infer authorization/i);
  assert.match(profile, /before each effect/i);
  assert.match(profile, /Noelle/);
  assert.match(profile, /do not dispatch a runtime/i);
  assert.doesNotMatch(profile, /for approved work, in single-task mode/);
  const documentation = readFileSync("examples/codex-handoff/README.md", "utf8");
  assert.match(documentation, /Asta supports both/);
  assert.doesNotMatch(documentation, /current bundled Asta profile is single-task-only/);
});
