import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { verifyManifest, validateGraph } from "../../scripts/bootstrap/validate-bootstrap.ts";

const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const manifestFor = (paths: {path: string; sha256: string}[]) => ({
  schemaVersion: 1, purpose: "grimoire:bootstrap-review:v1",
  digest: "sha256:" + hash("grimoire:bootstrap-review:v1\0" + JSON.stringify(paths)),
  paths,
});
const fixture = () => {
  const root = mkdtempSync(join(tmpdir(), "grim-bootstrap-"));
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "docs", "intent.md"), "Synthetic intent\n");
  return { root, manifest: manifestFor([{ path: "docs/intent.md", sha256: hash("Synthetic intent\n") }]) };
};

test("synthetic manifest binds exact bytes", () => {
  const { root, manifest } = fixture();
  try {
    assert.equal(verifyManifest(root, manifest), manifest.digest);
    writeFileSync(join(root, "docs", "intent.md"), "changed\n");
    assert.throws(() => verifyManifest(root, manifest), /hash mismatch/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("manifest rejects traversal, duplicate paths and stale digest", () => {
  const { root, manifest } = fixture();
  try {
    assert.throws(() => verifyManifest(root, manifestFor([{ path: "../intent.md", sha256: hash("x") }])), /unsafe path/);
    assert.throws(() => verifyManifest(root, manifestFor([...manifest.paths, ...manifest.paths])), /unique/);
    assert.throws(() => verifyManifest(root, {...manifest, digest: "sha256:" + "0".repeat(64)}), /digest mismatch/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("manifest rejects missing and symlinked files", () => {
  const { root, manifest } = fixture();
  try {
    rmSync(join(root, "docs", "intent.md"));
    assert.throws(() => verifyManifest(root, manifest), /missing/);
    writeFileSync(join(root, "target.md"), "Synthetic intent\n");
    symlinkSync(join(root, "target.md"), join(root, "docs", "intent.md"));
    assert.throws(() => verifyManifest(root, manifest), /symlink/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

const change = { schemaVersion: 1, changeId: "chg-00000000-0000-4000-8000-000000000001", revision: 1 };
const task = (id: string, dependsOn: string[]) => ({
  id, dependsOn, checks: ["unit"], writePaths: ["src/**"], risk: "low",
  requirementIds: ["REQ-CORE-001"], acceptance: [{criterionId: id + "-AC-01"}],
});
const graph = () => ({ ...change, tasks: [task("T001", []), task("T002", ["T001"])] });
test("synthetic graph accepts valid prerequisite structure", () => {
  assert.equal(validateGraph(change, graph()), 2);
});
test("synthetic graph rejects invalid dependency, cycle, duplicate IDs and unknown check", () => {
  const missing = graph(); missing.tasks[1].dependsOn = ["T999"];
  assert.throws(() => validateGraph(change, missing), /unknown dependency/);
  const cycle = graph(); cycle.tasks[0].dependsOn = ["T002"];
  assert.throws(() => validateGraph(change, cycle), /cycle/);
  const dup = graph(); dup.tasks[1].id = "T001";
  assert.throws(() => validateGraph(change, dup), /duplicate task/);
  const command = graph(); command.tasks[0].checks = ["curl"];
  assert.throws(() => validateGraph(change, command), /unknown check/);
});
test("graph rejects path scope traversal, duplicate acceptance IDs and stale revision", () => {
  const unsafe = graph(); unsafe.tasks[0].writePaths = ["../**"];
  assert.throws(() => validateGraph(change, unsafe), /unsafe path/);
  const duplicate = graph(); duplicate.tasks[1].acceptance[0].criterionId = duplicate.tasks[0].acceptance[0].criterionId;
  assert.throws(() => validateGraph(change, duplicate), /duplicate acceptance/);
  assert.throws(() => validateGraph(change, {...graph(), revision: 2}), /identity mismatch/);
});
