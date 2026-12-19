import { createHash } from "node:crypto";
import { readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { validateAgainstSchema } from "./schema.ts";

type JsonObject = Record<string, unknown>;

export class ArtifactValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ArtifactValidationError";
  }
}

export type Requirement = Readonly<{
  id: string;
  title: string;
  body: string;
  scenarios: readonly string[];
}>;

export type RequirementInventory = ReadonlyMap<string, Requirement>;

export type Task = Readonly<{
  id: string;
  title: string;
  objective: string;
  requirementIds: readonly string[];
  dependsOn: readonly string[];
  writePaths: readonly string[];
  risk: string;
  checks: readonly string[];
  acceptance: readonly Readonly<{ criterionId: string; description: string; evidenceType: string }>[];
}>;

export type ValidatedChange = Readonly<{
  change: JsonObject;
  tasks: readonly Task[];
  taskOrder: readonly string[];
  requirements: RequirementInventory;
  digest: string;
  boundFiles: readonly string[];
}>;

const changeSchema = new URL("../../../schemas/change.schema.json", import.meta.url);
const taskGraphSchema = new URL("../../../schemas/task-graph.schema.json", import.meta.url);
const CHANGE_SCHEMA = JSON.parse(readFileSync(changeSchema, "utf8")) as unknown;
const TASK_GRAPH_SCHEMA = JSON.parse(readFileSync(taskGraphSchema, "utf8")) as unknown;
const ID_PATTERN = /^REQ-[A-Z0-9]+-[0-9]{3,}$/;
const SCENARIO_PATTERN = /^S-[A-Z0-9][A-Z0-9-]*$/;

function object(value: unknown, label: string): JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new ArtifactValidationError(label + " must be an object.");
  }
  return value as JsonObject;
}

function array(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new ArtifactValidationError(label + " must be an array.");
  return value;
}

function string(value: unknown, label: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new ArtifactValidationError(label + " must be a nonempty string.");
  }
  return value;
}

function validateSchema(value: unknown, schema: unknown, label: string): void {
  const issues = validateAgainstSchema(value, schema);
  if (issues.length) throw new ArtifactValidationError(label + " is invalid: " + issues.join(" "));
}

function safeRelativePath(value: string, label: string): string {
  if (value.includes("\\") || isAbsolute(value) || /^[A-Za-z]:/.test(value)) {
    throw new ArtifactValidationError(label + " must be a repository-relative POSIX path.");
  }
  const parts = value.split("/");
  if (!value || parts.some(part => part === "" || part === "." || part === "..")) {
    throw new ArtifactValidationError(label + " contains an unsafe path segment.");
  }
  return value;
}

function readProjectFile(root: string, path: string): Buffer {
  const project = realpathSync(root);
  const candidate = resolve(project, path);
  const rel = relative(project, candidate);
  if (rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) {
    throw new ArtifactValidationError("Artifact path escapes the project: " + path);
  }
  let actual: string;
  try {
    actual = realpathSync(candidate);
  } catch {
    throw new ArtifactValidationError("Required artifact is missing: " + path);
  }
  const realRel = relative(project, actual);
  if (realRel === ".." || realRel.startsWith(".." + sep) || isAbsolute(realRel)) {
    throw new ArtifactValidationError("Artifact symlink escapes the project: " + path);
  }
  if (!statSync(actual).isFile()) throw new ArtifactValidationError("Artifact is not a file: " + path);
  return readFileSync(actual);
}

function readJson(root: string, path: string): unknown {
  try {
    return JSON.parse(readProjectFile(root, path).toString("utf8")) as unknown;
  } catch (error) {
    if (error instanceof ArtifactValidationError) throw error;
    throw new ArtifactValidationError("Invalid JSON in " + path + ": " + (error as Error).message);
  }
}

