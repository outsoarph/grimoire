import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CHECKS, getCheck } from "../../scripts/bootstrap/check-registry.ts";
// Reuse the reviewed unit entry point without changing the hash-bound registry.
import "../skills/agent-installer.test.ts";

const cli = fileURLToPath(new URL("../../scripts/bootstrap/grim-check.ts", import.meta.url));
test("registry resolves only fixed approved IDs and bounded argv", () => {
  assert.equal(getCheck("bootstrap-ci")?.state, "executable");
  assert.equal(getCheck("unit")?.state, "executable");
  assert.equal(getCheck("contract")?.state, "executable");
  assert.deepEqual(getCheck("golden"), {
    state: "executable",
    steps: [{ argv: ["--test", "tests/e2e/golden.test.ts"], timeoutMs: 240_000 }],
  });
  const unit = getCheck("unit");
  assert.equal(unit?.state === "executable" && unit.steps.some(step => step.argv.includes("tests/skills/skill-installer.test.ts")), true);
  const bootstrap = getCheck("bootstrap-ci");
  for (const check of [unit, bootstrap]) {
    assert.equal(check?.state === "executable" && check.steps.some(step => step.argv.includes("tests/bootstrap/check-registry.test.ts")), true);
  }
  for (const id of ["__proto__", "constructor", "curl", "unit;echo injected"]) {
    assert.equal(getCheck(id), undefined);
  }
  for (const check of CHECKS.values()) {
    if (check.state === "executable") {
      for (const step of check.steps) {
        assert.ok(step.timeoutMs > 0 && step.timeoutMs <= (check === getCheck("golden") ? 300_000 : 30_000));
        assert.ok(step.argv.every(arg => !arg.includes(";")));
      }
    }
  }
});
test("manual and unavailable checks do not masquerade as passing", () => {
  for (const id of ["doc-review", "runtime-smoke"]) {
    const result = spawnSync(process.execPath, [cli, id], { encoding: "utf8", timeout: 10_000 });
    assert.equal(result.status, 3);
    assert.equal(JSON.parse(result.stdout).status, "not-run");
  }
});
test("CLI denies unknown IDs and additional argv", () => {
  for (const args of [["constructor"], ["unit", "malicious-command"], []]) {
    const result = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", timeout: 10_000 });
    assert.equal(result.status, 2);
  }
});
