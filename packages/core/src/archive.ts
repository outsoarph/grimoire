import { createHash, randomUUID } from "node:crypto";
import {
  closeSync,
  constants,
  fstatSync,
  fsyncSync,
  linkSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { evaluateScopeApproval, type ApprovalEvaluationContext } from "./approval.ts";
import {
  buildRequirementInventory,
  loadChange,
  matchesWriteScope,
  type ChangeBundlePaths,
  type Requirement,
  type Task,
} from "./artifacts.ts";
import type { VerificationReport } from "./verification.ts";

const FULL_SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const DIGEST = /^sha256:[0-9a-f]{64}$/;

export class ArchiveValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ArchiveValidationError";
  }
}

export interface ArchiveBaseSnapshot {
  path: string;
  commit: string;
  /** null means the approved base did not contain this capability file. */
  content: string | null;
}

export interface ArchiveSpecTarget {
  capability: string;
  path: string;
  deltaPaths: readonly string[];
  baseSnapshot: ArchiveBaseSnapshot;
}

export interface ArchivePlanRequest {
  root: string;
  paths: ChangeBundlePaths;
  acceptanceRecord: unknown;
  /** Must come from the trusted approval and Git adapters. */
  acceptanceContext: ApprovalEvaluationContext;
  verificationReports: readonly VerificationReport[];
  archiveDirectory: string;
  specTargets: readonly ArchiveSpecTarget[];
}

export interface ArchivePlanWrite {
  path: string;
  kind: "specification" | "archive-artifact";
  /** Hash of the exact file state expected immediately before apply; null means absent. */
  expectedSha256: string | null;
  contentSha256: string;
  content: string;
}

export interface ArchivePlan {
  schemaVersion: 1;
  changeId: string;
  approvalDigest: string;
  baseCommit: string;
  evaluatedRef: string;
  writes: readonly ArchivePlanWrite[];
  unchangedPaths: readonly string[];
  integrationFiles: readonly string[];
}

export interface ArchiveApplyResult {
  applied: string[];
  unchanged: string[];
}

interface FileSnapshot {
  content: Buffer;
  mode: number;
}

function fail(code: string, message: string): never {
  throw new ArchiveValidationError(code + ": " + message);
}

function sha256(content: string | Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}

function safeRelativePath(path: string, label: string): string {
  if (typeof path !== "string" || path.length === 0 || path.includes("\\") || isAbsolute(path) || /^[A-Za-z]:/.test(path)) {
    fail("ARCHIVE_PATH_INVALID", label + " must be a repository-relative POSIX path.");
  }
  const parts = path.split("/");
  if (parts.some(part => part === "" || part === "." || part === "..") || path.includes("\0")) {
    fail("ARCHIVE_PATH_INVALID", label + " contains an unsafe path segment.");
  }
  return path;
}

