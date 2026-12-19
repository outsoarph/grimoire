import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, cpSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { validateAgainstSchema } from "../../packages/core/src/schema.ts";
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
  proposal: fixture + "/proposal.md",
  design: fixture + "/design.md",
  plan: fixture + "/plan.md",
  deltas: [fixture + "/specs/core/delta.md"],
  approvalInputs: {
    constitution: fixture + "/constitution.md",
    standards: [fixture + "/standard.md"],
    policies: [fixture + "/policy.md"],
    configs: [fixture + "/config.json"],
  },
  registeredCheckIds: new Set(["unit", "contract"]),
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
    const fileHash = createHash("sha256").update(readFileSync(join(temp, "change.json"))).digest("hex");
    const manifestHash = createHash("sha256")
      .update("grimoire:change-approval:v1\0", "utf8")
      .update(JSON.stringify({ files: [{ path: "change.json", sha256: fileHash }] }), "utf8")
      .digest("hex");
    assert.equal(computeChangeDigest(temp, ["change.json"]), "sha256:" + manifestHash);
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
  const unknownRemoval = "## REMOVED Requirements\n\n### REQ-CORE-099 — Unknown\n\n- **Reason:** Remove the unknown record.\n- **Expected old spec digest:** sha256:" + "a".repeat(64) + "\n- **Migration/compatibility disposition:** No migration is required.\n";
  assert.throws(() => buildRequirementInventory(baseline, [{ path: "bad.md", markdown: unknownRemoval }]), /cannot remove unknown requirement/);
  const removal = "## REMOVED Requirements\n\n### REQ-CORE-001 — Existing\n\n- **Reason:** The behavior is obsolete.\n- **Expected old spec digest:** sha256:" + "b".repeat(64) + "\n- **Migration/compatibility disposition:** Existing consumers remain supported.\n";
  const afterRemoval = buildRequirementInventory(baseline, [{ path: "remove.md", markdown: removal }]);
  assert.equal(afterRemoval.has("REQ-CORE-001"), false);
  assert.equal(afterRemoval.has("REQ-CORE-002"), true);
});

test("unknown requirement refs, missing deps, cycles, and unordered overlapping scopes fail", () => {
  const change = JSON.parse(readFileSync(join(root, paths.change), "utf8")) as unknown;
  const graph = JSON.parse(readFileSync(join(root, paths.taskGraph), "utf8")) as Record<string, unknown>;
  const proposal = readFileSync(join(root, paths.proposal), "utf8");
  const inventory = buildRequirementInventory(readFileSync(join(root, paths.baseline), "utf8"), [
    { path: paths.deltas[0], markdown: readFileSync(join(root, paths.deltas[0]), "utf8") },
  ]);

  const withUnknownRef = structuredClone(graph) as typeof graph;
  ((withUnknownRef.tasks as Array<Record<string, unknown>>)[0].requirementIds as string[]).push("REQ-CORE-999");
  assert.throws(() => validateTaskGraph(change, withUnknownRef, inventory, paths.registeredCheckIds, proposal), /unknown requirement/);

  const missingDep = structuredClone(graph) as typeof graph;
  ((missingDep.tasks as Array<Record<string, unknown>>)[1].dependsOn as string[])[0] = "T009";
  assert.throws(() => validateTaskGraph(change, missingDep, inventory, paths.registeredCheckIds, proposal), /unknown task/);

  const cycle = structuredClone(graph) as typeof graph;
  ((cycle.tasks as Array<Record<string, unknown>>)[0].dependsOn as string[]).push("T002");
  assert.throws(() => validateTaskGraph(change, cycle, inventory, paths.registeredCheckIds, proposal), /cycle/);

  const overlap = structuredClone(graph) as typeof graph;
  ((overlap.tasks as Array<Record<string, unknown>>)[1].dependsOn as string[]).length = 0;
  ((overlap.tasks as Array<Record<string, unknown>>)[1].writePaths as string[])[0] = "src/first/file.ts";
  assert.throws(() => validateTaskGraph(change, overlap, inventory, paths.registeredCheckIds, proposal), /overlapping unordered write scopes/);

  const exactPaths = structuredClone(graph) as typeof graph;
  const exactTasks = exactPaths.tasks as Array<Record<string, unknown>>;
  exactTasks[0].writePaths = ["src/foo"];
  exactTasks[1].dependsOn = [];
  exactTasks[1].writePaths = ["src/foo/bar"];
  assert.deepEqual(validateTaskGraph(change, exactPaths, inventory, paths.registeredCheckIds, proposal).order, ["T001", "T002"]);

  const unknownCheck = structuredClone(graph) as typeof graph;
  ((unknownCheck.tasks as Array<Record<string, unknown>>)[0].checks as string[])[0] = "curl";
  assert.throws(() => validateTaskGraph(change, unknownCheck, inventory, paths.registeredCheckIds, proposal), /unregistered check/);
});

