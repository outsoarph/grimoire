import { createHash } from "node:crypto";
import { constants, closeSync, fstatSync, lstatSync, openSync, readFileSync, realpathSync } from "node:fs";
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

function validateSchema(value: unknown, schema: unknown, label: string): void {
  const issues = validateAgainstSchema(value, schema);
  if (issues.length) throw new ArtifactValidationError(label + " is invalid: " + issues.join(" "));
}

function safeRelativePath(value: string, label: string): string {
  if (typeof value !== "string" || value === "" || value.includes("\\") || isAbsolute(value) || /^[A-Za-z]:/.test(value)) {
    throw new ArtifactValidationError(label + " must be a repository-relative POSIX path.");
  }
  const parts = value.split("/");
  if (!value || parts.some(part => part === "" || part === "." || part === "..")) {
    throw new ArtifactValidationError(label + " contains an unsafe path segment.");
  }
  return value;
}

function safePathList(value: unknown, label: string): string[] {
  if (!Array.isArray(value)) throw new ArtifactValidationError(label + " must be an array of paths.");
  return value.map(path => safeRelativePath(path as string, label));
}

function readProjectFile(root: string, path: string): Buffer {
  const project = realpathSync(root);
  const candidate = resolve(project, path);
  const rel = relative(project, candidate);
  if (rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) {
    throw new ArtifactValidationError("Artifact path escapes the project: " + path);
  }
  let current = project;
  const segments = path.split("/");
  let expected: { dev: bigint; ino: bigint; isFile(): boolean } | undefined;
  try {
    for (const [index, segment] of segments.entries()) {
      current = resolve(current, segment);
      const info = lstatSync(current, { bigint: true });
      if (info.isSymbolicLink()) throw new ArtifactValidationError("Artifact path contains a symbolic link: " + path);
      if (index < segments.length - 1 && !info.isDirectory()) {
        throw new ArtifactValidationError("Artifact path parent is not a directory: " + path);
      }
      if (index === segments.length - 1) expected = info;
    }
  } catch (error) {
    if (error instanceof ArtifactValidationError) throw error;
    throw new ArtifactValidationError("Required artifact is missing: " + path);
  }
  if (!expected?.isFile()) throw new ArtifactValidationError("Artifact is not a file: " + path);

  let fd: number | undefined;
  try {
    fd = openSync(candidate, constants.O_RDONLY | constants.O_NOFOLLOW);
    const before = fstatSync(fd, { bigint: true });
    if (!before.isFile() || before.dev !== expected.dev || before.ino !== expected.ino) {
      throw new ArtifactValidationError("Artifact changed while it was being opened: " + path);
    }
    const bytes = readFileSync(fd);
    const after = fstatSync(fd, { bigint: true });
    if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size ||
        before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs) {
      throw new ArtifactValidationError("Artifact changed while it was being read: " + path);
    }
    return bytes;
  } catch (error) {
    if (error instanceof ArtifactValidationError) throw error;
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ELOOP") {
      throw new ArtifactValidationError("Artifact path contains a symbolic link: " + path);
    }
    throw new ArtifactValidationError("Unable to read stable artifact snapshot: " + path);
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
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
    if (section === "REMOVED") validateRemovalMetadata(current.body, path, current.id);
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