function readOptionalFile(root: string, path: string): FileSnapshot | null {
  const safePath = safeRelativePath(path, "Archive file path");
  let project: string;
  try {
    project = resolve(root);
    const rootInfo = lstatSync(project);
    if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) fail("ARCHIVE_ROOT_INVALID", "The project root must be a real directory.");
  } catch (error) {
    if (error instanceof ArchiveValidationError) throw error;
    fail("ARCHIVE_ROOT_INVALID", "The project root is unavailable.");
  }
  const candidate = resolve(project, safePath);
  const rel = relative(project, candidate);
  if (rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) fail("ARCHIVE_PATH_INVALID", "Archive file escapes the project: " + path);

  let current = project;
  let expected: ReturnType<typeof lstatSync> | undefined;
  const segments = safePath.split("/");
  try {
    for (const [index, segment] of segments.entries()) {
      current = resolve(current, segment);
      let info: ReturnType<typeof lstatSync>;
      try {
        info = lstatSync(current);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
      if (info.isSymbolicLink()) fail("ARCHIVE_PATH_INVALID", "Archive path contains a symbolic link: " + path);
      if (index < segments.length - 1 && !info.isDirectory()) fail("ARCHIVE_PATH_INVALID", "Archive path parent is not a directory: " + path);
      if (index === segments.length - 1) expected = info;
    }
  } catch (error) {
    if (error instanceof ArchiveValidationError) throw error;
    fail("ARCHIVE_PATH_READ_FAILED", "Unable to inspect archive path: " + path);
  }
  if (!expected?.isFile()) fail("ARCHIVE_PATH_INVALID", "Archive destination is not a regular file: " + path);

  let fd: number | undefined;
  try {
    fd = openSync(candidate, constants.O_RDONLY | constants.O_NOFOLLOW);
    const before = fstatSync(fd, { bigint: true });
    if (!before.isFile() || before.dev !== BigInt(expected.dev) || before.ino !== BigInt(expected.ino)) {
      fail("ARCHIVE_PATH_CHANGED", "Archive file changed while it was opened: " + path);
    }
    const content = readFileSync(fd);
    const after = fstatSync(fd, { bigint: true });
    if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size ||
        before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs) {
      fail("ARCHIVE_PATH_CHANGED", "Archive file changed while it was read: " + path);
    }
    return { content, mode: Number(before.mode & 0o777n) };
  } catch (error) {
    if (error instanceof ArchiveValidationError) throw error;
    fail("ARCHIVE_PATH_READ_FAILED", "Unable to read archive file: " + path);
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

function readRequiredText(root: string, path: string): string {
  const file = readOptionalFile(root, path);
  if (!file) fail("ARCHIVE_INPUT_MISSING", "Required archive input is missing: " + path);
  return file.content.toString("utf8");
}

function sameRequirement(left: Requirement, right: Requirement): boolean {
  return left.id === right.id && left.title === right.title && left.body === right.body &&
    JSON.stringify(left.scenarios) === JSON.stringify(right.scenarios);
}

interface RequirementSpan {
  id: string;
  start: number;
  end: number;
}

interface RequirementSection {
  start: number;
  end: number;
  spans: RequirementSpan[];
}

function requirementSection(lines: readonly string[], label: string): RequirementSection {
  const sectionHeaders = lines.flatMap((line, index) => /^##\s+Requirements\s*$/.test(line.trim()) ? [index] : []);
  if (sectionHeaders.length !== 1) fail("ARCHIVE_SPEC_INVALID", label + " must have exactly one '## Requirements' section.");
  const start = sectionHeaders[0];
  const end = lines.findIndex((line, index) => index > start && /^##\s+/.test(line));
  const sectionEnd = end < 0 ? lines.length : end;
  const headings: Array<{ id: string; line: number }> = [];
  for (let index = start + 1; index < sectionEnd; index += 1) {
    const match = /^###\s+(REQ-[A-Z0-9]+-[0-9]{3,})\s+[—–-]\s+.+?\s*$/.exec(lines[index]);
    if (match) headings.push({ id: match[1], line: index });
  }
  return {
    start,
    end: sectionEnd,
    spans: headings.map((heading, index) => ({
      id: heading.id,
      start: heading.line,
      end: headings[index + 1]?.line ?? sectionEnd,
    })),
  };
}

interface DeltaRequirementBlock {
  kind: "ADDED" | "MODIFIED" | "REMOVED";
  lines: string[];
}

function deltaRequirementBlocks(markdown: string, path: string): Map<string, DeltaRequirementBlock> {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const spans = new Map<string, DeltaRequirementBlock>();
  const sectionHeaders = lines.flatMap((line, index) => /^##\s+(?:ADDED|MODIFIED|REMOVED) Requirements\s*$/.test(line) ? [index] : []);
  for (let sectionIndex = 0; sectionIndex < sectionHeaders.length; sectionIndex += 1) {
    const sectionStart = sectionHeaders[sectionIndex];
    const nextSectionStart = sectionHeaders[sectionIndex + 1];
    const nextHeading = lines.findIndex((line, index) => index > sectionStart && /^##\s+/.test(line));
    const sectionEnd = nextSectionStart ?? (nextHeading < 0 ? lines.length : nextHeading);
    const sectionMatch = /^##\s+(ADDED|MODIFIED|REMOVED) Requirements\s*$/.exec(lines[sectionStart]);
    if (!sectionMatch) fail("ARCHIVE_DELTA_INVALID", path + " contains an invalid requirement section.");
    const kind = sectionMatch[1] as DeltaRequirementBlock["kind"];
    const headings: Array<{ id: string; line: number }> = [];
    for (let index = sectionStart + 1; index < sectionEnd; index += 1) {
      const match = /^###\s+(REQ-[A-Z0-9]+-[0-9]{3,})\s+[—–-]\s+.+?\s*$/.exec(lines[index]);
      if (match) headings.push({ id: match[1], line: index });
    }
    for (let index = 0; index < headings.length; index += 1) {
      const heading = headings[index];
      if (spans.has(heading.id)) fail("ARCHIVE_DELTA_INVALID", path + " contains more than one operation for " + heading.id + ".");
      const blockEnd = headings[index + 1]?.line ?? sectionEnd;
      spans.set(heading.id, { kind, lines: lines.slice(heading.line, blockEnd) });
    }
  }
  return spans;
}

function applyDeltaToSpec(baseContent: string | null, deltas: readonly Readonly<{ path: string; markdown: string }>[], capability: string): string {
  const initial = baseContent ?? "# " + capability + " specification\n\n## Requirements\n";
  const resultingInventory = buildRequirementInventory(initial, deltas);
  const baseInventory = buildRequirementInventory(initial, []);
  const capPrefix = "REQ-" + capability.toUpperCase() + "-";
  const finalOperations = new Map<string, DeltaRequirementBlock>();
  const orderedDeltas = [...deltas].sort((left, right) => left.path.localeCompare(right.path));
  for (const { path, markdown } of orderedDeltas) {
    const blocks = deltaRequirementBlocks(markdown, path);
    for (const [id, block] of blocks) {
      if (!id.startsWith(capPrefix)) fail("ARCHIVE_CAPABILITY_MISMATCH", path + " contains " + id + " outside capability " + capability + ".");
      if (finalOperations.has(id)) fail("ARCHIVE_DELTA_INVALID", "Multiple deltas update " + id + ".");
      finalOperations.set(id, block);
    }
  }

  if (baseContent === null && baseInventory.size > 0) fail("ARCHIVE_BASE_INVALID", "An absent baseline cannot contain requirements.");
  const lines = initial.replace(/\r\n/g, "\n").split("\n");
  const section = requirementSection(lines, capability + " baseline");
  const allChanges: Array<{ start: number; end: number; lines: string[] }> = [];
  const spansById = new Map(section.spans.map(span => [span.id, span]));

  for (const [id, operation] of finalOperations) {
    const existing = spansById.get(id);
    if (operation.kind === "ADDED") {
      if (existing) fail("ARCHIVE_DELTA_CONFLICT", "ADDED requirement already exists in " + capability + ": " + id + ".");
      continue;
    }
    if (!existing) fail("ARCHIVE_DELTA_CONFLICT", operation.kind + " requirement is missing from " + capability + ": " + id + ".");
    allChanges.push({ start: existing.start, end: existing.end, lines: operation.kind === "REMOVED" ? [] : operation.lines });
  }
  const additions = [...finalOperations.entries()]
    .filter(([, operation]) => operation.kind === "ADDED")
    .sort(([left], [right]) => left.localeCompare(right))
    .flatMap(([, operation]) => operation.lines);
  if (additions.length > 0) allChanges.push({ start: section.end, end: section.end, lines: additions });

  allChanges.sort((left, right) => right.start - left.start);
  for (const change of allChanges) {
    const insertion = [...change.lines];
    if (insertion.length > 0 && change.start > 0 && lines[change.start - 1] !== "") insertion.unshift("");
    lines.splice(change.start, change.end - change.start, ...insertion);
  }
  const result = lines.join("\n");
  const appliedInventory = buildRequirementInventory(result, []);
  if (appliedInventory.size !== resultingInventory.size) fail("ARCHIVE_RESULT_INVALID", "Applying the delta did not produce the validated requirement inventory.");
  for (const [id, requirement] of resultingInventory) {
    const applied = appliedInventory.get(id);
    if (!applied || !sameRequirement(applied, requirement)) fail("ARCHIVE_RESULT_INVALID", "Applying the delta changed requirement content unexpectedly: " + id + ".");
  }
  return result;
}

function validateReport(report: VerificationReport, task: Task, expected: {
  changeId: string;
  digest: string;
  baseCommit: string;
  evaluatedRef: string;
}, trustedCheckDefinitions: ReadonlyMap<string, unknown>, authorizedReviewers: ReadonlySet<string>): void {
  if (typeof report !== "object" || report === null) fail("ARCHIVE_EVIDENCE_INVALID", "Verification report must be an object for task " + task.id + ".");
  const reference = [task.id, typeof report.runId === "string" ? report.runId : "unknown-run"].join("/");
  const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
  if (!Array.isArray(report.checks) || !report.checks.every(check => isObject(check) &&
      typeof check.checkId === "string" && Number.isSafeInteger(check.step) &&
      typeof check.status === "string" && typeof check.runId === "string") ||
      !Array.isArray(report.redactedLogs) || !Array.isArray(report.acceptanceCriteria) ||
      !Array.isArray(report.acceptanceEvidence) || !Array.isArray(report.changedPaths) ||
      !Array.isArray(report.writePaths) || !Array.isArray(report.outOfScopePaths) || !Array.isArray(report.blockers) ||
      !report.redactedLogs.every(isObject) || !report.acceptanceCriteria.every(item => isObject(item) &&
        typeof item.criterionId === "string" && typeof item.evidenceType === "string") ||
      !report.acceptanceEvidence.every(isObject) || !report.changedPaths.every(path => typeof path === "string") ||
      !report.writePaths.every(path => typeof path === "string") || !report.outOfScopePaths.every(path => typeof path === "string") ||
      !Array.isArray(report.blockers) || !report.blockers.every(isObject) ||
      !isObject(report.humanAcceptance) || typeof report.runId !== "string" || report.runId.length === 0 ||
      report.schemaVersion !== 1 || report.changeId !== expected.changeId || report.taskId !== task.id ||
      report.approvalDigest !== expected.digest || report.baseCommit !== expected.baseCommit ||
      report.reviewedRef !== expected.evaluatedRef || report.evaluatedRef !== expected.evaluatedRef) {
    fail("ARCHIVE_EVIDENCE_STALE", "Verification report is not bound to the accepted scope and current ref: " + reference + ".");
  }
  if (report.automatedStatus !== "passed" || !report.readyForHumanReview || report.blockers.length !== 0 ||
      report.humanAcceptance.status !== "pending" || report.humanAcceptance.evaluatedRef !== expected.evaluatedRef ||
      !report.evaluatedTreeClean || !report.scopeDiffVerified || !report.verificationDeadlineMet ||
      !report.testFirstEvidence || !report.testFirstEvidenceValidated) {
    fail("ARCHIVE_EVIDENCE_INVALID", "Verification report does not contain complete passing evidence: " + reference + ".");
  }
  if (report.testFirstEvidence?.kind === "test-first") {
    if (!FULL_SHA.test(report.testFirstEvidence.testCommit) || !FULL_SHA.test(report.testFirstEvidence.implementationCommit) ||
        typeof report.testFirstEvidence.testPath !== "string" || typeof report.testFirstEvidence.implementationPath !== "string" ||
        !matchesWriteScope(report.testFirstEvidence.testPath, task.writePaths) ||
        !matchesWriteScope(report.testFirstEvidence.implementationPath, task.writePaths)) {
      fail("ARCHIVE_EVIDENCE_INVALID", "Test-first evidence is outside the approved task scope: " + reference + ".");
    }
  } else if (report.testFirstEvidence?.kind === "reviewed-exception") {
    if (typeof report.testFirstEvidence.reviewer !== "string" || !authorizedReviewers.has(report.testFirstEvidence.reviewer) ||
        typeof report.testFirstEvidence.reason !== "string" || report.testFirstEvidence.reason.trim().length < 10 ||
        typeof report.testFirstEvidence.reviewRef !== "string" || report.testFirstEvidence.reviewRef.trim().length < 8) {
      fail("ARCHIVE_EVIDENCE_INVALID", "Reviewed test-first exception is invalid or unauthorized: " + reference + ".");
    }
  } else {
    fail("ARCHIVE_EVIDENCE_INVALID", "Verification report has no supported test-first evidence: " + reference + ".");
  }
  const declaredWrites = [...new Set(task.writePaths)].sort();
  if (JSON.stringify([...new Set(report.writePaths)].sort()) !== JSON.stringify(declaredWrites) ||
      report.outOfScopePaths.length > 0 || report.changedPaths.some(path => !matchesWriteScope(path, task.writePaths))) {
    fail("ARCHIVE_SCOPE_INVALID", "Verification report does not match the approved write scope: " + reference + ".");
  }
  const logsByRef = new Map<string, VerificationReport["redactedLogs"][number]>();
  for (const log of report.redactedLogs) {
    if (typeof log.ref !== "string" || !DIGEST.test(log.ref) || log.redacted !== true || typeof log.content !== "string" ||
        "sha256:" + sha256(log.content) !== log.ref ||
        /(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\bBearer[ \t]+(?!\[REDACTED\])\S+|(?:api[_-]?key|access[_-]?token|password|secret)[ \t]*[:=][ \t]*(?!\[REDACTED\])["']?[^\s"',;]+)/i.test(log.content.replace(/\[REDACTED(?: [A-Z]+)*\]/g, ""))) {
      fail("ARCHIVE_LOG_INVALID", "Verification report contains invalid or unredacted log evidence: " + reference + ".");
    }
    if (logsByRef.has(log.ref)) fail("ARCHIVE_LOG_INVALID", "Verification report contains duplicate log references: " + reference + ".");
    logsByRef.set(log.ref, log);
  }
  if (report.checks.some(check => !task.checks.includes(check.checkId))) {
    fail("ARCHIVE_CHECKS_INCOMPLETE", "Verification report contains a check outside task " + task.id + "'s registry.");
  }
  for (const checkId of task.checks) {
    const rawDefinition = trustedCheckDefinitions.get(checkId);
    if (typeof rawDefinition !== "object" || rawDefinition === null || Array.isArray(rawDefinition)) {
      fail("ARCHIVE_CHECKS_INCOMPLETE", "Trusted check definition is unavailable for " + checkId + ".");
    }
    const definition = rawDefinition as { state?: unknown; steps?: unknown };
    if (definition.state !== "executable" || !Array.isArray(definition.steps) || definition.steps.length === 0) {
      fail("ARCHIVE_CHECKS_INCOMPLETE", "Trusted check definition is not executable for " + checkId + ".");
    }
    for (const [index, rawStep] of definition.steps.entries()) {
      if (typeof rawStep !== "object" || rawStep === null || Array.isArray(rawStep)) {
        fail("ARCHIVE_CHECKS_INCOMPLETE", "Trusted check definition has an invalid step for " + checkId + ".");
      }
      const step = rawStep as { argv?: unknown; timeoutMs?: unknown };
      if (!Array.isArray(step.argv) || step.argv.length === 0 || step.argv.some(value => typeof value !== "string") ||
          !Number.isSafeInteger(step.timeoutMs) || (step.timeoutMs as number) < 1) {
        fail("ARCHIVE_CHECKS_INCOMPLETE", "Trusted check definition has an invalid command for " + checkId + ".");
      }
      const commandDigest = "sha256:" + createHash("sha256")
        .update(JSON.stringify([checkId, index + 1, step.argv, step.timeoutMs]))
        .digest("hex");
      const result = report.checks.find(check => check.checkId === checkId && check.step === index + 1);
      if (!result || result.status !== "passed" || result.runId !== report.runId || result.baseCommit !== expected.baseCommit ||
          result.evaluatedRef !== expected.evaluatedRef || result.commandDigest !== commandDigest || result.exitCode !== 0 ||
          !result.redactedLogRef || !logsByRef.has(result.redactedLogRef)) {
        fail("ARCHIVE_CHECKS_INCOMPLETE", "A required check step lacks passing, trusted evidence for task " + task.id + ": " + checkId + ".");
      }
    }
    const checks = report.checks.filter(check => check.checkId === checkId);
    if (checks.length !== (definition.steps as unknown[]).length || checks.some(check => check.status !== "passed")) {
      fail("ARCHIVE_CHECKS_INCOMPLETE", "A required check did not pass for task " + task.id + ": " + checkId + ".");
    }
  }
  const validEvidenceIds = new Set(expectedCriteriaIds(task));
  for (const evidence of report.acceptanceEvidence) {
    if (typeof evidence.criterionId !== "string" || typeof evidence.evidenceType !== "string" ||
        !Array.isArray(evidence.evidenceRefs) || !evidence.evidenceRefs.every(reference => typeof reference === "string")) {
      fail("ARCHIVE_ACCEPTANCE_INVALID", "Acceptance evidence is malformed for task " + task.id + ".");
    }
    if (!validEvidenceIds.has(evidence.criterionId)) fail("ARCHIVE_ACCEPTANCE_MISMATCH", "Acceptance evidence references an unknown criterion in task " + task.id + ".");
  }
  const expectedCriteria = task.acceptance.map(item => ({ criterionId: item.criterionId, evidenceType: item.evidenceType })).sort((a, b) => a.criterionId.localeCompare(b.criterionId));
  const reportCriteria = report.acceptanceCriteria.map(item => ({ criterionId: item.criterionId, evidenceType: item.evidenceType })).sort((a, b) => a.criterionId.localeCompare(b.criterionId));
  if (JSON.stringify(expectedCriteria) !== JSON.stringify(reportCriteria)) {
    fail("ARCHIVE_ACCEPTANCE_MISMATCH", "Verification acceptance criteria do not match task " + task.id + ".");
  }
  const evidenceByCriterion = new Map<string, VerificationReport["acceptanceEvidence"]>();
  for (const evidence of report.acceptanceEvidence) {
    const values = evidenceByCriterion.get(evidence.criterionId) ?? [];
    evidenceByCriterion.set(evidence.criterionId, [...values, evidence]);
  }
  for (const criterion of expectedCriteria) {
    const evidence = evidenceByCriterion.get(criterion.criterionId) ?? [];
    if (evidence.length === 0 || evidence.some(item => item.evidenceType !== criterion.evidenceType || item.evidenceRefs.length === 0)) {
      fail("ARCHIVE_ACCEPTANCE_MISSING", "Task " + task.id + " has no valid acceptance evidence for " + criterion.criterionId + ".");
    }
    for (const item of evidence) {
      for (const evidenceRef of item.evidenceRefs) {
        if (item.evidenceType === "automated") {
          const checkMatch = /^check:([^:]+):(\d+)$/.exec(evidenceRef);
          const logMatch = /^log:(sha256:[0-9a-f]{64})$/.exec(evidenceRef);
          const check = checkMatch && report.checks.find(value => value.checkId === checkMatch[1] && value.step === Number(checkMatch[2]));
          const logFromPassingCheck = !!logMatch && logsByRef.has(logMatch[1]) &&
            report.checks.some(value => value.status === "passed" && value.redactedLogRef === logMatch[1]);
          if ((!check || check.status !== "passed") && !logFromPassingCheck) {
            fail("ARCHIVE_ACCEPTANCE_INVALID", "Automated acceptance evidence must reference a passing check or its redacted log: " + criterion.criterionId + ".");
          }
        } else if (evidenceRef.length < 8 || !/^(?:manual:|review:|https:\/\/|sha256:|file:)/.test(evidenceRef)) {
          fail("ARCHIVE_ACCEPTANCE_INVALID", "Manual acceptance evidence must use a review, file, URI or content digest reference: " + criterion.criterionId + ".");
        }
      }
    }
  }
}

function expectedCriteriaIds(task: Task): string[] {
  return task.acceptance.map(item => item.criterionId);
}

function jsonText(value: unknown): string {
  try {
    const text = JSON.stringify(value, null, 2);
    if (text === undefined) fail("ARCHIVE_EVIDENCE_INVALID", "An archive evidence record cannot be serialized.");
    return text + "\n";
  } catch {
    fail("ARCHIVE_EVIDENCE_INVALID", "An archive evidence record cannot be serialized.");
  }
}

function planWrite(root: string, path: string, kind: ArchivePlanWrite["kind"], content: string): ArchivePlanWrite | null {
  const existing = readOptionalFile(root, path);
  const contentHash = sha256(content);
  if (existing && sha256(existing.content) === contentHash && existing.content.toString("utf8") === content) return null;
  if (kind === "archive-artifact" && existing) fail("ARCHIVE_PATH_CONFLICT", "An archive artifact already exists with different content: " + path + ".");
  return {
    path,
    kind,
    expectedSha256: existing ? sha256(existing.content) : null,
    contentSha256: contentHash,
    content,
  };
}

/** Validate evidence, exact accepted ref, baseline snapshots, and all conflicts without writing. */
export function planArchive(request: ArchivePlanRequest): ArchivePlan {
  if (!request || typeof request !== "object" || !Array.isArray(request.specTargets) || !Array.isArray(request.verificationReports)) {
    fail("ARCHIVE_REQUEST_INVALID", "Archive request must include capability targets and verification reports.");
  }
  const root = request.root;
  const paths = request.paths;
  const loaded = loadChange(root, paths);
  const changeId = loaded.change.changeId;
  const baseCommit = loaded.change.baseCommit;
  if (typeof changeId !== "string" || typeof baseCommit !== "string" || !FULL_SHA.test(baseCommit)) {
    fail("ARCHIVE_CHANGE_INVALID", "The validated change has no valid ID or base commit.");
  }
  const evaluatedRef = request.acceptanceContext.currentCommit;
  if (!FULL_SHA.test(evaluatedRef)) fail("ARCHIVE_REF_INVALID", "The current Git commit must be a full commit SHA.");
  const acceptanceContext: ApprovalEvaluationContext = {
    ...request.acceptanceContext,
    root,
    paths,
    gate: "acceptance",
  };
  const approval = evaluateScopeApproval(request.acceptanceRecord, acceptanceContext);
  if (!approval.ready) fail(approval.blockers[0]?.code ?? "APPROVAL_BLOCKED", "The accepted scope is not authorized for archive.");

  const expectedTaskIds = new Set(loaded.tasks.map(task => task.id));
  const reportsByTask = new Map<string, VerificationReport>();
  for (const report of request.verificationReports) {
    if (typeof report !== "object" || report === null || typeof report.taskId !== "string" || report.taskId.length === 0) {
      fail("ARCHIVE_EVIDENCE_INVALID", "Each verification report must identify a task.");
    }
    if (reportsByTask.has(report.taskId)) fail("ARCHIVE_EVIDENCE_DUPLICATE", "More than one verification report was supplied for task " + report.taskId + ".");
    reportsByTask.set(report.taskId, report);
  }
  for (const task of loaded.tasks) {
    const report = reportsByTask.get(task.id);
    if (!report) fail("ARCHIVE_EVIDENCE_MISSING", "No passing verification report was supplied for task " + task.id + ".");
    validateReport(
      report,
      task,
      { changeId, digest: loaded.digest, baseCommit, evaluatedRef },
      acceptanceContext.trustedCheckDefinitions,
      acceptanceContext.authorizedReviewers,
    );
  }
  for (const taskId of reportsByTask.keys()) {
    if (!expectedTaskIds.has(taskId)) fail("ARCHIVE_EVIDENCE_UNEXPECTED", "Verification evidence refers to an unknown task: " + taskId + ".");
  }

  const archiveDirectory = safeRelativePath(request.archiveDirectory, "Archive directory");
  if (archiveDirectory.split("/").at(-1) !== changeId) fail("ARCHIVE_PATH_INVALID", "The archive directory must end with the immutable change ID.");
  if (request.specTargets.length === 0 && paths.deltas.length > 0) {
    fail("ARCHIVE_TARGET_MISSING", "A capability target is required for every accepted delta.");
  }
  const mappedDeltaPaths = new Set<string>();
  const plannedWrites: ArchivePlanWrite[] = [];
  const unchangedPaths: string[] = [];
  const targetPaths = new Set<string>();
  const baseline = readRequiredText(root, paths.baseline);
  const approvedBaseline = buildRequirementInventory(baseline, []);
  const targets = [...request.specTargets];
  if (targets.some(target => typeof target !== "object" || target === null || typeof target.capability !== "string" ||
      !Array.isArray(target.deltaPaths) || typeof target.baseSnapshot !== "object" || target.baseSnapshot === null ||
      typeof target.baseSnapshot.path !== "string" || typeof target.baseSnapshot.commit !== "string" ||
      !(target.baseSnapshot.content === null || typeof target.baseSnapshot.content === "string"))) {
    fail("ARCHIVE_TARGET_INVALID", "Each capability target must include delta paths and a baseline snapshot.");
  }
  targets.sort((a, b) => a.capability.localeCompare(b.capability));
  for (const target of targets) {
    if (!/^[a-z][a-z0-9-]*$/.test(target.capability)) fail("ARCHIVE_CAPABILITY_INVALID", "Capability names must use lowercase kebab-case.");
    const targetPath = safeRelativePath(target.path, "Capability specification path");
    if (targetPaths.has(targetPath)) fail("ARCHIVE_TARGET_DUPLICATE", "Multiple capabilities target the same specification file: " + targetPath + ".");
    targetPaths.add(targetPath);
    if (target.baseSnapshot.path !== targetPath || target.baseSnapshot.commit !== baseCommit) {
      fail("ARCHIVE_BASE_INVALID", "The specification base snapshot is not from the approved change base: " + targetPath + ".");
    }
    const current = readOptionalFile(root, targetPath);
    const baseBytes = target.baseSnapshot.content === null ? null : Buffer.from(target.baseSnapshot.content, "utf8");
    const baseRequirements = target.baseSnapshot.content === null ? new Map<string, Requirement>() : buildRequirementInventory(target.baseSnapshot.content, []);
    const prefix = "REQ-" + target.capability.toUpperCase() + "-";
    const baselineForCapability = [...approvedBaseline].filter(([id]) => id.startsWith(prefix));
    const snapshotForCapability = [...baseRequirements].filter(([id]) => id.startsWith(prefix));
    if (baselineForCapability.length !== snapshotForCapability.length || baselineForCapability.some(([id, requirement]) => {
      const snapshotRequirement = baseRequirements.get(id);
      return !snapshotRequirement || !sameRequirement(requirement, snapshotRequirement);
    })) {
      fail("ARCHIVE_BASE_INVALID", "The approved change baseline does not match the Git baseline for capability " + target.capability + ".");
    }
    const deltaPaths = [...target.deltaPaths].sort();
    if (deltaPaths.length === 0) fail("ARCHIVE_DELTA_MISSING", "Capability " + target.capability + " has no accepted delta.");
    const deltas = deltaPaths.map(path => {
      const safe = safeRelativePath(path, "Approved delta path");
      if (!paths.deltas.includes(safe) || mappedDeltaPaths.has(safe)) fail("ARCHIVE_DELTA_MAPPING_INVALID", "Delta path is not uniquely mapped to a capability: " + safe + ".");
      mappedDeltaPaths.add(safe);
      return { path: safe, markdown: readRequiredText(root, safe) };
    });
    const resultingSpec = applyDeltaToSpec(target.baseSnapshot.content, deltas, target.capability);
    const currentIsBase = (current === null) === (baseBytes === null) &&
      (!current || !baseBytes || current.content.equals(baseBytes));
    const currentIsPlannedResult = !!current && current.content.toString("utf8") === resultingSpec;
    if (!currentIsBase && !currentIsPlannedResult) {
      fail("ARCHIVE_BASE_CONFLICT", "The capability specification changed since the approved base: " + targetPath + ".");
    }
    const write = planWrite(root, targetPath, "specification", resultingSpec);
    if (write) plannedWrites.push(write);
    else unchangedPaths.push(targetPath);
  }
  if (mappedDeltaPaths.size !== paths.deltas.length || paths.deltas.some(path => !mappedDeltaPaths.has(path))) {
    fail("ARCHIVE_DELTA_MAPPING_INVALID", "Every approved delta must be mapped to exactly one capability specification.");
  }

  const artifactSources = [
    [paths.change, "change.json"],
    [paths.baseline, "baseline.md"],
    [paths.proposal, "proposal.md"],
    [paths.design, "design.md"],
    [paths.plan, "plan.md"],
    [paths.taskGraph, "tasks.json"],
  ] as const;
  for (const [source, destination] of artifactSources) {
    const content = readRequiredText(root, source);
    const write = planWrite(root, archiveDirectory + "/" + destination, "archive-artifact", content);
    if (write) plannedWrites.push(write);
    else unchangedPaths.push(archiveDirectory + "/" + destination);
  }
  for (const [index, target] of [...request.specTargets].sort((a, b) => a.capability.localeCompare(b.capability)).entries()) {
    for (const [deltaIndex, source] of [...target.deltaPaths].sort().entries()) {
      const deltaOrdinal = target.deltaPaths.length === 1 ? "" : "-" + String(deltaIndex + 1).padStart(2, "0");
      const destination = archiveDirectory + "/deltas/" + String(index + 1).padStart(2, "0") + "-" + target.capability + deltaOrdinal + "-delta.md";
      const content = readRequiredText(root, source);
      const write = planWrite(root, destination, "archive-artifact", content);
      if (write) plannedWrites.push(write);
      else unchangedPaths.push(destination);
    }
  }
  for (const report of [...request.verificationReports].sort((a, b) => a.taskId.localeCompare(b.taskId))) {
    const destination = archiveDirectory + "/evidence/" + report.taskId + ".json";
    const write = planWrite(root, destination, "archive-artifact", jsonText(report));
    if (write) plannedWrites.push(write);
    else unchangedPaths.push(destination);
  }
  const acceptanceText = jsonText(request.acceptanceRecord);
  const acceptanceWrite = planWrite(root, archiveDirectory + "/acceptance.json", "archive-artifact", acceptanceText);
  if (acceptanceWrite) plannedWrites.push(acceptanceWrite);
  else unchangedPaths.push(archiveDirectory + "/acceptance.json");

  const allPaths = new Set<string>();
  for (const write of plannedWrites) {
    if (allPaths.has(write.path)) fail("ARCHIVE_PATH_CONFLICT", "Two archive operations target the same file: " + write.path + ".");
    allPaths.add(write.path);
  }
  plannedWrites.sort((a, b) => a.path.localeCompare(b.path));
  unchangedPaths.sort((a, b) => a.localeCompare(b));
  return {
    schemaVersion: 1,
    changeId,
    approvalDigest: loaded.digest,
    baseCommit,
    evaluatedRef,
    writes: plannedWrites,
    unchangedPaths,
    integrationFiles: [...new Set([...plannedWrites.map(write => write.path), ...unchangedPaths])].sort(),
  };
}

function ensureDirectories(root: string, path: string, created: string[]): void {
  const absoluteRoot = resolve(root);
  let current = absoluteRoot;
  for (const segment of dirname(path).split("/").filter(Boolean)) {
    current = resolve(current, segment);
    try {
      const info = lstatSync(current);
      if (info.isSymbolicLink() || !info.isDirectory()) fail("ARCHIVE_PATH_INVALID", "Archive parent must be a real directory: " + path + ".");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      mkdirSync(current);
      created.push(current);
    }
  }
}

function writeTemporaryFile(path: string, content: Buffer | string, mode: number): string {
  const tempPath = path + ".grim-archive-" + randomUUID();
  let fd: number | undefined;
  try {
    fd = openSync(tempPath, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, mode);
    writeFileSync(fd, content);
    fsyncSync(fd);
    closeSync(fd);
    fd = undefined;
    return tempPath;
  } catch (error) {
    if (fd !== undefined) closeSync(fd);
    try { unlinkSync(tempPath); } catch { /* no file was created */ }
    throw error;
  }
}

function currentHash(root: string, path: string): string | null {
  const current = readOptionalFile(root, path);
  return current ? sha256(current.content) : null;
}

/** Apply a previously validated plan after rechecking every destination before the first write. */
export function applyArchivePlan(root: string, plan: ArchivePlan): ArchiveApplyResult {
  if (plan.schemaVersion !== 1 || !FULL_SHA.test(plan.baseCommit) || !FULL_SHA.test(plan.evaluatedRef) || !DIGEST.test(plan.approvalDigest)) {
    fail("ARCHIVE_PLAN_INVALID", "The archive plan is malformed or not bound to reviewed evidence.");
  }
  const plannedPaths = new Set<string>();
  for (const write of plan.writes) {
    const path = safeRelativePath(write.path, "Archive plan path");
    if (plannedPaths.has(path)) fail("ARCHIVE_PLAN_INVALID", "The archive plan contains duplicate paths.");
    plannedPaths.add(path);
    if (sha256(write.content) !== write.contentSha256 ||
        (write.expectedSha256 !== null && !/^[0-9a-f]{64}$/.test(write.expectedSha256))) {
      fail("ARCHIVE_PLAN_INVALID", "The archive plan content digest is invalid: " + path + ".");
    }
  }
  for (const write of plan.writes) {
    if (currentHash(root, write.path) !== write.expectedSha256) {
      fail("ARCHIVE_PLAN_STALE", "The file changed after archive planning; no files were written: " + write.path + ".");
    }
  }

  const createdDirectories: string[] = [];
  const temporary = new Map<string, string>();
  const original = new Map<string, FileSnapshot | null>();
  const applied: string[] = [];
  try {
    for (const write of plan.writes) {
      ensureDirectories(root, write.path, createdDirectories);
      const current = readOptionalFile(root, write.path);
      original.set(write.path, current);
      const absolute = resolve(root, write.path);
      temporary.set(write.path, writeTemporaryFile(absolute, write.content, current?.mode ?? 0o644));
    }
    for (const write of plan.writes) {
      if (currentHash(root, write.path) !== write.expectedSha256) {
        fail("ARCHIVE_PLAN_STALE", "The file changed during archive apply: " + write.path + ".");
      }
      const absolute = resolve(root, write.path);
      const temp = temporary.get(write.path)!;
      if (write.expectedSha256 === null) {
        linkSync(temp, absolute);
        applied.push(write.path);
        unlinkSync(temp);
      } else {
        renameSync(temp, absolute);
        applied.push(write.path);
      }
      temporary.delete(write.path);
    }
  } catch (reason) {
    const rollbackErrors: string[] = [];
    for (const path of [...applied].reverse()) {
      try {
        const backup = original.get(path);
        if (!backup) {
          const current = readOptionalFile(root, path);
          if (current && sha256(current.content) === plan.writes.find(write => write.path === path)?.contentSha256) unlinkSync(resolve(root, path));
        } else {
          const current = readOptionalFile(root, path);
          if (!current || sha256(current.content) !== plan.writes.find(write => write.path === path)?.contentSha256) {
            rollbackErrors.push(path + " changed during rollback");
            continue;
          }
          const temp = writeTemporaryFile(resolve(root, path), backup.content, backup.mode);
          renameSync(temp, resolve(root, path));
        }
      } catch {
        rollbackErrors.push(path);
      }
    }
    for (const temp of temporary.values()) {
      try { unlinkSync(temp); } catch { /* already removed */ }
    }
    for (const directory of [...createdDirectories].reverse()) {
      try { rmdirSync(directory); } catch { /* only empty directories can be removed */ }
    }
    const message = reason instanceof Error ? reason.message : "Archive apply failed.";
    if (rollbackErrors.length) fail("ARCHIVE_ROLLBACK_FAILED", message + " Rollback also failed for: " + rollbackErrors.join(", ") + ".");
    if (reason instanceof ArchiveValidationError) throw reason;
    fail("ARCHIVE_APPLY_FAILED", message + " All applied files were rolled back.");
  }
  return { applied, unchanged: [...plan.unchangedPaths] };
}