test("empty graphs need a documented no-implementation spike or canceled disposition", () => {
  const change = JSON.parse(readFileSync(join(root, paths.change), "utf8")) as Record<string, unknown>;
  const graph = JSON.parse(readFileSync(join(root, paths.taskGraph), "utf8")) as Record<string, unknown>;
  graph.tasks = [];
  const inventory = new Map();
  const emptyProposal = "# Proposal\n";
  assert.throws(() => validateTaskGraph(change, graph, inventory, paths.registeredCheckIds, emptyProposal), /empty task graph requires/);
  const spike = { ...change, kind: "spike" };
  const noImplementation = "# Proposal\n\n## Disposition\n- **Status:** no-implementation\n- **Reason:** Research only; no code change planned.\n";
  assert.deepEqual(validateTaskGraph(spike, graph, inventory, paths.registeredCheckIds, noImplementation).order, []);
  const canceled = "# Proposal\n\n## Disposition\n- **Status:** canceled\n- **Reason:** Owner canceled the draft.\n";
  assert.deepEqual(validateTaskGraph(change, graph, inventory, paths.registeredCheckIds, canceled).order, []);
});

test("loader always binds required proposal, design, plan, graph, delta, baseline and policy inputs", () => {
  const temp = mkdtempSync(join(tmpdir(), "grimoire-bound-inputs-"));
  try {
    cpSync(join(root, fixture), temp, { recursive: true });
    const input = {
      change: "change.json",
      proposal: "proposal.md",
      baseline: "baseline.md",
      taskGraph: "tasks.json",
      design: "design.md",
      plan: "plan.md",
      deltas: ["specs/core/delta.md"],
      approvalInputs: {
        constitution: "constitution.md",
        standards: ["standard.md"],
        policies: ["policy.md"],
        configs: ["config.json"],
      },
      registeredCheckIds: paths.registeredCheckIds,
    };
    const loaded = loadChange(temp, input);
    assert.deepEqual(loaded.boundFiles, ["baseline.md", "change.json", "config.json", "constitution.md", "design.md", "plan.md", "policy.md", "proposal.md", "specs/core/delta.md", "standard.md", "tasks.json"]);
    const originalDigest = loaded.digest;
    writeFileSync(join(temp, "tasks.md"), "generated view changed\n");
    assert.equal(loadChange(temp, input).digest, originalDigest);
    for (const path of ["proposal.md", "design.md", "plan.md", "constitution.md", "standard.md", "policy.md", "config.json"]) {
      const original = readFileSync(join(temp, path));
      writeFileSync(join(temp, path), "# Changed approval input\n");
      assert.notEqual(loadChange(temp, input).digest, originalDigest, path + " must affect the digest");
      writeFileSync(join(temp, path), original);
    }
    assert.throws(() => loadChange(temp, { ...input, approvalInputs: { ...input.approvalInputs, policies: ["tasks.md"] } }), /Generated views and run metadata/);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test("artifact paths reject symlinks and date-time validation rejects impossible calendar dates", () => {
  const temp = mkdtempSync(join(tmpdir(), "grimoire-symlink-"));
  try {
    writeFileSync(join(temp, "inside.md"), "content\n");
    symlinkSync(join(temp, "inside.md"), join(temp, "linked.md"));
    assert.throws(() => computeChangeDigest(temp, ["linked.md"]), /symbolic link/);
    assert.throws(() => computeChangeDigest(temp, ["inside.md", "inside.md"]), /duplicates or collisions/);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  const dateSchema = { $schema: "https://json-schema.org/draft/2020-12/schema", type: "string", format: "date-time" };
  assert.deepEqual(validateAgainstSchema("2026-12-19T00:00:00Z", dateSchema), []);
  assert.match(validateAgainstSchema("2026-02-30T00:00:00Z", dateSchema).join(" "), /ISO 8601 date-time/);
});

test("approval schema conditionals recursively require evaluatedRef for acceptance", () => {
  const schema = JSON.parse(readFileSync(join(root, "schemas/approval.schema.json"), "utf8")) as unknown;
  const approval: Record<string, unknown> = {
    schemaVersion: 1,
    changeId: "chg-11111111-1111-4111-8111-111111111111",
    revision: 1,
    digest: "sha256:" + "a".repeat(64),
    baseCommit: "a".repeat(40),
    approvedCommit: "b".repeat(40),
    policyDigest: "sha256:" + "c".repeat(64),
    gate: "acceptance",
    reviewer: "maintainer",
    authority: "local-review",
    decision: "approved",
    timestamp: "2026-12-19T00:00:00Z",
    evaluatedRef: "d".repeat(40),
  };
  assert.deepEqual(validateAgainstSchema(approval, schema), []);
  delete approval.evaluatedRef;
  assert.match(validateAgainstSchema(approval, schema).join(" "), /evaluatedRef is required/);
});