function validateRemovalMetadata(lines: readonly string[], path: string, requirementId: string): void {
  const metadata = new Map<string, string>();
  for (const line of lines) {
    const match = /^\s*(?:[-*]\s+)?(?:\*\*)?(Reason|Expected old spec digest|Migration\/compatibility disposition):(?:\*\*)?\s*(.+?)\s*$/.exec(line);
    if (match) {
      if (metadata.has(match[1])) throw new ArtifactValidationError(path + ": " + requirementId + " repeats removal metadata " + match[1] + ".");
      metadata.set(match[1], match[2]);
    }
  }
  for (const label of ["Reason", "Expected old spec digest", "Migration/compatibility disposition"]) {
    if (!metadata.get(label)) throw new ArtifactValidationError(path + ": " + requirementId + " requires removal metadata: " + label + ".");
  }
  if (!/^sha256:[0-9a-f]{64}$/.test(metadata.get("Expected old spec digest")!)) {
    throw new ArtifactValidationError(path + ": " + requirementId + " requires a SHA-256 expected old spec digest.");
  }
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

function scopePattern(scope: string): RegExp {
  let source = "^";
  for (let index = 0; index < scope.length; index++) {
    const char = scope[index];
    if (char === "*" && scope[index + 1] === "*") {
      if (scope[index + 2] === "/") {
        source += "(?:.*/)?";
        index += 2;
      } else {
        source += ".*";
        index++;
      }
    } else if (char === "*") {
      source += "[^/]*";
    } else {
      source += char.replace(/[|\\{}()[\]^$+?.]/g, "\\$&");
    }
  }
  return new RegExp(source + "$" );
}

/** Return true only when a concrete repository path is covered by an approved write scope. */
export function matchesWriteScope(path: string, writePaths: readonly string[]): boolean {
  try {
    const candidate = safeRelativePath(path, "changed path");
    return writePaths.some(scope => scopePattern(normalizeScope(scope)).test(candidate));
  } catch {
    return false;
  }
}

function scopesOverlap(left: string, right: string): boolean {
  const leftPattern = left.includes("*");
  const rightPattern = right.includes("*");
  if (!leftPattern && !rightPattern) return left === right;
  if (leftPattern && !rightPattern) return scopePattern(left).test(right);
  if (!leftPattern && rightPattern) return scopePattern(right).test(left);
  const a = scopePrefix(left);
  const b = scopePrefix(right);
  if (!a || !b) return true;
  return a === b ||
    (b.endsWith("/") && a.startsWith(b)) ||
    (a.endsWith("/") && b.startsWith(a));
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

/** The check IDs must come from the caller's trusted, reviewed check registry. */
export function validateTaskGraph(
  rawChange: unknown,
  rawGraph: unknown,
  inventory: RequirementInventory,
  registeredCheckIds: ReadonlySet<string>,
  proposalMarkdown: string,
): Readonly<{ tasks: readonly Task[]; order: readonly string[] }> {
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
  const disposition = parseProposalDisposition(proposalMarkdown);
  if (tasks.length === 0) {
    const validSpike = change.kind === "spike" && disposition?.status === "no-implementation";
    const validCancellation = disposition?.status === "canceled";
    if (!validSpike && !validCancellation) {
      throw new ArtifactValidationError("An empty task graph requires a documented no-implementation spike or canceled draft.");
    }
  } else if (disposition) {
    throw new ArtifactValidationError("A no-implementation or canceled draft must not include implementation tasks.");
  }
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
    for (const checkId of task.checks) {
      if (!registeredCheckIds.has(checkId)) throw new ArtifactValidationError(task.id + " references unregistered check " + checkId + ".");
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

function parseProposalDisposition(markdown: string): Readonly<{ status: "no-implementation" | "canceled"; reason: string }> | undefined {
  const sections = [...markdown.matchAll(/^##\s+Disposition\s*$/gm)];
  if (sections.length > 1) throw new ArtifactValidationError("Proposal contains duplicate Disposition sections.");
  if (sections.length === 0) return undefined;
  const start = sections[0].index! + sections[0][0].length;
  const next = markdown.slice(start).search(/^##\s+/m);
  const body = markdown.slice(start, next < 0 ? markdown.length : start + next);
  const statusMatches = [...body.matchAll(/^\s*-\s+\*\*Status:\*\*\s*(no-implementation|canceled)\s*$/gm)];
  const reasonMatches = [...body.matchAll(/^\s*-\s+\*\*Reason:\*\*\s*(.+?)\s*$/gm)];
  if (statusMatches.length !== 1 || reasonMatches.length !== 1 || !reasonMatches[0][1].trim()) {
    throw new ArtifactValidationError("Proposal Disposition must include one supported Status and a nonempty Reason.");
  }
  return { status: statusMatches[0][1] as "no-implementation" | "canceled", reason: reasonMatches[0][1].trim() };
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
  const normalized = normativePaths.map(path => safeRelativePath(path, "digest path"));
  if (new Set(normalized).size !== normalized.length) throw new ArtifactValidationError("Digest input paths contain duplicates or collisions.");
  const paths = normalized.filter(path => !isGeneratedPath(path)).sort();
  const files = paths.map(path => {
    const bytes = readProjectFile(root, path);
    const text = bytes.toString("utf8");
    if (!Buffer.from(text, "utf8").equals(bytes)) throw new ArtifactValidationError("Digest input is not valid UTF-8: " + path);
    if (text.includes("\r")) throw new ArtifactValidationError("Digest input must use LF line endings: " + path);
    return { path: path.replaceAll("\\", "/"), sha256: createHash("sha256").update(bytes).digest("hex") };
  });
  const manifest = canonicalJson({ files });
  const hash = createHash("sha256");
  hash.update("grimoire:change-approval:v1\0", "utf8");
  hash.update(manifest, "utf8");
  return "sha256:" + hash.digest("hex");
}

function isGeneratedPath(path: string): boolean {
  return /(?:^|\/)tasks\.md$/.test(path) ||
    /(?:^|\/)(?:runs|receipts|evidence|external-mappings)\//.test(path) ||
    /(?:^|\/)run(?:s|-[^/]*)?\.json$/.test(path) ||
    /(?:^|\/)status(?:[.-][^/]*)?\.json$/.test(path) ||
    /(?:^|\/)approval(?:[-.]record)?\.json$/.test(path);
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    return "{" + Object.keys(record).sort().map(key => JSON.stringify(key) + ":" + canonicalJson(record[key])).join(",") + "}";
  }
  const encoded = JSON.stringify(value);
  if (encoded === undefined) throw new ArtifactValidationError("Digest manifest contains an unsupported value.");
  return encoded;
}

export type ChangeBundlePaths = Readonly<{
  change: string;
  proposal: string;
  baseline: string;
  taskGraph: string;
  design: string;
  plan: string;
  deltas: readonly string[];
  approvalInputs: Readonly<{
    constitution: string;
    standards: readonly string[];
    policies: readonly string[];
    configs: readonly string[];
  }>;
  /** IDs from the trusted check registry, never derived from task data. */
  registeredCheckIds: ReadonlySet<string>;
}>;

export function loadChange(root: string, paths: ChangeBundlePaths): ValidatedChange {
  const changePath = safeRelativePath(paths.change, "change manifest path");
  const proposalPath = safeRelativePath(paths.proposal, "proposal path");
  const baselinePath = safeRelativePath(paths.baseline, "baseline path");
  const graphPath = safeRelativePath(paths.taskGraph, "task graph path");
  const designPath = safeRelativePath(paths.design, "design path");
  const planPath = safeRelativePath(paths.plan, "plan path");
  const deltaPaths = safePathList(paths.deltas, "delta path");
  if (!paths.approvalInputs || typeof paths.approvalInputs !== "object" || Array.isArray(paths.approvalInputs)) {
    throw new ArtifactValidationError("Selected approval inputs must be supplied explicitly.");
  }
  const constitutionPath = safeRelativePath(paths.approvalInputs.constitution, "constitution path");
  const standardPaths = safePathList(paths.approvalInputs.standards, "standard path");
  const policyPaths = safePathList(paths.approvalInputs.policies, "policy path");
  const configPaths = safePathList(paths.approvalInputs.configs, "config path");
  if (standardPaths.length === 0 || policyPaths.length === 0 || configPaths.length === 0) {
    throw new ArtifactValidationError("At least one selected standard, policy, and config file must be approval-bound.");
  }
  if (!paths.registeredCheckIds || typeof paths.registeredCheckIds.has !== "function") {
    throw new ArtifactValidationError("A trusted check registry must be supplied to validate the task graph.");
  }
  const change = object(readJson(root, changePath), "change manifest");
  const graph = object(readJson(root, graphPath), "task graph");
  const proposal = readProjectFile(root, proposalPath).toString("utf8");
  const baseline = readProjectFile(root, baselinePath).toString("utf8");
  const deltas = deltaPaths.map(path => ({ path, markdown: readProjectFile(root, path).toString("utf8") }));
  const requirements = buildRequirementInventory(baseline, deltas);
  const validated = validateTaskGraph(change, graph, requirements, paths.registeredCheckIds, proposal);
  const boundPaths = [changePath, proposalPath, baselinePath, graphPath, designPath, planPath, ...deltaPaths, constitutionPath, ...standardPaths, ...policyPaths, ...configPaths];
  if (boundPaths.some(isGeneratedPath)) throw new ArtifactValidationError("Generated views and run metadata cannot be approval-bound inputs.");
  if (new Set(boundPaths).size !== boundPaths.length) throw new ArtifactValidationError("Approval-bound input paths contain duplicates or collisions.");
  const digest = computeChangeDigest(root, boundPaths);
  return { change, tasks: validated.tasks, taskOrder: validated.order, requirements, digest, boundFiles: [...boundPaths].sort() };
}
