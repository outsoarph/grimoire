import { createHash, randomUUID } from "node:crypto";
import {
  closeSync,
  constants,
  fchmodSync,
  fstatSync,
  fsyncSync,
  linkSync,
  lstatSync,
  openSync,
  readFileSync,
  rmdirSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { hostname } from "node:os";
import { isAbsolute, resolve } from "node:path";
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
  type SecureFileSnapshot,
  type SecureParentHandle,
  type SecureProjectRoot,
  openSecureProjectRoot,
  secureProjectRootMatches,
} from "./secure-fs.ts";
import type { VerificationReport } from "./verification.ts";

const FULL_SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const DIGEST = /^sha256:[0-9a-f]{64}$/;
const ARCHIVE_TRANSACTION_PATH = ".grimoire/.grim-archive-transaction.json";
const ARCHIVE_TRANSACTION_CLEANUP_PATH = ".grimoire/.grim-archive-transaction.json.remove";
const ARCHIVE_LOCK_PATH = ".grimoire/.grim-archive-lock";
const ARCHIVE_LOCK_ACQUIRE_PATH = ".grimoire/.grim-archive-lock-acquire";
const UNREDACTED_SECRET = /(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\bBearer[ \t]+(?!\[REDACTED\])\S+|(?:api[_-]?key|access[_-]?token|password|secret)[ \t]*[:=][ \t]*(?!\[REDACTED\])["']?[^\s"',;]+)/i;

export interface ArchiveTransactionJournalWrite {
  path: string;
  beforeSha256: string | null;
  beforeContentBase64: string | null;
  beforeMode: number | null;
  afterSha256: string;
  afterMode: number;
  afterDev: string;
  afterIno: string;
  temporaryPath: string;
}

export interface ArchiveTransactionJournal {
  schemaVersion: 1;
  transactionId: string;
  changeId: string;
  writes: readonly ArchiveTransactionJournalWrite[];
}

export type ArchiveTransactionRecovery = "none" | "completed" | "rolled-back";

export interface ArchiveTransactionContext {
  readonly root: string;
}

const activeArchiveTransactions = new WeakMap<ArchiveTransactionContext, SecureProjectRoot>();

function transactionRoot(root: string, context: ArchiveTransactionContext): SecureProjectRoot {
  const stableRoot = activeArchiveTransactions.get(context);
  if (!stableRoot || context.root !== resolve(root)) {
    fail("ARCHIVE_LOCK_REQUIRED", "Archive planning and apply must use the active project transaction.");
  }
  if (!secureProjectRootMatches(root, stableRoot)) {
    fail("ARCHIVE_ROOT_CHANGED", "The project root changed during the archive transaction.");
  }
  return stableRoot;
}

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

declare const gitVerifiedBaseSnapshots: unique symbol;
/** Git runner proof that each snapshot was read byte-for-byte from its named base commit. */
export type VerifiedArchiveBaseSnapshots = ReadonlyMap<string, Readonly<ArchiveBaseSnapshot>> & {
  readonly [gitVerifiedBaseSnapshots]: true;
};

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
  dev: bigint;
  ino: bigint;
}

function fail(code: string, message: string): never {
  throw new ArchiveValidationError(code + ": " + message);
}

function timestampMillis(value: unknown): number | undefined {
  if (typeof value !== "string") return undefined;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : undefined;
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

function containsUnredactedSecret(value: string): boolean {
  return UNREDACTED_SECRET.test(value.replace(/\[REDACTED(?: [A-Z]+)*\]/g, ""));
}

function isSafeOpaqueReferenceId(value: string): boolean {
  return value.length >= 1 && value.length <= 128 && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value) &&
    !containsUnredactedSecret(value);
}

function isSafeManualEvidenceReference(reference: string): boolean {
  if (reference.length > 2048 || containsUnredactedSecret(reference)) return false;
  const namedReference = /^(?:manual|review):([A-Za-z0-9][A-Za-z0-9._-]{0,127})$/.exec(reference);
  if (namedReference) return isSafeOpaqueReferenceId(namedReference[1]);
  if (/^sha256:[0-9a-f]{64}$/.test(reference)) return true;
  if (/^https:\/\/[A-Za-z0-9.-]+(?::[0-9]{1,5})?(?:\/[A-Za-z0-9._~/-]*)?$/.test(reference)) {
    try {
      const url = new URL(reference);
      return url.protocol === "https:" && url.username.length === 0 && url.password.length === 0 &&
        url.search.length === 0 && url.hash.length === 0;
    } catch {
      return false;
    }
  }
  if (reference.startsWith("file:")) {
    const path = reference.slice("file:".length);
    return path.length > 0 && path.length <= 256 && /^[A-Za-z0-9._/-]+$/.test(path) &&
      !path.startsWith("/") && path.split("/").every(part => part.length > 0 && part !== "." && part !== "..");
  }
  return false;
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

function readOptionalFile(root: string, path: string, stableRoot?: SecureProjectRoot): SecureFileSnapshot | null {
  const safePath = safeRelativePath(path, "Archive file path");
  try {
    return readSecureProjectFile(root, safePath, true, stableRoot);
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
      typeof check.status === "string" && typeof check.runId === "string" &&
      (check.reason === undefined || typeof check.reason === "string" && !containsUnredactedSecret(check.reason))) ||
      !Array.isArray(report.redactedLogs) || !Array.isArray(report.acceptanceCriteria) ||
      !Array.isArray(report.acceptanceEvidence) || !Array.isArray(report.changedPaths) ||
      !Array.isArray(report.writePaths) || !Array.isArray(report.outOfScopePaths) || !Array.isArray(report.blockers) ||
      !report.redactedLogs.every(isObject) || !report.acceptanceCriteria.every(item => isObject(item) &&
        typeof item.criterionId === "string" && typeof item.evidenceType === "string") ||
      !report.acceptanceEvidence.every(isObject) || !report.changedPaths.every(path => typeof path === "string") ||
      !report.writePaths.every(path => typeof path === "string") || !report.outOfScopePaths.every(path => typeof path === "string") ||
      !Array.isArray(report.blockers) || !report.blockers.every(isObject) ||
      !isObject(report.humanAcceptance) || typeof report.runId !== "string" || !isSafeOpaqueReferenceId(report.runId) ||
      report.schemaVersion !== 1 || report.changeId !== expected.changeId || report.taskId !== task.id ||
      report.approvalDigest !== expected.digest || report.baseCommit !== expected.baseCommit ||
      report.reviewedRef !== expected.evaluatedRef || report.evaluatedRef !== expected.evaluatedRef) {
    fail("ARCHIVE_EVIDENCE_STALE", "Verification report is not bound to the accepted scope and current ref: " + reference + ".");
  }
  const reportStartedAt = timestampMillis(report.startedAt);
  const reportCompletedAt = timestampMillis(report.completedAt);
  if (reportStartedAt === undefined || reportCompletedAt === undefined || reportCompletedAt < reportStartedAt) {
    fail("ARCHIVE_EVIDENCE_INVALID", "Verification report has an invalid time window: " + reference + ".");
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
        containsUnredactedSecret(report.testFirstEvidence.reason) ||
        typeof report.testFirstEvidence.reviewRef !== "string" || !isSafeManualEvidenceReference(report.testFirstEvidence.reviewRef)) {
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
        containsUnredactedSecret(log.content)) {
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
      const checkStartedAt = timestampMillis(result.startedAt);
      const checkFinishedAt = timestampMillis(result.finishedAt);
      const checkObservedAt = timestampMillis(result.observedAt);
      if (checkStartedAt === undefined || checkFinishedAt === undefined || checkObservedAt === undefined ||
          checkFinishedAt < checkStartedAt || checkStartedAt < reportStartedAt || checkFinishedAt > reportCompletedAt ||
          checkObservedAt < checkFinishedAt || checkObservedAt > reportCompletedAt ||
          checkFinishedAt - checkStartedAt > (step.timeoutMs as number)) {
        fail("ARCHIVE_EVIDENCE_INVALID", "A passing check has an invalid timestamp or falls outside the verification window: " + checkId + ".");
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
        } else if (!isSafeManualEvidenceReference(evidenceRef)) {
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

function canonicalVerificationReport(report: VerificationReport): VerificationReport {
  const checks = report.checks.map(check => ({
    runId: check.runId,
    baseCommit: check.baseCommit,
    evaluatedRef: check.evaluatedRef,
    checkId: check.checkId,
    step: check.step,
    commandDigest: check.commandDigest,
    status: check.status,
    startedAt: check.startedAt,
    finishedAt: check.finishedAt,
    observedAt: check.observedAt,
    exitCode: check.exitCode,
    ...(check.redactedLogRef === undefined ? {} : { redactedLogRef: check.redactedLogRef }),
    ...(check.reason === undefined ? {} : { reason: check.reason }),
  }));
  const testFirstEvidence = report.testFirstEvidence?.kind === "test-first"
    ? {
        kind: report.testFirstEvidence.kind,
        testCommit: report.testFirstEvidence.testCommit,
        testPath: report.testFirstEvidence.testPath,
        implementationCommit: report.testFirstEvidence.implementationCommit,
        implementationPath: report.testFirstEvidence.implementationPath,
      }
    : report.testFirstEvidence?.kind === "reviewed-exception"
      ? {
          kind: report.testFirstEvidence.kind,
          reviewer: report.testFirstEvidence.reviewer,
          reason: report.testFirstEvidence.reason,
          reviewRef: report.testFirstEvidence.reviewRef,
        }
      : undefined;
  return {
    schemaVersion: report.schemaVersion,
    runId: report.runId,
    changeId: report.changeId,
    taskId: report.taskId,
    approvalDigest: report.approvalDigest,
    baseCommit: report.baseCommit,
    reviewedRef: report.reviewedRef,
    evaluatedRef: report.evaluatedRef,
    startedAt: report.startedAt,
    completedAt: report.completedAt,
    automatedStatus: report.automatedStatus,
    readyForHumanReview: report.readyForHumanReview,
    humanAcceptance: {
      status: report.humanAcceptance.status,
      evaluatedRef: report.humanAcceptance.evaluatedRef,
    },
    checks,
    redactedLogs: report.redactedLogs.map(log => ({ ref: log.ref, redacted: log.redacted, content: log.content })),
    changedPaths: [...report.changedPaths],
    writePaths: [...report.writePaths],
    outOfScopePaths: [...report.outOfScopePaths],
    evaluatedTreeClean: report.evaluatedTreeClean,
    scopeDiffVerified: report.scopeDiffVerified,
    verificationDeadlineMet: report.verificationDeadlineMet,
    acceptanceCriteria: report.acceptanceCriteria.map(item => ({ criterionId: item.criterionId, evidenceType: item.evidenceType })),
    acceptanceEvidence: report.acceptanceEvidence.map(item => ({
      criterionId: item.criterionId,
      evidenceType: item.evidenceType,
      evidenceRefs: [...item.evidenceRefs],
    })),
    ...(testFirstEvidence === undefined ? {} : { testFirstEvidence }),
    testFirstEvidenceValidated: report.testFirstEvidenceValidated,
    blockers: report.blockers.map(blocker => ({
      code: blocker.code,
      message: blocker.message,
      ...(blocker.references === undefined ? {} : { references: [...blocker.references] }),
    })),
  };
}

function planWrite(root: string, path: string, kind: ArchivePlanWrite["kind"], content: string, stableRoot?: SecureProjectRoot): ArchivePlanWrite | null {
  const existing = readOptionalFile(root, path, stableRoot);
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
export function planArchive(
  request: ArchivePlanRequest,
  verifiedBaseSnapshots: VerifiedArchiveBaseSnapshots,
  transaction?: ArchiveTransactionContext,
): ArchivePlan {
  if (!verifiedBaseSnapshots || typeof verifiedBaseSnapshots.get !== "function") {
    fail("ARCHIVE_BASE_INVALID", "Git-verified baseline snapshots are required before archive planning.");
  }
  if (!request || typeof request !== "object" || !Array.isArray(request.specTargets) || !Array.isArray(request.verificationReports)) {
    fail("ARCHIVE_REQUEST_INVALID", "Archive request must include capability targets and verification reports.");
  }
  const root = request.root;
  const stableRoot = transaction ? transactionRoot(root, transaction) : undefined;
  const paths = request.paths;
  const loaded = loadChange(root, paths, stableRoot);
  const changeId = loaded.change.changeId;
  const baseCommit = loaded.change.baseCommit;
  if (typeof changeId !== "string" || typeof baseCommit !== "string" || !FULL_SHA.test(baseCommit)) {
    fail("ARCHIVE_CHANGE_INVALID", "The validated change has no valid ID or base commit.");
  }
  const inputSnapshots = new Map<string, Buffer>();
  for (const path of loaded.boundFiles) {
    const snapshot = readOptionalFile(root, path, stableRoot);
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
    stableRoot,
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
    const verifiedBaseSnapshot = verifiedBaseSnapshots?.get(targetPath);
    if (!verifiedBaseSnapshot) {
      fail("ARCHIVE_BASE_INVALID", "A Git-verified baseline snapshot is required for " + targetPath + ".");
    }
    if (target.baseSnapshot.commit !== baseCommit || verifiedBaseSnapshot.commit !== baseCommit ||
        target.baseSnapshot.content !== verifiedBaseSnapshot.content) {
      fail("ARCHIVE_BASE_INVALID", "The specification base snapshot is not from the approved change base: " + targetPath + ".");
    }
    const current = readOptionalFile(root, targetPath, stableRoot);
    const baseContent = verifiedBaseSnapshot.content ?? capabilityBaseline(baseline, target.capability);
    const baseBytes = verifiedBaseSnapshot.content === null ? null : Buffer.from(verifiedBaseSnapshot.content, "utf8");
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
    const write = planWrite(root, targetPath, "specification", resultingSpec, stableRoot);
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
    const write = planWrite(root, archiveDirectory + "/" + destination, "archive-artifact", content, stableRoot);
    if (write) plannedWrites.push(write);
    else unchangedPaths.push(archiveDirectory + "/" + destination);
  }
  for (const [index, target] of [...request.specTargets].sort((a, b) => a.capability.localeCompare(b.capability)).entries()) {
    for (const [deltaIndex, source] of [...target.deltaPaths].sort().entries()) {
      const deltaOrdinal = target.deltaPaths.length === 1 ? "" : "-" + String(deltaIndex + 1).padStart(2, "0");
      const destination = archiveDirectory + "/deltas/" + String(index + 1).padStart(2, "0") + "-" + target.capability + deltaOrdinal + "-delta.md";
      const content = readBoundText(source);
      const write = planWrite(root, destination, "archive-artifact", content, stableRoot);
      if (write) plannedWrites.push(write);
      else unchangedPaths.push(destination);
    }
  }
  for (const report of [...request.verificationReports].sort((a, b) => a.taskId.localeCompare(b.taskId))) {
    const destination = archiveDirectory + "/evidence/" + report.taskId + ".json";
    const write = planWrite(root, destination, "archive-artifact", jsonText(canonicalVerificationReport(report)), stableRoot);
    if (write) plannedWrites.push(write);
    else unchangedPaths.push(destination);
  }
  const acceptanceText = jsonText(request.acceptanceRecord);
  const acceptanceWrite = planWrite(root, archiveDirectory + "/acceptance.json", "archive-artifact", acceptanceText, stableRoot);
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
    if (computeChangeDigest(root, loaded.boundFiles, stableRoot) !== loaded.digest) {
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

function writeTemporaryFile(parent: SecureParentHandle, name: string, content: Buffer | string, mode: number): string {
  const tempPath = secureDescriptorChildPath(parent.directoryFd, name);
  let fd: number | undefined;
  try {
    fd = openSync(tempPath, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, mode);
    fchmodSync(fd, mode);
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
    return { content, mode: Number(before.mode & 0o777n), dev: before.dev, ino: before.ino };
  } catch (error) {
    if (error instanceof ArchiveValidationError) throw error;
    fail("ARCHIVE_PATH_READ_FAILED", error instanceof Error ? error.message : "Unable to read archive file: " + path + ".");
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

function boundInputsMatch(root: string, plan: ArchivePlan, stableRoot?: SecureProjectRoot): boolean {
  return plan.boundInputHashes.every(input => {
    const current = readSecureProjectFile(root, input.path, true, stableRoot);
    return current !== null && sha256(current.content) === input.sha256;
  });
}

function currentHash(root: string, path: string, stableRoot?: SecureProjectRoot): string | null {
  const current = readOptionalFile(root, path, stableRoot);
  return current ? sha256(current.content) : null;
}

function errno(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function exactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  return actual.length === expected.length && actual.every((key, index) => key === expected[index]);
}

function siblingPath(path: string, name: string): string {
  const slash = path.lastIndexOf("/");
  return slash < 0 ? name : path.slice(0, slash + 1) + name;
}

function siblingName(path: string): string {
  const slash = path.lastIndexOf("/");
  return slash < 0 ? path : path.slice(slash + 1);
}

function archiveOutputPath(path: string, changeId: string): boolean {
  if (/^\.grimoire\/specs\/[a-z0-9][a-z0-9-]*\/spec\.md$/.test(path)) return true;
  const prefix = ".grimoire/changes/archive/" + changeId + "/";
  if (!path.startsWith(prefix)) return false;
  const artifact = path.slice(prefix.length);
  return ["change.json", "proposal.md", "baseline.md", "design.md", "plan.md", "tasks.json", "acceptance.json"].includes(artifact) ||
    /^deltas\/\d{2}-[a-z0-9][a-z0-9-]*-delta\.md$/.test(artifact) ||
    /^evidence\/T[A-Za-z0-9_-]+\.json$/.test(artifact);
}

function parseTransactionJournal(content: Buffer): ArchiveTransactionJournal {
  let parsed: unknown;
  try { parsed = JSON.parse(content.toString("utf8")); } catch { fail("ARCHIVE_RECOVERY_INVALID", "Archive recovery journal is not valid JSON."); }
  if (!record(parsed) || !exactKeys(parsed, ["schemaVersion", "transactionId", "changeId", "writes"]) ||
      parsed.schemaVersion !== 1 || typeof parsed.transactionId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(parsed.transactionId) ||
      typeof parsed.changeId !== "string" || !/^chg-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(parsed.changeId) ||
      !Array.isArray(parsed.writes) || parsed.writes.length === 0) {
    fail("ARCHIVE_RECOVERY_INVALID", "Archive recovery journal has an unsupported shape.");
  }
  const paths = new Set<string>();
  const writes: ArchiveTransactionJournalWrite[] = [];
  for (const [index, value] of parsed.writes.entries()) {
    if (!record(value) || !exactKeys(value, ["path", "beforeSha256", "beforeContentBase64", "beforeMode", "afterSha256", "afterMode", "afterDev", "afterIno", "temporaryPath"]) ||
        typeof value.path !== "string" || typeof value.temporaryPath !== "string" ||
        !(value.beforeSha256 === null || /^[0-9a-f]{64}$/.test(String(value.beforeSha256))) ||
        !(value.afterSha256 && /^[0-9a-f]{64}$/.test(String(value.afterSha256))) ||
        !(value.beforeContentBase64 === null || typeof value.beforeContentBase64 === "string") ||
        !(value.beforeMode === null || Number.isSafeInteger(value.beforeMode)) || !Number.isSafeInteger(value.afterMode) ||
        typeof value.afterDev !== "string" || !/^(?:0|[1-9][0-9]*)$/.test(value.afterDev) ||
        typeof value.afterIno !== "string" || !/^(?:0|[1-9][0-9]*)$/.test(value.afterIno)) {
      fail("ARCHIVE_RECOVERY_INVALID", "Archive recovery journal contains a malformed write entry.");
    }
    const path = safeRelativePath(value.path, "Archive recovery destination");
    if (!archiveOutputPath(path, parsed.changeId) || paths.has(path)) {
      fail("ARCHIVE_RECOVERY_INVALID", "Archive recovery journal contains an unauthorized or duplicate destination: " + path + ".");
    }
    paths.add(path);
    const temporaryPath = siblingPath(path, ".grim-archive-" + parsed.transactionId + "-" + String(index + 1) + ".tmp");
    if (value.temporaryPath !== temporaryPath) fail("ARCHIVE_RECOVERY_INVALID", "Archive recovery journal contains an invalid staging path.");
    if (value.beforeSha256 === null) {
      if (value.beforeContentBase64 !== null || value.beforeMode !== null) {
        fail("ARCHIVE_RECOVERY_INVALID", "Archive recovery journal has inconsistent absent-file metadata.");
      }
    } else {
      if (typeof value.beforeContentBase64 !== "string" || !Number.isSafeInteger(value.beforeMode) ||
          (value.beforeMode as number) < 0 || (value.beforeMode as number) > 0o777) {
        fail("ARCHIVE_RECOVERY_INVALID", "Archive recovery journal has invalid before-image metadata.");
      }
      const before = Buffer.from(value.beforeContentBase64, "base64");
      if (before.toString("base64") !== value.beforeContentBase64 || sha256(before) !== value.beforeSha256) {
        fail("ARCHIVE_RECOVERY_INVALID", "Archive recovery journal before-image digest does not match.");
      }
    }
    if ((value.afterMode as number) < 0 || (value.afterMode as number) > 0o777 ||
        value.beforeSha256 === value.afterSha256) {
      fail("ARCHIVE_RECOVERY_INVALID", "Archive recovery journal has invalid after-image metadata.");
    }
    writes.push(value as unknown as ArchiveTransactionJournalWrite);
  }
  return {
    schemaVersion: 1,
    transactionId: parsed.transactionId,
    changeId: parsed.changeId,
    writes,
  };
}

interface ArchiveLockRecord {
  schemaVersion: 1;
  pid: number;
  hostname: string;
  token: string;
}

function parseArchiveLock(content: Buffer): ArchiveLockRecord | null {
  try {
    const parsed: unknown = JSON.parse(content.toString("utf8"));
    if (!record(parsed) || !exactKeys(parsed, ["schemaVersion", "pid", "hostname", "token"]) ||
        parsed.schemaVersion !== 1 || !Number.isSafeInteger(parsed.pid) || (parsed.pid as number) < 1 ||
        typeof parsed.hostname !== "string" || parsed.hostname.length === 0 ||
        typeof parsed.token !== "string" || parsed.token.length < 16) return null;
    return parsed as unknown as ArchiveLockRecord;
  } catch {
    return null;
  }
}

function childPath(parent: SecureParentHandle, name: string): string {
  return secureDescriptorChildPath(parent.directoryFd, name);
}

function readChildAt(parent: SecureParentHandle, name: string, optional = false): FileSnapshot | null {
  const child: SecureParentHandle = {
    directoryFd: parent.directoryFd,
    leaf: name,
    leafPath: childPath(parent, name),
    close() {},
  };
  return readAt(child, name, optional);
}

function sameSnapshot(left: FileSnapshot | null, right: FileSnapshot): boolean {
  return left !== null && left.dev === right.dev && left.ino === right.ino && left.mode === right.mode &&
    left.content.equals(right.content);
}

function unlinkOwnedChild(parent: SecureParentHandle, name: string, expected: FileSnapshot): boolean {
  const current = readChildAt(parent, name, true);
  if (!sameSnapshot(current, expected)) return false;
  const path = childPath(parent, name);
  const pathInfo = lstatSync(path, { bigint: true });
  if (pathInfo.isSymbolicLink() || !pathInfo.isFile() || pathInfo.dev !== expected.dev || pathInfo.ino !== expected.ino) return false;
  unlinkSync(path);
  fsyncSync(parent.directoryFd);
  return true;
}

function installLockChild(parent: SecureParentHandle, name: string, content: string): FileSnapshot {
  const temporaryName = name + "-" + randomUUID() + ".tmp";
  const temporaryPath = writeTemporaryFile(parent, temporaryName, content, 0o600);
  try {
    try {
      linkSync(temporaryPath, childPath(parent, name));
    } catch (error) {
      if (errno(error, "EEXIST")) {
        const existing = readChildAt(parent, name, true);
        const lock = existing ? parseArchiveLock(existing.content) : null;
        if (lock && lock.hostname === hostname()) {
          try { process.kill(lock.pid, 0); }
          catch (killError) {
            if (errno(killError, "ESRCH")) {
              fail("ARCHIVE_LOCK_STALE", "A stale archive lock-acquisition fence remains; inspect it and remove it only after confirming no archive process is running.");
            }
          }
        }
        fail("ARCHIVE_BUSY", "Another archive transaction is acquiring or owns the project lock.");
      }
      throw error;
    }
    fsyncSync(parent.directoryFd);
    const installed = readChildAt(parent, name);
    if (!installed || installed.content.toString("utf8") !== content) {
      fail("ARCHIVE_LOCK_FAILED", "The archive transaction lock changed while it was acquired.");
    }
    return installed;
  } finally {
    try { unlinkSync(temporaryPath); } catch { /* hard-link cleanup already completed */ }
  }
}

function acquireArchiveLock(root: string, stableRoot?: SecureProjectRoot): () => void {
  const parent = openSecureParent(root, ARCHIVE_LOCK_PATH, false, undefined, stableRoot);
  if (!parent) fail("ARCHIVE_ROOT_INVALID", "The project control directory is unavailable.");
  const gateName = siblingName(ARCHIVE_LOCK_ACQUIRE_PATH);
  const lockName = siblingName(ARCHIVE_LOCK_PATH);
  const gateContent = JSON.stringify({ schemaVersion: 1, pid: process.pid, hostname: hostname(), token: randomUUID() }) + "\n";
  let gate: FileSnapshot | undefined;
  let installed: FileSnapshot | undefined;
  try {
    // Every acquisition and stale-owner cleanup passes through this atomic fence.
    gate = installLockChild(parent, gateName, gateContent);
    const existing = readChildAt(parent, lockName, true);
    if (existing) {
      const lock = parseArchiveLock(existing.content);
      if (!lock || lock.hostname !== hostname()) fail("ARCHIVE_BUSY", "Another archive transaction owns the project lock.");
      let stale = false;
      try { process.kill(lock.pid, 0); } catch (killError) { stale = errno(killError, "ESRCH"); }
      if (!stale) fail("ARCHIVE_BUSY", "Another archive transaction is already running.");
      const confirmed = readChildAt(parent, lockName, true);
      if (!sameSnapshot(confirmed, existing)) {
        fail("ARCHIVE_BUSY", "The archive lock changed while stale ownership was being checked.");
      }
      const stalePath = childPath(parent, lockName);
      const pathInfo = lstatSync(stalePath, { bigint: true });
      if (pathInfo.isSymbolicLink() || !pathInfo.isFile() || pathInfo.dev !== existing.dev || pathInfo.ino !== existing.ino) {
        fail("ARCHIVE_BUSY", "The archive lock changed while stale ownership was being checked.");
      }
      unlinkSync(stalePath);
      fsyncSync(parent.directoryFd);
    }
    const lockContent = JSON.stringify({ schemaVersion: 1, pid: process.pid, hostname: hostname(), token: randomUUID() }) + "\n";
    installed = installLockChild(parent, lockName, lockContent);
    if (!unlinkOwnedChild(parent, gateName, gate)) {
      fail("ARCHIVE_LOCK_FAILED", "The archive acquisition fence changed before release.");
    }
    gate = undefined;
    const ownedLock = installed;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      try { unlinkOwnedChild(parent, lockName, ownedLock); }
      catch { /* stale locks are inspected under the acquisition fence by the next invocation */ }
      finally { parent.close(); }
    };
  } catch (error) {
    if (installed) {
      try { unlinkOwnedChild(parent, lockName, installed); } catch { /* preserve a changed lock */ }
    }
    if (gate) {
      try { unlinkOwnedChild(parent, gateName, gate); } catch { /* preserve a changed fence */ }
    }
    parent.close();
    if (error instanceof ArchiveValidationError) throw error;
    fail("ARCHIVE_LOCK_FAILED", "Unable to acquire the archive transaction lock.");
  }
}

function createTransactionJournal(root: string, journal: ArchiveTransactionJournal, stableRoot?: SecureProjectRoot): FileSnapshot {
  const parent = openSecureParent(root, ARCHIVE_TRANSACTION_PATH, false, undefined, stableRoot);
  if (!parent) fail("ARCHIVE_ROOT_INVALID", "The project control directory is unavailable.");
  const tempName = ".grim-archive-journal-" + journal.transactionId + ".tmp";
  const tempPath = writeTemporaryFile(parent, tempName, jsonText(journal), 0o600);
  try {
    try {
      linkSync(tempPath, parent.leafPath);
    } catch (error) {
      if (errno(error, "EEXIST")) fail("ARCHIVE_RECOVERY_REQUIRED", "A prior archive transaction must be recovered before applying another.");
      throw error;
    }
    unlinkSync(tempPath);
    fsyncSync(parent.directoryFd);
    const installed = readAt(parent, ARCHIVE_TRANSACTION_PATH);
    if (!installed || !installed.content.equals(Buffer.from(jsonText(journal)))) {
      fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal changed while it was created.");
    }
    return installed;
  } finally {
    try { unlinkSync(tempPath); } catch { /* link cleanup already completed */ }
    parent.close();
  }
}

function currentSnapshot(root: string, path: string, stableRoot?: SecureProjectRoot): FileSnapshot | null {
  const parent = openSecureParent(root, path, false, undefined, stableRoot);
  if (!parent) return null;
  try { return readAt(parent, path, true); } finally { parent.close(); }
}

function matchesBefore(entry: ArchiveTransactionJournalWrite, current: FileSnapshot | null): boolean {
  if (entry.beforeSha256 === null) return current === null;
  return current !== null && sha256(current.content) === entry.beforeSha256 && current.mode === entry.beforeMode;
}

function matchesAfter(entry: ArchiveTransactionJournalWrite, current: FileSnapshot | null): boolean {
  return current !== null && sha256(current.content) === entry.afterSha256 && current.mode === entry.afterMode &&
    current.dev === BigInt(entry.afterDev) && current.ino === BigInt(entry.afterIno);
}

function unlinkSecureProjectFile(
  root: string,
  path: string,
  expected: Readonly<{ sha256: string; mode: number; dev?: bigint; ino?: bigint }>,
  stableRoot?: SecureProjectRoot,
): void {
  const parent = openSecureParent(root, path, false, undefined, stableRoot);
  if (!parent) return;
  try {
    const current = readAt(parent, path, true);
    if (!current) return;
    const pathInfo = lstatSync(parent.leafPath, { bigint: true });
    if (pathInfo.isSymbolicLink() || !pathInfo.isFile() || pathInfo.dev !== current.dev || pathInfo.ino !== current.ino ||
        sha256(current.content) !== expected.sha256 || current.mode !== expected.mode ||
        (expected.dev !== undefined && current.dev !== expected.dev) ||
        (expected.ino !== undefined && current.ino !== expected.ino) ||
        !secureParentMatches(root, path, parent.directoryFd, stableRoot)) {
      fail("ARCHIVE_RECOVERY_CONFLICT", "A transaction staging file changed during cleanup: " + path + ".");
    }
    unlinkSync(parent.leafPath);
    fsyncSync(parent.directoryFd);
  } finally {
    parent.close();
  }
}

function restorePendingJournalCleanup(root: string, stableRoot?: SecureProjectRoot): void {
  const parent = openSecureParent(root, ARCHIVE_TRANSACTION_PATH, false, undefined, stableRoot);
  if (!parent) return;
  const activeName = siblingName(ARCHIVE_TRANSACTION_PATH);
  const cleanupName = siblingName(ARCHIVE_TRANSACTION_CLEANUP_PATH);
  try {
    const active = readChildAt(parent, activeName, true);
    const pending = readChildAt(parent, cleanupName, true);
    if (!pending) return;
    if (active) {
      if (!sameSnapshot(active, pending) || !unlinkOwnedChild(parent, cleanupName, pending)) {
        fail("ARCHIVE_RECOVERY_CONFLICT", "A pending journal cleanup conflicts with the active recovery journal.");
      }
      return;
    }
    parseTransactionJournal(pending.content);
    try {
      linkSync(childPath(parent, cleanupName), childPath(parent, activeName));
    } catch {
      fail("ARCHIVE_RECOVERY_CONFLICT", "A pending journal cleanup could not be restored to the active journal path.");
    }
    fsyncSync(parent.directoryFd);
    if (!sameSnapshot(readChildAt(parent, activeName, true), pending) || !unlinkOwnedChild(parent, cleanupName, pending)) {
      fail("ARCHIVE_RECOVERY_CONFLICT", "A pending journal cleanup changed while it was restored.");
    }
  } finally {
    parent.close();
  }
}

function removeTransactionJournal(
  root: string,
  transactionId: string,
  expected: FileSnapshot,
  stableRoot?: SecureProjectRoot,
): void {
  const parent = openSecureParent(root, ARCHIVE_TRANSACTION_PATH, false, undefined, stableRoot);
  if (!parent) fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal parent disappeared during cleanup.");
  try {
    const cleanupName = siblingName(ARCHIVE_TRANSACTION_CLEANUP_PATH);
    if (readChildAt(parent, cleanupName, true)) {
      fail("ARCHIVE_RECOVERY_CONFLICT", "A prior journal cleanup must be recovered before deleting this journal.");
    }
    const current = readAt(parent, ARCHIVE_TRANSACTION_PATH, true);
    if (!current || !sameSnapshot(current, expected) || !secureParentMatches(root, ARCHIVE_TRANSACTION_PATH, parent.directoryFd, stableRoot)) {
      fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal changed during cleanup.");
    }
    const journal = parseTransactionJournal(current.content);
    if (journal.transactionId !== transactionId) {
      fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal changed during cleanup.");
    }
    const pathInfo = lstatSync(parent.leafPath, { bigint: true });
    if (pathInfo.isSymbolicLink() || !pathInfo.isFile() || pathInfo.dev !== current.dev || pathInfo.ino !== current.ino) {
      fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal changed during cleanup.");
    }
    // Pin the journal under a recovery name before removing the active link. A crash can restore
    // this link, and byte changes racing cleanup remain available for conflict reporting.
    const cleanupPath = childPath(parent, cleanupName);
    try {
      linkSync(parent.leafPath, cleanupPath);
    } catch {
      fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal could not be pinned for cleanup.");
    }
    fsyncSync(parent.directoryFd);
    const pinned = readChildAt(parent, cleanupName);
    const activeAgain = readAt(parent, ARCHIVE_TRANSACTION_PATH, true);
    if (!sameSnapshot(pinned, expected) || !sameSnapshot(activeAgain, expected)) {
      if (pinned && !activeAgain) {
        try {
          linkSync(cleanupPath, parent.leafPath);
          fsyncSync(parent.directoryFd);
        } catch { /* preserve the changed journal under its recovery name */ }
      } else if (pinned && sameSnapshot(activeAgain, pinned)) {
        try { unlinkOwnedChild(parent, cleanupName, pinned!); } catch { /* preserve a changed recovery file */ }
      }
      fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal changed while it was pinned for cleanup.");
    }
    const pinnedPathInfo = lstatSync(cleanupPath, { bigint: true });
    if (pinnedPathInfo.isSymbolicLink() || !pinnedPathInfo.isFile() ||
        pinnedPathInfo.dev !== expected.dev || pinnedPathInfo.ino !== expected.ino) {
      fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal changed while it was pinned for cleanup.");
    }
    const activePathInfo = lstatSync(parent.leafPath, { bigint: true });
    if (activePathInfo.isSymbolicLink() || !activePathInfo.isFile() ||
        activePathInfo.dev !== expected.dev || activePathInfo.ino !== expected.ino) {
      fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal changed during cleanup.");
    }
    unlinkSync(parent.leafPath);
    fsyncSync(parent.directoryFd);
    const afterUnlink = readChildAt(parent, cleanupName);
    if (!sameSnapshot(afterUnlink, expected)) {
      let restored = false;
      try {
        linkSync(cleanupPath, parent.leafPath);
        fsyncSync(parent.directoryFd);
        restored = true;
      } catch { /* keep the quarantined journal if a new active path already exists */ }
      fail("ARCHIVE_RECOVERY_CONFLICT", restored
        ? "The archive recovery journal changed during cleanup and was restored."
        : "The archive recovery journal changed during cleanup and was preserved at " + ARCHIVE_TRANSACTION_CLEANUP_PATH + ".");
    }
    const cleanupPathInfo = lstatSync(cleanupPath, { bigint: true });
    if (cleanupPathInfo.isSymbolicLink() || !cleanupPathInfo.isFile() ||
        cleanupPathInfo.dev !== expected.dev || cleanupPathInfo.ino !== expected.ino) {
      fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal changed during cleanup and was preserved at " + ARCHIVE_TRANSACTION_CLEANUP_PATH + ".");
    }
    const cleanupFd = openSync(cleanupPath, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const pinnedInfo = fstatSync(cleanupFd, { bigint: true });
      if (!pinnedInfo.isFile() || pinnedInfo.dev !== expected.dev || pinnedInfo.ino !== expected.ino ||
          Number(pinnedInfo.mode & 0o777n) !== expected.mode) {
        fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal changed during cleanup.");
      }
      unlinkSync(cleanupPath);
      fsyncSync(parent.directoryFd);
      const beforeRead = fstatSync(cleanupFd, { bigint: true });
      const finalContent = readFileSync(cleanupFd);
      const finalInfo = fstatSync(cleanupFd, { bigint: true });
      const unchanged = beforeRead.dev === expected.dev && beforeRead.ino === expected.ino &&
        finalInfo.dev === expected.dev && finalInfo.ino === expected.ino &&
        Number(finalInfo.mode & 0o777n) === expected.mode && beforeRead.size === finalInfo.size &&
        pinnedInfo.mtimeNs === finalInfo.mtimeNs && finalContent.length === Number(finalInfo.size) &&
        finalContent.equals(expected.content);
      if (!unchanged) {
        const restoreName = ".grim-archive-journal-restore-" + randomUUID() + ".tmp";
        const restorePath = writeTemporaryFile(parent, restoreName, finalContent, Number(finalInfo.mode & 0o777n));
        try {
          linkSync(restorePath, parent.leafPath);
          fsyncSync(parent.directoryFd);
          try { unlinkSync(restorePath); } catch { /* the active link preserves the journal */ }
          fsyncSync(parent.directoryFd);
          fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal changed during cleanup and was restored.");
        } catch (error) {
          if (error instanceof ArchiveValidationError) throw error;
          fail("ARCHIVE_RECOVERY_CONFLICT", "The archive recovery journal changed during cleanup and was preserved at " + restoreName + ".");
        }
      }
    } finally {
      closeSync(cleanupFd);
    }
  } finally {
    parent.close();
  }
}

function recoverArchiveTransactionUnlocked(
  root: string,
  completeIfAllApplied: boolean,
  stableRoot?: SecureProjectRoot,
): ArchiveTransactionRecovery {
  restorePendingJournalCleanup(root, stableRoot);
  const snapshot = currentSnapshot(root, ARCHIVE_TRANSACTION_PATH, stableRoot);
  if (!snapshot) return "none";
  const journal = parseTransactionJournal(snapshot.content);
  const current = journal.writes.map(entry => currentSnapshot(root, entry.path, stableRoot));
  const before = journal.writes.map((entry, index) => matchesBefore(entry, current[index]));
  const after = journal.writes.map((entry, index) => matchesAfter(entry, current[index]));
  if (before.some((isBefore, index) => !isBefore && !after[index])) {
    fail("ARCHIVE_RECOVERY_CONFLICT", "A destination changed outside the interrupted archive transaction; the journal was preserved.");
  }
  const allApplied = after.every(Boolean);
  if (allApplied && completeIfAllApplied) {
    for (const entry of journal.writes) {
      unlinkSecureProjectFile(root, entry.temporaryPath, {
        sha256: entry.afterSha256,
        mode: entry.afterMode,
        dev: BigInt(entry.afterDev),
        ino: BigInt(entry.afterIno),
      }, stableRoot);
    }
    removeTransactionJournal(root, journal.transactionId, snapshot, stableRoot);
    return "completed";
  }

  for (let index = journal.writes.length - 1; index >= 0; index -= 1) {
    const entry = journal.writes[index];
    if (before[index]) continue;
    const parent = openSecureParent(root, entry.path, false, undefined, stableRoot);
    if (!parent) fail("ARCHIVE_RECOVERY_CONFLICT", "A destination parent disappeared during archive recovery.");
    try {
      const latest = readAt(parent, entry.path, true);
      if (matchesBefore(entry, latest)) continue;
      if (!matchesAfter(entry, latest)) fail("ARCHIVE_RECOVERY_CONFLICT", "A destination changed during archive recovery: " + entry.path + ".");
      if (entry.beforeSha256 === null) {
        const pathInfo = lstatSync(parent.leafPath, { bigint: true });
        if (pathInfo.dev !== latest!.dev || pathInfo.ino !== latest!.ino || !secureParentMatches(root, entry.path, parent.directoryFd, stableRoot)) {
          fail("ARCHIVE_RECOVERY_CONFLICT", "A destination changed during archive recovery: " + entry.path + ".");
        }
        unlinkSync(parent.leafPath);
        fsyncSync(parent.directoryFd);
      } else {
        const recoveryName = ".grim-archive-" + journal.transactionId + "-" + String(index + 1) + "-" + randomUUID() + ".rollback.tmp";
        const recoveryPath = siblingPath(entry.path, recoveryName);
        const original = Buffer.from(entry.beforeContentBase64!, "base64");
        const tempPath = writeTemporaryFile(parent, recoveryName, original, entry.beforeMode!);
        const confirm = readAt(parent, entry.path, true);
        const pathInfo = lstatSync(parent.leafPath, { bigint: true });
        if (!matchesAfter(entry, confirm) || !confirm || pathInfo.isSymbolicLink() || !pathInfo.isFile() ||
            pathInfo.dev !== confirm.dev || pathInfo.ino !== confirm.ino ||
            !secureParentMatches(root, entry.path, parent.directoryFd, stableRoot)) {
          fail("ARCHIVE_RECOVERY_CONFLICT", "A destination changed during archive recovery: " + entry.path + ".");
        }
        const stagedPathInfo = lstatSync(tempPath, { bigint: true });
        const staged = readChildAt(parent, recoveryName);
        if (!staged || sha256(staged.content) !== entry.beforeSha256 || staged.mode !== entry.beforeMode ||
            stagedPathInfo.isSymbolicLink() || !stagedPathInfo.isFile() ||
            stagedPathInfo.dev !== staged.dev || stagedPathInfo.ino !== staged.ino ||
            !secureParentMatches(root, recoveryPath, parent.directoryFd, stableRoot)) {
          fail("ARCHIVE_RECOVERY_CONFLICT", "The rollback staging file changed before replacement: " + recoveryPath + ".");
        }
        renameSync(tempPath, parent.leafPath);
        fsyncSync(parent.directoryFd);
      }
    } finally {
      parent.close();
    }
  }
  for (const entry of journal.writes) {
    unlinkSecureProjectFile(root, entry.temporaryPath, {
      sha256: entry.afterSha256,
      mode: entry.afterMode,
      dev: BigInt(entry.afterDev),
      ino: BigInt(entry.afterIno),
    }, stableRoot);
  }
  removeTransactionJournal(root, journal.transactionId, snapshot, stableRoot);
  return "rolled-back";
}

/** Run planning, Git validation, apply, or recovery against one held root under the project archive lock. */
export function withArchiveTransaction<T>(
  root: string,
  action: (transaction: ArchiveTransactionContext, recovered: ArchiveTransactionRecovery) => T,
): T {
  const stableRoot = openSecureProjectRoot(root);
  let release: (() => void) | undefined;
  const transaction = Object.freeze({ root: resolve(root) });
  try {
    release = acquireArchiveLock(root, stableRoot);
    activeArchiveTransactions.set(transaction, stableRoot);
    const recovered = recoverArchiveTransactionUnlocked(root, true, stableRoot);
    return action(transaction, recovered);
  } finally {
    activeArchiveTransactions.delete(transaction);
    try { release?.(); } finally { stableRoot.close(); }
  }
}

export function assertArchiveTransactionRoot(root: string, transaction: ArchiveTransactionContext): void {
  transactionRoot(root, transaction);
}

export function archiveTransactionRootHandle(root: string, transaction: ArchiveTransactionContext): SecureProjectRoot {
  return transactionRoot(root, transaction);
}

/** Recover a transaction left by a terminated archive apply, preserving any destination changed outside that transaction. */
export function recoverArchiveTransaction(root: string): ArchiveTransactionRecovery {
  return withArchiveTransaction(root, (_transaction, recovered) => recovered);
}

function sameOriginalSnapshot(current: FileSnapshot | null, before: FileSnapshot | null): boolean {
  if (before === null) return current === null;
  return current !== null && current.dev === before.dev && current.ino === before.ino &&
    current.mode === before.mode && sha256(current.content) === sha256(before.content);
}

/** Revalidate approval inputs and apply a previously planned archive through a durable, recoverable transaction. */
export function applyArchivePlan(
  request: ArchivePlanRequest,
  plan: ArchivePlan,
  verifiedBaseSnapshots: VerifiedArchiveBaseSnapshots,
  transaction?: ArchiveTransactionContext,
): ArchiveApplyResult {
  if (transaction) {
    return applyArchivePlanLocked(request, plan, transaction, transactionRoot(request.root, transaction), verifiedBaseSnapshots);
  }
  return withArchiveTransaction(request.root, current =>
    applyArchivePlanLocked(request, plan, current, transactionRoot(request.root, current), verifiedBaseSnapshots));
}

function applyArchivePlanLocked(
  request: ArchivePlanRequest,
  plan: ArchivePlan,
  transaction: ArchiveTransactionContext,
  stableRoot: SecureProjectRoot,
  verifiedBaseSnapshots: VerifiedArchiveBaseSnapshots,
): ArchiveApplyResult {
  if (plan.schemaVersion !== 1 || !FULL_SHA.test(plan.baseCommit) || !FULL_SHA.test(plan.evaluatedRef) || !DIGEST.test(plan.approvalDigest)) {
    fail("ARCHIVE_PLAN_INVALID", "The archive plan is malformed or not bound to reviewed evidence.");
  }
  const root = request.root;
  const refreshed = planArchive(request, verifiedBaseSnapshots, transaction);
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
    if (currentHash(root, write.path, stableRoot) !== write.expectedSha256) {
      fail("ARCHIVE_PLAN_STALE", "The file changed after archive planning; no files were written: " + write.path + ".");
    }
  }
  if (!boundInputsMatch(root, plan, stableRoot)) fail("ARCHIVE_INPUT_STALE", "Approval-bound inputs changed after archive planning; no files were written.");
  if (plan.writes.length === 0) return { applied: [], unchanged: [...plan.unchangedPaths] };

  const transactionId = randomUUID();
  const original = new Map<string, FileSnapshot | null>();
  const staged = new Map<string, FileSnapshot>();
  const createdDirectories: CreatedSecureDirectory[] = [];
  const parents = new Map<string, SecureParentHandle>();
  const applied: string[] = [];
  let journalSnapshot: FileSnapshot | undefined;
  for (const write of plan.writes) {
    const parent = openSecureParent(root, write.path, false, undefined, stableRoot);
    let current: FileSnapshot | null = null;
    if (parent) {
      try { current = readAt(parent, write.path, true); } finally { parent.close(); }
    }
    if ((current ? sha256(current.content) : null) !== write.expectedSha256) {
      fail("ARCHIVE_PLAN_STALE", "The file changed before archive journaling; no files were written: " + write.path + ".");
    }
    original.set(write.path, current);
  }
  try {
    for (let index = 0; index < plan.writes.length; index += 1) {
      const write = plan.writes[index];
      const parent = openSecureParent(root, write.path, true, directory => createdDirectories.push(directory), stableRoot);
      if (!parent) fail("ARCHIVE_PATH_INVALID", "Archive parent could not be opened: " + write.path + ".");
      parents.set(write.path, parent);
      if (!secureParentMatches(root, write.path, parent.directoryFd, stableRoot)) {
        fail("ARCHIVE_PATH_CHANGED", "Archive parent changed while it was opened: " + write.path + ".");
      }
      const current = readAt(parent, write.path, true);
      if (!sameOriginalSnapshot(current, original.get(write.path) ?? null)) {
        fail("ARCHIVE_PLAN_STALE", "The destination inode or bytes changed before archive staging: " + write.path + ".");
      }
      const temporaryPath = siblingPath(write.path, ".grim-archive-" + transactionId + "-" + String(index + 1) + ".tmp");
      const temporaryName = siblingName(temporaryPath);
      const afterMode = original.get(write.path)?.mode ?? 0o644;
      writeTemporaryFile(parent, temporaryName, write.content, afterMode);
      const stage = readChildAt(parent, temporaryName, true);
      if (!stage || !stage.content.equals(Buffer.from(write.content, "utf8")) || stage.mode !== afterMode ||
          !secureParentMatches(root, temporaryPath, parent.directoryFd, stableRoot)) {
        fail("ARCHIVE_PATH_CHANGED", "Archive staging changed while it was created: " + temporaryPath + ".");
      }
      staged.set(write.path, stage);
    }

    const journal: ArchiveTransactionJournal = {
      schemaVersion: 1,
      transactionId,
      changeId: plan.changeId,
      writes: plan.writes.map((write, index) => {
        const before = original.get(write.path) ?? null;
        const after = staged.get(write.path)!;
        return {
          path: write.path,
          beforeSha256: before ? sha256(before.content) : null,
          beforeContentBase64: before ? before.content.toString("base64") : null,
          beforeMode: before?.mode ?? null,
          afterSha256: write.contentSha256,
          afterMode: after.mode,
          afterDev: after.dev.toString(),
          afterIno: after.ino.toString(),
          temporaryPath: siblingPath(write.path, ".grim-archive-" + transactionId + "-" + String(index + 1) + ".tmp"),
        };
      }),
    };
    const createdJournalSnapshot = createTransactionJournal(root, journal, stableRoot);
    journalSnapshot = createdJournalSnapshot;

    for (let index = 0; index < plan.writes.length; index += 1) {
      const write = plan.writes[index];
      const parent = parents.get(write.path)!;
      if (!secureParentMatches(root, write.path, parent.directoryFd, stableRoot)) {
        fail("ARCHIVE_PATH_CHANGED", "Archive parent changed during apply: " + write.path + ".");
      }
      const current = readAt(parent, write.path, true);
      if (!sameOriginalSnapshot(current, original.get(write.path) ?? null)) {
        fail("ARCHIVE_PLAN_STALE", "The destination inode or bytes changed during archive apply: " + write.path + ".");
      }
      const entry = journal.writes[index];
      const temp = secureDescriptorChildPath(parent.directoryFd, siblingName(entry.temporaryPath));
      if (!matchesAfter(entry, readChildAt(parent, siblingName(entry.temporaryPath), true))) {
        fail("ARCHIVE_PATH_CHANGED", "Archive staging changed before replacement: " + entry.temporaryPath + ".");
      }
      const latest = readAt(parent, write.path, true);
      if (!sameOriginalSnapshot(latest, original.get(write.path) ?? null)) {
        fail("ARCHIVE_PLAN_STALE", "The destination inode changed immediately before replacement: " + write.path + ".");
      }
      if (write.expectedSha256 === null) {
        linkSync(temp, parent.leafPath);
        applied.push(write.path);
        unlinkSync(temp);
      } else {
        renameSync(temp, parent.leafPath);
        applied.push(write.path);
      }
      if (!matchesAfter(entry, readAt(parent, write.path))) {
        fail("ARCHIVE_PATH_CHANGED", "The destination changed during archive replacement: " + write.path + ".");
      }
    }
    if (!boundInputsMatch(root, plan, stableRoot)) fail("ARCHIVE_INPUT_STALE", "Approval-bound inputs changed during archive apply.");
    removeTransactionJournal(root, transactionId, createdJournalSnapshot, stableRoot);
  } catch (reason) {
    let rollbackFailure: unknown;
    let preserveStaging = false;
    if (!journalSnapshot) {
      try {
        const pending = currentSnapshot(root, ARCHIVE_TRANSACTION_PATH, stableRoot);
        if (pending && parseTransactionJournal(pending.content).transactionId === transactionId) journalSnapshot = pending;
      } catch (error) {
        rollbackFailure = error;
        preserveStaging = true;
      }
    }
    if (journalSnapshot) {
      try { recoverArchiveTransactionUnlocked(root, false, stableRoot); } catch (error) { rollbackFailure = error; }
    } else if (!preserveStaging) {
      for (const write of plan.writes) {
        const stage = staged.get(write.path);
        if (!stage) continue;
        try {
          const index = plan.writes.indexOf(write) + 1;
          const temporaryPath = siblingPath(write.path, ".grim-archive-" + transactionId + "-" + String(index) + ".tmp");
          unlinkSecureProjectFile(root, temporaryPath, {
            sha256: sha256(stage.content),
            mode: stage.mode,
            dev: stage.dev,
            ino: stage.ino,
          }, stableRoot);
        } catch (error) {
          rollbackFailure = error;
          break;
        }
      }
    }
    for (const directory of [...createdDirectories].reverse()) {
      try { rmdirSync(secureDescriptorChildPath(directory.parentFd, directory.name)); } catch { /* only empty directories can be removed */ }
    }
    const message = reason instanceof Error ? reason.message : "Archive apply failed.";
    if (rollbackFailure) {
      const recoveryMessage = rollbackFailure instanceof Error ? rollbackFailure.message : "Archive recovery failed.";
      fail("ARCHIVE_ROLLBACK_FAILED", message + " Recovery state was preserved: " + recoveryMessage);
    }
    if (reason instanceof ArchiveValidationError) throw reason;
    fail("ARCHIVE_APPLY_FAILED", message + " All applied files were rolled back.");
  } finally {
    for (const parent of parents.values()) parent.close();
  }
  return { applied, unchanged: [...plan.unchangedPaths] };
}