function parseRequirementBlocks(markdown: string, path: string, baseline = false): Map<string, Requirement> {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const requirements = new Map<string, Requirement>();
  let section = "";
  let current: { id: string; title: string; body: string[]; scenarios: string[]; scenarioRefs: string[] } | undefined;
  const finish = (): void => {
    if (!current) return;
    const requirement = {
      id: current.id,
      title: current.title,
      body: current.body.join("\n").trim(),
      scenarios: current.scenarios,
    };
    if (!requirement.body && section !== "REMOVED") {
      throw new ArtifactValidationError(path + ": " + current.id + " has no requirement text.");
    }
    for (const reference of current.scenarioRefs) {
      if (!requirement.scenarios.some(item => item.startsWith(reference + ":"))) {
        throw new ArtifactValidationError(path + ": " + current.id + " references missing scenario " + reference + ".");
      }
    }
    if (section !== "REMOVED" && requirement.scenarios.length === 0) {
      throw new ArtifactValidationError(path + ": " + current.id + " has no scenarios.");
    }
    if (requirements.has(current.id)) throw new ArtifactValidationError(path + ": duplicate requirement ID " + current.id + ".");
    requirements.set(current.id, requirement);
    current = undefined;
  };

  for (const line of lines) {
    const sectionMatch = /^##\s+(ADDED|MODIFIED|REMOVED) Requirements\s*$/.exec(line);
    if (sectionMatch) {
      finish();
      section = sectionMatch[1];
      continue;
    }
    if (baseline && /^##\s+Requirements\s*$/.test(line)) {
      finish();
      section = "BASELINE";
      continue;
    }
    if (/^##\s+/.test(line)) {
      finish();
      section = "";
      continue;
    }
    const heading = /^###\s+(REQ-[A-Z0-9]+-[0-9]{3,})\s+[—–-]\s+(.+?)\s*$/.exec(line);
    if (heading) {
      finish();
      if (!section) throw new ArtifactValidationError(path + ": requirement appears outside a supported requirement section.");
      current = { id: heading[1], title: heading[2], body: [], scenarios: [], scenarioRefs: [] };
      continue;
    }
    if (/^###\s+REQ-/.test(line)) {
      throw new ArtifactValidationError(path + ": malformed requirement heading: " + line.trim());
    }
    if (current) {
      const scenario = /^\s*-\s+\*\*Scenario\s+(S-[A-Z0-9][A-Z0-9-]*)\s*:\*\*\s*(.+?)\s*$/.exec(line);
      if (scenario) {
        if (!SCENARIO_PATTERN.test(scenario[1])) throw new ArtifactValidationError(path + ": invalid scenario ID " + scenario[1] + ".");
        if (current.scenarios.some(item => item.startsWith(scenario[1] + ":"))) {
          throw new ArtifactValidationError(path + ": duplicate scenario ID " + scenario[1] + " in " + current.id + ".");
        }
        current.scenarios.push(scenario[1] + ": " + scenario[2]);
      } else {
        const ref = /\b(?:scenario|scenarioId)\s*[:#]?\s*(S-[A-Z0-9][A-Z0-9-]*)\b/gi;
        for (const match of line.matchAll(ref)) {
          current.scenarioRefs.push(match[1]);
        }
        if (!/^\s*<!--/.test(line)) current.body.push(line);
      }
    }
  }
  finish();
  return requirements;
}

export function parseDelta(markdown: string, path = "delta.md"): Readonly<{ operations: ReadonlyMap<string, RequirementInventory> }> {
  const sections = [...markdown.matchAll(/^##\s+(ADDED|MODIFIED|REMOVED) Requirements\s*$/gm)].map(match => match[1]);
  if (sections.length === 0) throw new ArtifactValidationError(path + ": expected an ADDED, MODIFIED, or REMOVED Requirements section.");
  if (new Set(sections).size !== sections.length) throw new ArtifactValidationError(path + ": each requirement section may appear only once.");
  const operations = new Map<string, RequirementInventory>();
  for (let index = 0; index < sections.length; index++) {
    const section = sections[index];
    const sectionStart = markdown.indexOf("## " + section + " Requirements");
    const nextStart = index + 1 < sections.length
      ? markdown.indexOf("## " + sections[index + 1] + " Requirements", sectionStart + 1)
      : markdown.length;
    const isolated = parseRequirementBlocks(markdown.slice(sectionStart, nextStart), path);
    if (isolated.size === 0) throw new ArtifactValidationError(path + ": " + section + " Requirements section is empty.");
    operations.set(section, isolated);
  }
  return { operations };
}

export function buildRequirementInventory(
  baselineMarkdown: string,
  deltas: readonly Readonly<{ path: string; markdown: string }>[],
): RequirementInventory {
  const inventory = parseRequirementBlocks(baselineMarkdown, "baseline.md", true);
  for (const { path, markdown } of [...deltas].sort((a, b) => a.path.localeCompare(b.path))) {
    const parsed = parseDelta(markdown, path);
    for (const [kind, requirements] of parsed.operations) {
      for (const [id, requirement] of requirements) {
        if (!ID_PATTERN.test(id)) throw new ArtifactValidationError(path + ": invalid requirement ID " + id + ".");
        if (kind === "ADDED") {
          if (inventory.has(id)) throw new ArtifactValidationError(path + ": ADDED requirement already exists in baseline or another delta: " + id + ".");
          inventory.set(id, requirement);
        } else if (kind === "MODIFIED") {
          if (!inventory.has(id)) throw new ArtifactValidationError(path + ": cannot modify unknown requirement " + id + ".");
          inventory.set(id, requirement);
        } else {
          if (!inventory.has(id)) throw new ArtifactValidationError(path + ": cannot remove unknown requirement " + id + ".");
          inventory.delete(id);
        }
      }
    }
  }
  return new Map([...inventory.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

function normalizeScope(value: string): string {
  const path = safeRelativePath(value, "write scope");
  if (/[{}\[\]!?]/.test(path)) throw new ArtifactValidationError("Unsupported glob syntax in write scope: " + value);
  return path;
}

function scopePrefix(scope: string): string {
  const wildcard = scope.search(/[\*]/);
  if (wildcard < 0) return scope;
  const prefix = scope.slice(0, wildcard);
  const slash = prefix.lastIndexOf("/");
  return slash < 0 ? "" : prefix.slice(0, slash + 1);
}

function scopesOverlap(left: string, right: string): boolean {
  const a = scopePrefix(left);
  const b = scopePrefix(right);
  if (!a || !b) return true;
  return a === b || a.startsWith(b) || b.startsWith(a);
}

function isAncestor(taskId: string, possibleAncestor: string, dependencies: Map<string, string[]>): boolean {
  const pending = [...(dependencies.get(taskId) ?? [])];
  const seen = new Set<string>();
  while (pending.length) {
    const current = pending.pop()!;
    if (current === possibleAncestor) return true;
    if (!seen.has(current)) {
      seen.add(current);
      pending.push(...(dependencies.get(current) ?? []));
    }
  }
  return false;
}

export function validateTaskGraph(rawChange: unknown, rawGraph: unknown, inventory: RequirementInventory): Readonly<{ tasks: readonly Task[]; order: readonly string[] }> {
  const change = object(rawChange, "change");
  const graph = object(rawGraph, "task graph");
  validateSchema(change, CHANGE_SCHEMA, "change");
  validateSchema(graph, TASK_GRAPH_SCHEMA, "task graph");
  if (graph.changeId !== change.changeId || graph.revision !== change.revision) {
    throw new ArtifactValidationError("Task graph identity does not match the change manifest.");
  }
  const tasks = array(graph.tasks, "task graph.tasks").map((item, index) => {
    const task = object(item, "task graph.tasks[" + index + "]");
    return task as unknown as Task;
  });
  const byId = new Map<string, Task>();
  const acceptance = new Set<string>();
  for (const task of tasks) {
    if (byId.has(task.id)) throw new ArtifactValidationError("Duplicate task ID " + task.id + ".");
    byId.set(task.id, task);
    const localAcceptance = new Set<string>();
    for (const criterion of task.acceptance) {
      if (localAcceptance.has(criterion.criterionId) || acceptance.has(criterion.criterionId)) {
        throw new ArtifactValidationError("Duplicate acceptance criterion ID " + criterion.criterionId + ".");
      }
      localAcceptance.add(criterion.criterionId);
      acceptance.add(criterion.criterionId);
    }
    for (const id of task.requirementIds) {
      if (!inventory.has(id)) throw new ArtifactValidationError(task.id + " references unknown requirement " + id + ".");
    }
    for (const path of task.writePaths) normalizeScope(path);
  }
  const dependencies = new Map<string, string[]>();
  for (const task of tasks) {
    if (task.dependsOn.includes(task.id)) throw new ArtifactValidationError(task.id + " cannot depend on itself.");
    for (const dependency of task.dependsOn) {
      if (!byId.has(dependency)) throw new ArtifactValidationError(task.id + " depends on unknown task " + dependency + ".");
    }
    dependencies.set(task.id, [...task.dependsOn]);
  }

  const indegree = new Map(tasks.map(task => [task.id, task.dependsOn.length]));
  const dependents = new Map(tasks.map(task => [task.id, [] as string[]]));
  for (const task of tasks) for (const dependency of task.dependsOn) dependents.get(dependency)!.push(task.id);
  const ready = [...indegree].filter(([, count]) => count === 0).map(([id]) => id).sort();
  const order: string[] = [];
  while (ready.length) {
    const id = ready.shift()!;
    order.push(id);
    for (const dependent of dependents.get(id)!.sort()) {
      const next = indegree.get(dependent)! - 1;
      indegree.set(dependent, next);
      if (next === 0) {
        ready.push(dependent);
        ready.sort();
      }
    }
  }
  if (order.length !== tasks.length) throw new ArtifactValidationError("Task dependencies contain a cycle.");

  for (let i = 0; i < tasks.length; i++) {
    for (let j = i + 1; j < tasks.length; j++) {
      const left = tasks[i];
      const right = tasks[j];
      const overlap = left.writePaths.some(a => right.writePaths.some(b => scopesOverlap(normalizeScope(a), normalizeScope(b))));
      if (overlap && !isAncestor(left.id, right.id, dependencies) && !isAncestor(right.id, left.id, dependencies)) {
        throw new ArtifactValidationError("Tasks " + left.id + " and " + right.id + " have overlapping unordered write scopes.");
      }
    }
  }
  return { tasks: [...tasks].sort((a, b) => a.id.localeCompare(b.id)), order };
}

export function generateTaskView(change: JsonObject, tasks: readonly Task[], order: readonly string[]): string {
  const byId = new Map(tasks.map(task => [task.id, task]));
  const sections = order.map(id => {
    const task = byId.get(id)!;
    return [
      "## " + task.id + " — " + task.title,
      "",
      task.objective,
      "",
      "- Requirements: " + [...task.requirementIds].sort().join(", "),
      "- Dependencies: " + (task.dependsOn.length ? [...task.dependsOn].sort().join(", ") : "None"),
      "- Risk: " + task.risk,
      "- Write scope: " + (task.writePaths.length ? task.writePaths.map(path => "`" + path + "`").join(", ") : "None"),
      "- Checks: " + [...task.checks].sort().join(", "),
      "",
      "Acceptance:",
      ...task.acceptance.map(item => "- " + item.criterionId + ": " + item.description + " (" + item.evidenceType + ")"),
    ].join("\n");
  });
  return "# Generated task review view\n\nChange: `" + String(change.changeId) + "` · Revision " + String(change.revision) +
    "\n\n> Derived from tasks.json. This view is not approval or execution authority; readiness is derived from validated scope, policy, approved refs and prerequisite evidence.\n\n" + sections.join("\n\n");
}

export function computeChangeDigest(root: string, normativePaths: readonly string[]): string {
  const paths = [...new Set(normativePaths.map(path => safeRelativePath(path, "digest path")))]
    .filter(path => !/(?:^|\/)tasks\.md$/.test(path) && !/(?:^|\/)(?:runs|receipts)\//.test(path))
    .sort();
  const hash = createHash("sha256");
  for (const path of paths) {
    const bytes = readProjectFile(root, path);
    hash.update(path, "utf8");
    hash.update("\0");
    hash.update(String(bytes.length), "utf8");
    hash.update("\0");
    hash.update(bytes);
    hash.update("\0");
  }
  return "sha256:" + hash.digest("hex");
}

export type ChangeBundlePaths = Readonly<{
  change: string;
  baseline: string;
  taskGraph: string;
  deltas: readonly string[];
  normativeFiles?: readonly string[];
}>;

export function loadChange(root: string, paths: ChangeBundlePaths): ValidatedChange {
  const changePath = safeRelativePath(paths.change, "change manifest path");
  const baselinePath = safeRelativePath(paths.baseline, "baseline path");
  const graphPath = safeRelativePath(paths.taskGraph, "task graph path");
  const deltaPaths = paths.deltas.map(path => safeRelativePath(path, "delta path"));
  const change = object(readJson(root, changePath), "change manifest");
  const graph = object(readJson(root, graphPath), "task graph");
  const baseline = readProjectFile(root, baselinePath).toString("utf8");
  const deltas = deltaPaths.map(path => ({ path, markdown: readProjectFile(root, path).toString("utf8") }));
  const requirements = buildRequirementInventory(baseline, deltas);
  const validated = validateTaskGraph(change, graph, requirements);
  const normativeFiles = paths.normativeFiles ?? [changePath, baselinePath, graphPath, ...deltaPaths];
  const digest = computeChangeDigest(root, normativeFiles);
  return { change, tasks: validated.tasks, taskOrder: validated.order, requirements, digest, boundFiles: [...new Set(normativeFiles)].sort() };
}
