import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("grim-install-agents previews, preserves local profiles, and is repeatable", t => {
  const repo = mkdtempSync(join(tmpdir(), "grim-agent-installer-"));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const run = (...args: string[]) => {
    const result = spawnSync(process.execPath, [
      "packages/cli/bin/grim-install-agents.ts", "--repo", repo, "--json", ...args,
    ], { encoding: "utf8" });
    assert.ifError(result.error);
    const output = JSON.parse(result.stdout);
    assert.equal(output.command, "grim-install-agents");
    return { status: result.status, output };
  };
  const target = join(repo, ".codex", "agents");
  assert.equal(run("--dry-run").output.data.state, "planned");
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

  assert.equal(run().output.data.state, "installed");
  for (const name of ["agent01", "agent02", "agent03", "agent04"]) {
    assert.match(readFileSync(join(target, name + ".toml"), "utf8"), new RegExp('name = "' + name + '"'));
  }
  assert.equal(run().output.data.state, "already-installed");
  writeFileSync(agent, "edited profile");
  assert.equal(run().output.diagnostics[0].code, "AGENT_LOCAL_EDIT");
  assert.equal(readFileSync(agent, "utf8"), "edited profile");
});
