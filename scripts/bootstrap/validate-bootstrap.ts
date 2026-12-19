// Narrow bootstrap structural checks, not a JSON Schema engine or approval gate.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getCheck } from "./check-registry.ts";

type Obj = Record<string, unknown>;
const hash = (value: string | Uint8Array): string => createHash("sha256").update(value).digest("hex");
const DOMAIN = "grimoire:bootstrap-review:v1";
const SHA = /^[a-f0-9]{64}$/;
function record(value: unknown): Obj {
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error("expected object");
  return value as Obj;
}
function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error("expected array");
  return value;
}
function string(value: unknown): string {
  if (typeof value !== "string" || !value.length) throw new Error("expected nonempty string");
  return value;
}
function uniqueStrings(value: unknown): string[] {
  const items = list(value).map(string);
  if (new Set(items).size !== items.length) throw new Error("expected unique list");
  return items;
}
function safePath(value: unknown, glob = false): string {
  const path = string(value);
  if (path.split("/").some(part => !part || part === "." || part === ".." ||
    !(glob ? /^[A-Za-z0-9_.-]+$|^\*\*?$/ : /^[A-Za-z0-9_.-]+$/).test(part))) {
    throw new Error("unsafe path");
  }
  return path;
}
function readBound(root: string, path: string): Buffer {
  let location = root;
  for (const segment of safePath(path).split("/")) {
    location = join(location, segment);
    let stat;
    try { stat = lstatSync(location); } catch { throw new Error("missing bound file"); }
    if (stat.isSymbolicLink()) throw new Error("symlink not allowed");
  }
  if (!lstatSync(location).isFile()) throw new Error("bound path not regular file");
  return readFileSync(location);
}

export function verifyManifest(root: string, raw: unknown): string {
  const manifest = record(raw);
  if (manifest.schemaVersion !== 1 || manifest.purpose !== DOMAIN) throw new Error("invalid manifest version or domain");
  const paths = list(manifest.paths).map(item => {
    const p = record(item);
    if (Object.keys(p).length !== 2) throw new Error("invalid manifest path fields");
    const path = safePath(p.path), sha256 = string(p.sha256);
    if (!SHA.test(sha256)) throw new Error("invalid file digest");
    return { path, sha256 };
  });
  if (!paths.length || new Set(paths.map(p => p.path)).size !== paths.length) throw new Error("manifest paths must be unique and nonempty");
  if (paths.some((p, i) => i > 0 && paths[i - 1].path >= p.path)) throw new Error("manifest paths must be sorted");
  const digest = "sha256:" + hash(DOMAIN + "\0" + JSON.stringify(paths));
  if (manifest.digest !== digest) throw new Error("manifest digest mismatch");
  for (const p of paths) {
    if (hash(readBound(root, p.path)) !== p.sha256) throw new Error("bound file hash mismatch");
  }
  return digest;
}

export function validateGraph(rawChange: unknown, rawGraph: unknown): number {
  const change = record(rawChange), graph = record(rawGraph);
  if (change.schemaVersion !== 1 || graph.schemaVersion !== 1 ||
      !/^chg-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(string(change.changeId)) ||
      typeof change.revision !== "number" || !Number.isSafeInteger(change.revision) || change.revision < 1 ||
      graph.changeId !== change.changeId || graph.revision !== change.revision) throw new Error("graph identity mismatch");
  const tasks = new Map<string, string[]>();
  const criteria = new Set<string>();
  for (const item of list(graph.tasks)) {
    const t = record(item), id = string(t.id);
    if (!/^T[0-9]{3,}$/.test(id)) throw new Error("invalid task ID");
    if (tasks.has(id)) throw new Error("duplicate task ID");
    tasks.set(id, uniqueStrings(t.dependsOn));
    if (!["low", "medium", "high", "critical"].includes(string(t.risk))) throw new Error("invalid task risk");
    const checks = uniqueStrings(t.checks);
    if (!checks.length || checks.some(check => !getCheck(check))) throw new Error("unknown check ID");
    for (const path of uniqueStrings(t.writePaths)) safePath(path, true);
    const req = uniqueStrings(t.requirementIds);
    if (!req.length || req.some(r => !/^REQ-[A-Z0-9]+-[0-9]{3,}$/.test(r))) throw new Error("invalid requirement ID");
    const acceptance = list(t.acceptance);
    if (!acceptance.length) throw new Error("missing acceptance");
    for (const criterion of acceptance) {
      const cid = string(record(criterion).criterionId);
      if (criteria.has(cid)) throw new Error("duplicate acceptance ID");
      criteria.add(cid);
    }
  }
  if (!tasks.size) throw new Error("empty bootstrap graph");
  for (const deps of tasks.values()) {
    for (const dep of deps) if (!tasks.has(dep)) throw new Error("unknown dependency");
  }
  const visited = new Set<string>(), active = new Set<string>();
  function visit(id: string) {
    if (active.has(id)) throw new Error("dependency cycle");
    if (visited.has(id)) return;
    active.add(id);
    for (const dep of tasks.get(id) ?? []) visit(dep);
    active.delete(id); visited.add(id);
  }
  for (const id of tasks.keys()) visit(id);
  return tasks.size;
}

const FOUNDATION = "docs/bootstrap/001-foundation/";
export function validateFoundation(root: string): {digest: string; tasks: number; boundFiles: number} {
  const json = (path: string): unknown => JSON.parse(readBound(root, path).toString("utf8"));
  const manifest = record(json(FOUNDATION + "review-manifest.json"));
  const digest = verifyManifest(root, manifest);
  const paths = list(manifest.paths).map(p => string(record(p).path));
  // Required baseline input categories; future scope revisions remain a human review decision.
  const required = [
    "CONSTITUTION.md", "docs/02-architecture.md", "docs/03-technical-specification.md",
    "docs/04-command-registry.md", "docs/06-security-governance.md", "docs/07-roadmap.md",
    "docs/repository-governance.md", "docs/decisions/ADR-0001-baseline.md",
    ...["change.json", "baseline.md", "proposal.md", "design.md", "plan.md", "tasks.json", "check-contract.md",
    ...["cli", "core", "execution", "governance", "knowledge", "portability", "security", "verification"].map(x => "specs/" + x + "/delta.md")].map(x => FOUNDATION + x),
    ...["approval", "change", "config", "evidence", "mission", "task-graph"].map(x => "schemas/" + x + ".schema.json"),
  ];
  if (required.some(path => !paths.includes(path))) throw new Error("missing required review input");
  const change = record(json(FOUNDATION + "change.json"));
  if (manifest.changeId !== change.changeId || manifest.revision !== change.revision ||
      manifest.baseCommit !== change.baseCommit) throw new Error("manifest identity mismatch");
  const tasks = validateGraph(change, json(FOUNDATION + "tasks.json"));
  return { digest, tasks, boundFiles: paths.length };
}
