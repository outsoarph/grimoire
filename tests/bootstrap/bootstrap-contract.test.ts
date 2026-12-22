import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { validateFoundation } from "../../scripts/bootstrap/validate-bootstrap.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const cli = "scripts/bootstrap/grim-validate-bootstrap.ts";
const manifestPath = "docs/bootstrap/001-foundation/review-manifest.json";
function run(base: string) {
  return spawnSync(process.execPath, [join(base, cli)], {
    cwd: base, encoding: "utf8", timeout: 10_000, shell: false,
    env: { PATH: process.env.PATH ?? "", LANG: "C", LC_ALL: "C" },
  });
}
test("actual foundation baseline: exit 0 and review fingerprint receipt", () => {
  const expected = validateFoundation(root);
  const result = run(root);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { status: "pass", ...expected });
  console.log("positive fixture receipt: exit 0");
});
test("isolated tampered review snapshot: exit 1 (required negative case)", () => {
  // Validate all relative paths and file hashes before copying the fixture.
  validateFoundation(root);
  const manifest = JSON.parse(readFileSync(join(root, manifestPath), "utf8"));
  const temp = mkdtempSync(join(tmpdir(), "grim-invalid-review-"));
  try {
    const copy = (path: string) => {
      const destination = join(temp, path);
      mkdirSync(dirname(destination), {recursive: true});
      copyFileSync(join(root, path), destination);
    };
    for (const p of manifest.paths) copy(p.path);
    for (const path of [manifestPath, cli, "scripts/bootstrap/validate-bootstrap.ts", "scripts/bootstrap/check-registry.ts"]) copy(path);
    assert.equal(run(temp).status, 0);
    appendFileSync(join(temp, "CONSTITUTION.md"), "\nSynthetic tamper case\n");
    const rejected = run(temp);
    assert.equal(rejected.status, 1, rejected.stderr);
    assert.equal(rejected.stdout, "");
    console.log("negative fixture receipt: exit 1 (expected rejection)");
  } finally { rmSync(temp, {recursive: true, force: true}); }
});

test("offline toolchain spike and Git timeout regression", { skip: process.platform === "win32" }, () => {
  const result = spawnSync("python3", ["-B", "-m", "unittest", "-v", "tests.bootstrap.test_toolchain_spike"], {
    cwd: root, encoding: "utf8", timeout: 30_000, shell: false,
    env: { PATH: process.env.PATH ?? "", LANG: "C", LC_ALL: "C", PYTHONNOUSERSITE: "1" },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.error, undefined, result.error?.message);
});

// PC-01: the existing trusted contract entry discovers offline declaration cases.
import "../capabilities/capability-binding.test.ts";

// PC-03: discover the synthetic authority contract cases through the existing check.
import "../capabilities/capability-authority.test.ts";
