import { createHash, randomUUID } from "node:crypto";
import {
  closeSync,
  constants,
  fstatSync,
  fsyncSync,
  linkSync,
  openSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { isAbsolute } from "node:path";
import { evaluateScopeApproval, type ApprovalEvaluationContext } from "./approval.ts";
import {
  buildRequirementInventory,
  computeChangeDigest,
  computeChangeDigestFromSnapshots,
  loadChange,
  matchesWriteScope,
  type ChangeBundlePaths,
  type Requirement,
  type Task,
} from "./artifacts.ts";
import {
  openSecureParent,
  readSecureProjectFile,
  secureDescriptorChildPath,
  secureParentMatches,
  type CreatedSecureDirectory,
  type SecureParentHandle,
} from "./secure-fs.ts";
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
  commit: string;
  /** null means the approved base did not contain this capability file. */
  content: string | null;
}

export interface ArchiveSpecTarget {
  capability: string;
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
  boundInputHashes: readonly Readonly<{ path: string; sha256: string }>[];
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

export function archiveSpecPathForCapability(capability: string): string {
  if (!/^[a-z][a-z0-9-]*$/.test(capability)) fail("ARCHIVE_CAPABILITY_INVALID", "Capability names must use lowercase kebab-case.");
  return ".grimoire/specs/" + capability + "/spec.md";
}

function capabilityFromDeltaPath(path: string): string {
  const safe = safeRelativePath(path, "Approved delta path");
  const match = /(?:^|\/)specs\/([a-z][a-z0-9-]*)\/delta\.md$/.exec(safe);
  if (!match) fail("ARCHIVE_DELTA_MAPPING_INVALID", "Delta must be stored under specs/<capability>/delta.md: " + safe + ".");
  return match[1];
}

export function archiveTargetsForDeltas(deltaPaths: readonly string[]): Array<{ capability: string; deltaPaths: string[] }> {
  const grouped = new Map<string, string[]>();
  for (const path of deltaPaths) {
    const capability = capabilityFromDeltaPath(path);
    const paths = grouped.get(capability) ?? [];
    paths.push(path);
    grouped.set(capability, paths);
  }
  return [...grouped.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([capability, paths]) => ({ capability, deltaPaths: paths.sort() }));
}

function readOptionalFile(root: string, path: string): FileSnapshot | null {
  const safePath = safeRelativePath(path, "Archive file path");
  try {
    return readSecureProjectFile(root, safePath, true);
  } catch (error) {
    if (error instanceof ArchiveValidationError) throw error;
    fail("ARCHIVE_PATH_READ_FAILED", error instanceof Error ? error.message : "Unable to inspect archive path: " + path);
  }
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

function capabilityBaseline(baseline: string, capability: string): string {
  const lines = baseline.replace(/\r\n/g, "\n").split("\n");
  const section = requirementSection(lines, "Approved baseline");
  const prefix = "REQ-" + capability.toUpperCase() + "-";
  const selected = section.spans.filter(span => span.id.startsWith(prefix));
  const suffix = lines.slice(section.end);
  const output = ["# " + capability + " specification", "", "## Requirements", ""];
  for (const span of selected) output.push(...lines.slice(span.start, span.end));
  if (suffix.length > 0) {
    if (output.at(-1) !== "") output.push("");
    output.push(...suffix);
  }
  return output.join("\n");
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
  const inputSnapshots = new Map<string, Buffer>();
  for (const path of loaded.boundFiles) {
    const snapshot = readOptionalFile(root, path);
    if (!snapshot) fail("ARCHIVE_INPUT_MISSING", "Required approval-bound input is missing: " + path + ".");
    inputSnapshots.set(path, snapshot.content);
  }
  let snapshotDigest: string;
  try {
    snapshotDigest = computeChangeDigestFromSnapshots(loaded.boundFiles, inputSnapshots);
  } catch (error) {
    fail("ARCHIVE_INPUT_STALE", error instanceof Error ? error.message : "Approval-bound input snapshot is invalid.");
  }
  if (snapshotDigest !== loaded.digest) fail("ARCHIVE_INPUT_STALE", "Approval-bound inputs changed while the archive snapshot was captured.");
  const readBoundText = (path: string): string => {
    const safe = safeRelativePath(path, "Approval-bound input path");
    const content = inputSnapshots.get(safe);
    if (!content) fail("ARCHIVE_INPUT_MISSING", "Required approval-bound input is missing: " + safe + ".");
    return content.toString("utf8");
  };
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

  const archiveDirectory = ".grimoire/changes/archive/" + changeId;
  if (request.specTargets.length === 0 && paths.deltas.length > 0) {
    fail("ARCHIVE_TARGET_MISSING", "A capability target is required for every accepted delta.");
  }
  const mappedDeltaPaths = new Set<string>();
  const plannedWrites: ArchivePlanWrite[] = [];
  const unchangedPaths: string[] = [];
  const baseline = readBoundText(paths.baseline);
  const approvedBaseline = buildRequirementInventory(baseline, []);
  const targets = [...request.specTargets];
  if (targets.some(target => typeof target !== "object" || target === null || typeof target.capability !== "string" ||
      !Array.isArray(target.deltaPaths) || typeof target.baseSnapshot !== "object" || target.baseSnapshot === null ||
      typeof target.baseSnapshot.commit !== "string" ||
      !(target.baseSnapshot.content === null || typeof target.baseSnapshot.content === "string"))) {
    fail("ARCHIVE_TARGET_INVALID", "Each capability target must include delta paths and a baseline snapshot.");
  }
  targets.sort((a, b) => a.capability.localeCompare(b.capability));
  const expectedTargets = archiveTargetsForDeltas(paths.deltas);
  if (expectedTargets.length !== targets.length || expectedTargets.some((expected, index) => {
    const actual = targets[index];
    return actual.capability !== expected.capability || JSON.stringify([...actual.deltaPaths].sort()) !== JSON.stringify(expected.deltaPaths);
  })) {
    fail("ARCHIVE_DELTA_MAPPING_INVALID", "Capability targets must be derived from the approved delta paths.");
  }
  for (const target of targets) {
    const targetPath = archiveSpecPathForCapability(target.capability);
    if (target.baseSnapshot.commit !== baseCommit) {
      fail("ARCHIVE_BASE_INVALID", "The specification base snapshot is not from the approved change base: " + targetPath + ".");
    }
    const current = readOptionalFile(root, targetPath);
    const baseContent = target.baseSnapshot.content ?? capabilityBaseline(baseline, target.capability);
    const baseBytes = target.baseSnapshot.content === null ? null : Buffer.from(target.baseSnapshot.content, "utf8");
    const baseRequirements = buildRequirementInventory(baseContent, []);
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
      if (!paths.deltas.includes(safe) || capabilityFromDeltaPath(safe) !== target.capability || mappedDeltaPaths.has(safe)) {
        fail("ARCHIVE_DELTA_MAPPING_INVALID", "Delta path is not uniquely mapped to its canonical capability: " + safe + ".");
      }
      mappedDeltaPaths.add(safe);
      return { path: safe, markdown: readBoundText(safe) };
    });
    const resultingSpec = applyDeltaToSpec(baseContent, deltas, target.capability);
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
    const content = readBoundText(source);
    const write = planWrite(root, archiveDirectory + "/" + destination, "archive-artifact", content);
    if (write) plannedWrites.push(write);
    else unchangedPaths.push(archiveDirectory + "/" + destination);
  }
  for (const [index, target] of [...request.specTargets].sort((a, b) => a.capability.localeCompare(b.capability)).entries()) {
    for (const [deltaIndex, source] of [...target.deltaPaths].sort().entries()) {
      const deltaOrdinal = target.deltaPaths.length === 1 ? "" : "-" + String(deltaIndex + 1).padStart(2, "0");
      const destination = archiveDirectory + "/deltas/" + String(index + 1).padStart(2, "0") + "-" + target.capability + deltaOrdinal + "-delta.md";
      const content = readBoundText(source);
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
  try {
    if (computeChangeDigest(root, loaded.boundFiles) !== loaded.digest) {
      fail("ARCHIVE_INPUT_STALE", "Approval-bound inputs changed during archive planning.");
    }
  } catch (error) {
    if (error instanceof ArchiveValidationError) throw error;
    fail("ARCHIVE_INPUT_STALE", "Approval-bound inputs changed during archive planning.");
  }
  return {
    schemaVersion: 1,
    changeId,
    approvalDigest: loaded.digest,
    baseCommit,
    evaluatedRef,
    boundInputHashes: loaded.boundFiles.map(path => ({ path, sha256: sha256(inputSnapshots.get(path)!) })),
    writes: plannedWrites,
    unchangedPaths,
    integrationFiles: [...new Set([...plannedWrites.map(write => write.path), ...unchangedPaths])].sort(),
  };
}

function writeTemporaryFile(parent: SecureParentHandle, content: Buffer | string, mode: number): string {
  const tempPath = secureDescriptorChildPath(parent.directoryFd, parent.leaf + ".grim-archive-" + randomUUID());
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

function readAt(parent: SecureParentHandle, path: string, optional = false): FileSnapshot | null {
  let fd: number | undefined;
  try {
    try {
      fd = openSync(parent.leafPath, constants.O_RDONLY | constants.O_NOFOLLOW);
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT" && optional) return null;
      if (typeof error === "object" && error !== null && "code" in error && error.code === "ELOOP") {
        fail("ARCHIVE_PATH_INVALID", "Archive path contains a symbolic link: " + path + ".");
      }
      throw error;
    }
    const before = fstatSync(fd, { bigint: true });
    if (!before.isFile()) fail("ARCHIVE_PATH_INVALID", "Archive destination is not a regular file: " + path + ".");
    const content = readFileSync(fd);
    const after = fstatSync(fd, { bigint: true });
    if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size ||
        before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs) {
      fail("ARCHIVE_PATH_CHANGED", "Archive file changed while it was read: " + path + ".");
    }
    return { content, mode: Number(before.mode & 0o777n) };
  } catch (error) {
    if (error instanceof ArchiveValidationError) throw error;
    fail("ARCHIVE_PATH_READ_FAILED", error instanceof Error ? error.message : "Unable to read archive file: " + path + ".");
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

function boundInputsMatch(root: string, plan: ArchivePlan): boolean {
  return plan.boundInputHashes.every(input => {
    const current = readSecureProjectFile(root, input.path, true);
    return current !== null && sha256(current.content) === input.sha256;
  });
}

function currentHash(root: string, path: string): string | null {
  const current = readOptionalFile(root, path);
  return current ? sha256(current.content) : null;
}

/** Revalidate approval inputs and apply a previously planned archive through pinned parent descriptors. */
export function applyArchivePlan(request: ArchivePlanRequest, plan: ArchivePlan): ArchiveApplyResult {
  if (plan.schemaVersion !== 1 || !FULL_SHA.test(plan.baseCommit) || !FULL_SHA.test(plan.evaluatedRef) || !DIGEST.test(plan.approvalDigest)) {
    fail("ARCHIVE_PLAN_INVALID", "The archive plan is malformed or not bound to reviewed evidence.");
  }
  const root = request.root;
  const refreshed = planArchive(request);
  if (JSON.stringify(refreshed) !== JSON.stringify(plan)) {
    fail("ARCHIVE_PLAN_STALE", "Approval-bound inputs or archive destinations changed after planning; no files were written.");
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
  if (!boundInputsMatch(root, plan)) fail("ARCHIVE_INPUT_STALE", "Approval-bound inputs changed after archive planning; no files were written.");

  const createdDirectories: CreatedSecureDirectory[] = [];
  const temporary = new Map<string, string>();
  const parents = new Map<string, SecureParentHandle>();
  const original = new Map<string, FileSnapshot | null>();
  const applied: string[] = [];
  try {
    for (const write of plan.writes) {
      const parent = openSecureParent(root, write.path, true, directory => createdDirectories.push(directory));
      if (!parent) fail("ARCHIVE_PATH_INVALID", "Archive parent could not be opened: " + write.path + ".");
      parents.set(write.path, parent);
      if (!secureParentMatches(root, write.path, parent.directoryFd)) {
        fail("ARCHIVE_PATH_CHANGED", "Archive parent changed while it was opened: " + write.path + ".");
      }
      const current = readAt(parent, write.path, true);
      if ((current ? sha256(current.content) : null) !== write.expectedSha256) {
        fail("ARCHIVE_PLAN_STALE", "The file changed before archive staging: " + write.path + ".");
      }
      original.set(write.path, current);
      temporary.set(write.path, writeTemporaryFile(parent, write.content, current?.mode ?? 0o644));
    }
    for (const write of plan.writes) {
      const parent = parents.get(write.path)!;
      if (!secureParentMatches(root, write.path, parent.directoryFd)) {
        fail("ARCHIVE_PATH_CHANGED", "Archive parent changed during apply: " + write.path + ".");
      }
      const current = readAt(parent, write.path, true);
      if ((current ? sha256(current.content) : null) !== write.expectedSha256) {
        fail("ARCHIVE_PLAN_STALE", "The file changed during archive apply: " + write.path + ".");
      }
      const temp = temporary.get(write.path)!;
      if (write.expectedSha256 === null) {
        linkSync(temp, parent.leafPath);
        applied.push(write.path);
        unlinkSync(temp);
      } else {
        renameSync(temp, parent.leafPath);
        applied.push(write.path);
      }
      temporary.delete(write.path);
    }
    if (!boundInputsMatch(root, plan)) fail("ARCHIVE_INPUT_STALE", "Approval-bound inputs changed during archive apply.");
  } catch (reason) {
    const rollbackErrors: string[] = [];
    for (const path of [...applied].reverse()) {
      try {
        const parent = parents.get(path)!;
        if (!secureParentMatches(root, path, parent.directoryFd)) {
          rollbackErrors.push(path + " parent changed during rollback");
          continue;
        }
        const backup = original.get(path);
        if (!backup) {
          const current = readAt(parent, path, true);
          if (current && sha256(current.content) === plan.writes.find(write => write.path === path)?.contentSha256) unlinkSync(parent.leafPath);
        } else {
          const current = readAt(parent, path, true);
          if (!current || sha256(current.content) !== plan.writes.find(write => write.path === path)?.contentSha256) {
            rollbackErrors.push(path + " changed during rollback");
            continue;
          }
          const temp = writeTemporaryFile(parent, backup.content, backup.mode);
          renameSync(temp, parent.leafPath);
        }
      } catch {
        rollbackErrors.push(path);
      }
    }
    for (const [path, temp] of temporary) {
      try {
        const parent = parents.get(path);
        if (parent) unlinkSync(temp);
      } catch { /* already removed */ }
    }
    for (const directory of [...createdDirectories].reverse()) {
      try { rmdirSync(secureDescriptorChildPath(directory.parentFd, directory.name)); } catch { /* only empty directories can be removed */ }
    }
    const message = reason instanceof Error ? reason.message : "Archive apply failed.";
    if (rollbackErrors.length) fail("ARCHIVE_ROLLBACK_FAILED", message + " Rollback also failed for: " + rollbackErrors.join(", ") + ".");
    if (reason instanceof ArchiveValidationError) throw reason;
    fail("ARCHIVE_APPLY_FAILED", message + " All applied files were rolled back.");
  } finally {
    for (const parent of parents.values()) parent.close();
  }
  return { applied, unchanged: [...plan.unchangedPaths] };
}
