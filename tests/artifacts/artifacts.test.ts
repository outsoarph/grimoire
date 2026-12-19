import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  ArtifactValidationError,
  buildRequirementInventory,
  computeChangeDigest,
  generateTaskView,
  loadChange,
  validateTaskGraph,
} from "../../packages/core/src/artifacts.ts";

const root = new URL("../../", import.meta.url).pathname;
const fixture = "fixtures/artifacts/valid";
const paths = {
  change: fixture + "/change.json",
  baseline: fixture + "/baseline.md",
  taskGraph: fixture + "/tasks.json",
  deltas: [fixture + "/specs/core/delta.md"],
};

test("valid draft change loads with deterministic digest and prerequisite-first order", () => {
  const first = loadChange(root, paths);
  const second = loadChange(root, paths);
  assert.equal(first.digest, second.digest);
  assert.deepEqual(first.taskOrder, ["T001", "T002"]);
  assert.equal(first.requirements.size, 2);
  assert.match(generateTaskView(first.change, first.tasks, first.taskOrder), /T001 — Add first capability/);
});

test("task view and run metadata are outside the normative digest", () => {
  const temp = mkdtempSync(join(tmpdir(), "grimoire-artifacts-"));
  try {
    cpSync(join(root, fixture), temp, { recursive: true });
    const scoped = {
      change: "change.json",
      baseline: "baseline.md",
      taskGraph: "tasks.json",
      deltas: ["specs/core/delta.md"],
    };
    const bound = [scoped.change, scoped.baseline, scoped.taskGraph, ...scoped.deltas, "tasks.md", "runs/active.json"];
    const before = computeChangeDigest(temp, bound);
    writeFileSync(join(temp, "tasks.md"), "generated view changed\n");
    writeFileSync(join(temp, "run.json"), "{}\n");
    assert.equal(computeChangeDigest(temp, bound), before);
    writeFileSync(join(temp, scoped.deltas[0]), readFileSync(join(temp, scoped.deltas[0]), "utf8") + "\n<!-- normative change -->\n");
    assert.notEqual(computeChangeDigest(temp, bound), before);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test("malformed deltas, duplicate IDs, and missing scenario references fail", () => {
  const baseline = "# Baseline\n";
  assert.throws(() => buildRequirementInventory(baseline, [{ path: "bad.md", markdown: "## ADDED Requirements\n\n### REQ-CORE-001 — Missing scenario\n\nBody without a scenario.\n" }]), ArtifactValidationError);
  assert.throws(() => buildRequirementInventory(baseline, [{ path: "bad.md", markdown: "## Added Requirements\n" }]), ArtifactValidationError);
  const duplicate = "## ADDED Requirements\n\n### REQ-CORE-001 — One\n\nBody.\n\n- **Scenario S-001:** Works.\n\n### REQ-CORE-001 — Duplicate\n\nBody.\n\n- **Scenario S-002:** Works.\n";
  assert.throws(() => buildRequirementInventory(baseline, [{ path: "duplicate.md", markdown: duplicate }]), /duplicate requirement ID/);
  const missingRef = "## ADDED Requirements\n\n### REQ-CORE-001 — Broken\n\nReferences scenario S-099.\n\n- **Scenario S-001:** Works.\n";
  assert.throws(() => buildRequirementInventory(baseline, [{ path: "bad-ref.md", markdown: missingRef }]), /references missing scenario/);
});

test("removal and replacement require existing baseline IDs and preserve unrelated entries", () => {
  const baseline = "# Baseline\n\n## Requirements\n\n### REQ-CORE-001 — Existing\n\nOld behavior.\n\n- **Scenario S-001:** Old case.\n\n### REQ-CORE-002 — Preserve me\n\nUnrelated behavior.\n\n- **Scenario S-001:** Keep case.\n";
  const modified = "## MODIFIED Requirements\n\n### REQ-CORE-001 — Replaced\n\nNew behavior.\n\n- **Scenario S-002:** New case.\n";
  const inventory = buildRequirementInventory(baseline, [{ path: "delta.md", markdown: modified }]);
  assert.equal(inventory.get("REQ-CORE-001")?.title, "Replaced");
  assert.equal(inventory.get("REQ-CORE-002")?.title, "Preserve me");
  assert.throws(() => buildRequirementInventory(baseline, [{ path: "bad.md", markdown: "## REMOVED Requirements\n\n### REQ-CORE-099 — Unknown\n\n" }]), /cannot remove unknown requirement/);
  const removal = "## REMOVED Requirements\n\n### REQ-CORE-001 — Existing\n\nNo longer supported.\n";
  const afterRemoval = buildRequirementInventory(baseline, [{ path: "remove.md", markdown: removal }]);
  assert.equal(afterRemoval.has("REQ-CORE-001"), false);
  assert.equal(afterRemoval.has("REQ-CORE-002"), true);
});

test("unknown requirement refs, missing deps, cycles, and unordered overlapping scopes fail", () => {
  const change = JSON.parse(readFileSync(join(root, paths.change), "utf8")) as unknown;
  const graph = JSON.parse(readFileSync(join(root, paths.taskGraph), "utf8")) as Record<string, unknown>;
  const inventory = buildRequirementInventory(readFileSync(join(root, paths.baseline), "utf8"), [
    { path: paths.deltas[0], markdown: readFileSync(join(root, paths.deltas[0]), "utf8") },
  ]);

  const withUnknownRef = structuredClone(graph) as typeof graph;
  ((withUnknownRef.tasks as Array<Record<string, unknown>>)[0].requirementIds as string[]).push("REQ-CORE-999");
  assert.throws(() => validateTaskGraph(change, withUnknownRef, inventory), /unknown requirement/);

  const missingDep = structuredClone(graph) as typeof graph;
  ((missingDep.tasks as Array<Record<string, unknown>>)[1].dependsOn as string[])[0] = "T009";
  assert.throws(() => validateTaskGraph(change, missingDep, inventory), /unknown task/);

  const cycle = structuredClone(graph) as typeof graph;
  ((cycle.tasks as Array<Record<string, unknown>>)[0].dependsOn as string[]).push("T002");
  assert.throws(() => validateTaskGraph(change, cycle, inventory), /cycle/);

  const overlap = structuredClone(graph) as typeof graph;
  ((overlap.tasks as Array<Record<string, unknown>>)[1].dependsOn as string[]).length = 0;
  ((overlap.tasks as Array<Record<string, unknown>>)[1].writePaths as string[])[0] = "src/first/file.ts";
  assert.throws(() => validateTaskGraph(change, overlap, inventory), /overlapping unordered write scopes/);
});
