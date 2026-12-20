import { createHash } from "node:crypto";
import { matchesWriteScope } from "./artifacts.ts";

const FULL_SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const DIGEST = /^sha256:[0-9a-f]{64}$/;

export type VerificationCheckStatus = "passed" | "failed" | "not-run";
export type AcceptanceEvidenceType = "automated" | "manual";

export interface ExpectedVerificationCheck {
  checkId: string;
  step: number;
  commandDigest: string | null;
  timeoutMs: number;
  unavailableReason?: string;
}

export interface VerificationCheckEvidence {
  runId: string;
  baseCommit: string;
  evaluatedRef: string;
  checkId: string;
  step: number;
  commandDigest: string | null;
  status: VerificationCheckStatus;
  startedAt: string | null;
  finishedAt: string | null;
  observedAt: string;
  exitCode: number | null;
  redactedLogRef?: string;
  reason?: string;
}

export interface RedactedLogEvidence {
  ref: string;
  redacted: true;
  content: string;
}

export interface VerificationAcceptanceCriterion {
  criterionId: string;
  evidenceType: AcceptanceEvidenceType;
}

export interface VerificationAcceptanceEvidence {
  criterionId: string;
  evidenceType: AcceptanceEvidenceType;
  evidenceRefs: string[];
}

export type TestFirstEvidence =
  | {
      kind: "test-first";
      testCommit: string;
      testPath: string;
      implementationCommit: string;
      implementationPath: string;
    }
  | {
      kind: "reviewed-exception";
      reviewer: string;
      reason: string;
      reviewRef: string;
    };

export interface VerificationEvidenceInput {
  runId: string;
  changeId: string;
  taskId: string;
  approvalDigest: string;
  baseCommit: string;
  reviewedRef: string;
  evaluatedRef: string;
  startedAt: string;
  completedAt: string;
  expectedChecks: ExpectedVerificationCheck[];
  checkResults: VerificationCheckEvidence[];
  redactedLogs: RedactedLogEvidence[];
  changedPaths: string[];
  writePaths: string[];
  acceptanceCriteria: VerificationAcceptanceCriterion[];
  acceptanceEvidence: VerificationAcceptanceEvidence[];
  testFirstEvidence?: TestFirstEvidence;
  authorizedReviewers: string[];
  registryComplete: boolean;
  evaluatedTreeClean: boolean;
  testFirstEvidenceValid: boolean;
  scopeDiffVerified: boolean;
  verificationDeadlineMet: boolean;
}

export interface VerificationBlocker {
  code: string;
  message: string;
  references?: string[];
}

export interface VerificationReport {
  schemaVersion: 1;
  runId: string;
  changeId: string;
  taskId: string;
  approvalDigest: string;
  baseCommit: string;
  reviewedRef: string;
  evaluatedRef: string;
  startedAt: string;
  completedAt: string;
  automatedStatus: "passed" | "blocked";
  readyForHumanReview: boolean;
  humanAcceptance: { status: "pending"; evaluatedRef: string };
  checks: VerificationCheckEvidence[];
  redactedLogs: RedactedLogEvidence[];
  changedPaths: string[];
  writePaths: string[];
  outOfScopePaths: string[];
  evaluatedTreeClean: boolean;
  scopeDiffVerified: boolean;
  verificationDeadlineMet: boolean;
  acceptanceCriteria: VerificationAcceptanceCriterion[];
  acceptanceEvidence: VerificationAcceptanceEvidence[];
  testFirstEvidence?: TestFirstEvidence;
  testFirstEvidenceValidated: boolean;
  blockers: VerificationBlocker[];
}

function validTimestamp(value: string): number | undefined {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function sha256(value: string): string {
  return "sha256:" + createHash("sha256").update(value).digest("hex");
}

function checkKey(checkId: string, step: number): string {
  return `${checkId}\0${step}`;
}

function addBlocker(blockers: VerificationBlocker[], code: string, message: string, references?: string[]): void {
  blockers.push({ code, message, ...(references ? { references } : {}) });
}

function logContainsKnownSecret(value: string): boolean {
  const withoutRedactionMarkers = value.replace(/\[REDACTED(?: [A-Z]+)*\]/g, "");
  return /(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\bBearer[ \t]+\S+|(?:api[_-]?key|access[_-]?token|password|secret)[ \t]*[:=][ \t]*[^\s"',;]+)/i.test(withoutRedactionMarkers);
}

/** Turn independent check, scope and acceptance evidence into a review gate receipt. */
export function createVerificationReport(input: VerificationEvidenceInput): VerificationReport {
  const blockers: VerificationBlocker[] = [];
  const startedAt = validTimestamp(input.startedAt);
  const completedAt = validTimestamp(input.completedAt);
  if (!FULL_SHA.test(input.baseCommit)) addBlocker(blockers, "VERIFICATION_BASE_INVALID", "The approved base must be a full commit SHA.");
  if (!FULL_SHA.test(input.reviewedRef) || !FULL_SHA.test(input.evaluatedRef) || input.reviewedRef !== input.evaluatedRef) {
    addBlocker(blockers, "VERIFICATION_REF_MISMATCH", "Evidence must be collected from the exact reviewed ref.");
  }
  if (!DIGEST.test(input.approvalDigest)) addBlocker(blockers, "VERIFICATION_APPROVAL_INVALID", "The approval digest is invalid.");
  if (startedAt === undefined || completedAt === undefined || completedAt < startedAt) {
    addBlocker(blockers, "VERIFICATION_TIME_INVALID", "The verification time window is invalid.");
  }
  if (input.expectedChecks.length === 0) addBlocker(blockers, "CHECK_REGISTRY_EMPTY", "The reviewed registry contains no required checks.");
  if (!input.registryComplete) addBlocker(blockers, "CHECK_REGISTRY_UNAVAILABLE", "One or more required checks have no executable trusted definition.");

  const expectedByKey = new Map<string, ExpectedVerificationCheck>();
  for (const expected of input.expectedChecks) {
    const key = checkKey(expected.checkId, expected.step);
    if (expectedByKey.has(key)) {
      addBlocker(blockers, "CHECK_REGISTRY_DUPLICATE", "The reviewed registry contains a duplicate check step.", [expected.checkId, String(expected.step)]);
      continue;
    }
    expectedByKey.set(key, expected);
    if (typeof expected.checkId !== "string" || expected.checkId.length === 0 || !Number.isSafeInteger(expected.step) || expected.step < 1 ||
        !Number.isSafeInteger(expected.timeoutMs) || expected.timeoutMs < 1 ||
        (expected.commandDigest !== null && !DIGEST.test(expected.commandDigest))) {
      addBlocker(blockers, "CHECK_REGISTRY_INVALID", "A trusted check definition is malformed.", [expected.checkId, String(expected.step)]);
    }
    if (expected.unavailableReason === "CHECK_EXECUTABLE_UNTRUSTED") {
      addBlocker(blockers, "CHECK_EXECUTABLE_UNTRUSTED", "A reviewed check must name its executable by an absolute path.", [expected.checkId, String(expected.step)]);
    }
  }

  const logsByRef = new Map<string, RedactedLogEvidence>();
  for (const log of input.redactedLogs) {
    if (logsByRef.has(log.ref)) {
      const existing = logsByRef.get(log.ref)!;
      if (existing.content !== log.content || existing.redacted !== log.redacted) {
        addBlocker(blockers, "CHECK_LOG_DUPLICATE", "A content-addressed log reference must identify one consistent log.", [log.ref]);
      }
      continue;
    }
    logsByRef.set(log.ref, log);
    if (!DIGEST.test(log.ref) || log.redacted !== true || typeof log.content !== "string" || sha256(log.content) !== log.ref || logContainsKnownSecret(log.content)) {
      addBlocker(blockers, "CHECK_LOG_UNREDACTED_OR_INVALID", "Check log evidence must be redacted and content-addressed.", [log.ref]);
    }
  }

  const resultsByKey = new Map<string, VerificationCheckEvidence>();
  for (const result of input.checkResults) {
    const key = checkKey(result.checkId, result.step);
    if (resultsByKey.has(key)) {
      addBlocker(blockers, "CHECK_RESULT_DUPLICATE", "A required check step has more than one result.", [result.checkId, String(result.step)]);
      continue;
    }
    resultsByKey.set(key, result);
  }

  const observedAt = input.completedAt;
  const checks: VerificationCheckEvidence[] = [];
  for (const [key, expected] of expectedByKey) {
    const result = resultsByKey.get(key);
    if (!result) {
      checks.push({
        runId: input.runId,
        baseCommit: input.baseCommit,
        evaluatedRef: input.evaluatedRef,
        checkId: expected.checkId,
        step: expected.step,
        commandDigest: expected.commandDigest,
        status: "not-run",
        startedAt: null,
        finishedAt: null,
        observedAt,
        exitCode: null,
        reason: expected.unavailableReason ?? "No check result was produced.",
      });
      addBlocker(blockers, "CHECK_NOT_RUN", "A required check step has no result.", [expected.checkId, String(expected.step)]);
      continue;
    }
    checks.push(result);
    if (result.runId !== input.runId || result.baseCommit !== input.baseCommit || result.evaluatedRef !== input.evaluatedRef ||
        result.commandDigest !== expected.commandDigest) {
      addBlocker(blockers, "CHECK_BINDING_MISMATCH", "A check result is bound to a different run, base, ref or command.", [result.checkId, String(result.step)]);
    }
    const checkObservedAt = validTimestamp(result.observedAt);
    if (!["passed", "failed", "not-run"].includes(result.status) || checkObservedAt === undefined || completedAt === undefined || checkObservedAt > completedAt) {
      addBlocker(blockers, "CHECK_RESULT_INVALID", "A check result has an invalid status or observation time.", [result.checkId, String(result.step)]);
    }
    if (result.status === "not-run") {
      if (result.startedAt !== null || result.finishedAt !== null || result.exitCode !== null) {
        addBlocker(blockers, "CHECK_RESULT_INVALID", "A not-run check cannot report process timestamps or an exit code.", [result.checkId, String(result.step)]);
      }
      addBlocker(blockers, "CHECK_NOT_RUN", "A required check step was not run.", [result.checkId, String(result.step)]);
    } else {
      const checkStartedAt = typeof result.startedAt === "string" ? validTimestamp(result.startedAt) : undefined;
      const checkFinishedAt = typeof result.finishedAt === "string" ? validTimestamp(result.finishedAt) : undefined;
      if (checkStartedAt === undefined || checkFinishedAt === undefined || checkFinishedAt < checkStartedAt ||
          startedAt === undefined || completedAt === undefined || checkStartedAt < startedAt || checkFinishedAt > completedAt ||
          checkObservedAt === undefined || checkObservedAt < checkFinishedAt || checkFinishedAt - checkStartedAt > expected.timeoutMs ||
          (result.exitCode !== null && !Number.isInteger(result.exitCode)) ||
          (result.status === "passed" && result.exitCode !== 0) ||
          (result.status === "failed" && result.exitCode === 0)) {
        addBlocker(blockers, "CHECK_RESULT_INVALID", "A check result has invalid timestamps, duration or exit-code evidence.", [result.checkId, String(result.step)]);
      }
      if (result.status === "failed") addBlocker(blockers, "CHECK_FAILED", "A required check failed.", [result.checkId, String(result.step)]);
      if (!result.redactedLogRef || !logsByRef.has(result.redactedLogRef)) {
        addBlocker(blockers, "CHECK_LOG_EVIDENCE_MISSING", "A completed check must reference its redacted log evidence.", [result.checkId, String(result.step)]);
      }
    }
  }
  for (const result of resultsByKey.values()) {
    if (!expectedByKey.has(checkKey(result.checkId, result.step))) {
      checks.push(result);
      addBlocker(blockers, "CHECK_RESULT_UNEXPECTED", "A check result is not present in the reviewed registry.", [result.checkId, String(result.step)]);
    }
  }

  const changedPaths = [...new Set(input.changedPaths)].sort();
  const outOfScopePaths = changedPaths.filter(path => !matchesWriteScope(path, input.writePaths));
  if (outOfScopePaths.length > 0) addBlocker(blockers, "VERIFICATION_SCOPE_VIOLATION", "The evaluated ref changes paths outside the approved task scope.", outOfScopePaths);
  if (!input.scopeDiffVerified) addBlocker(blockers, "VERIFICATION_DIFF_UNVERIFIED", "The final evaluated ref scope diff could not be verified.");
  if (!input.verificationDeadlineMet) addBlocker(blockers, "VERIFICATION_TIMEOUT", "The verification time budget expired before all evidence was collected.");
  const evaluatedTreeClean = input.evaluatedTreeClean;
  if (!evaluatedTreeClean) addBlocker(blockers, "VERIFICATION_TREE_MUTATED", "The worktree changed while independent verification was running.");

  const criteriaById = new Map<string, VerificationAcceptanceCriterion>();
  for (const criterion of input.acceptanceCriteria) {
    if (criteriaById.has(criterion.criterionId)) {
      addBlocker(blockers, "ACCEPTANCE_CRITERION_DUPLICATE", "Acceptance criterion IDs must be unique.", [criterion.criterionId]);
      continue;
    }
    criteriaById.set(criterion.criterionId, criterion);
  }
  if (criteriaById.size === 0) addBlocker(blockers, "ACCEPTANCE_CRITERIA_MISSING", "Verification requires the task acceptance criteria.");
  const evidenceById = new Map<string, VerificationAcceptanceEvidence[]>();
  for (const evidence of input.acceptanceEvidence) {
    const group = evidenceById.get(evidence.criterionId) ?? [];
    group.push(evidence);
    evidenceById.set(evidence.criterionId, group);
  }
  const acceptanceEvidence: VerificationAcceptanceEvidence[] = [];
  for (const criterion of criteriaById.values()) {
    const evidenceItems = evidenceById.get(criterion.criterionId) ?? [];
    if (evidenceItems.length === 0) {
      acceptanceEvidence.push({ criterionId: criterion.criterionId, evidenceType: criterion.evidenceType, evidenceRefs: [] });
      addBlocker(blockers, "ACCEPTANCE_EVIDENCE_MISSING", "An acceptance criterion has no mapped evidence.", [criterion.criterionId]);
      continue;
    }
    for (const evidence of evidenceItems) {
      acceptanceEvidence.push(evidence);
      if (evidence.evidenceType !== criterion.evidenceType || evidence.evidenceRefs.length === 0) {
        addBlocker(blockers, "ACCEPTANCE_EVIDENCE_INVALID", "Acceptance evidence must match the criterion type and include references.", [criterion.criterionId]);
        continue;
      }
      for (const reference of evidence.evidenceRefs) {
        if (evidence.evidenceType === "automated") {
          const checkMatch = /^check:([^:]+):(\d+)$/.exec(reference);
          const logMatch = /^log:(sha256:[0-9a-f]{64})$/.exec(reference);
          const result = checkMatch ? checks.find(item => item.checkId === checkMatch[1] && item.step === Number(checkMatch[2])) : undefined;
          const logRef = logMatch?.[1];
          const logFromPassingCheck = !!logRef && logsByRef.has(logRef) &&
            checks.some(item => item.status === "passed" && item.redactedLogRef === logRef);
          if ((!result || result.status !== "passed") && !logFromPassingCheck) {
            addBlocker(blockers, "ACCEPTANCE_EVIDENCE_REFERENCE_INVALID", "Automated acceptance evidence must reference a passing check or redacted log.", [criterion.criterionId, reference]);
          }
        } else if (typeof reference !== "string" || reference.length < 8 || !/^(?:manual:|review:|https:\/\/|sha256:|file:)/.test(reference)) {
          addBlocker(blockers, "ACCEPTANCE_EVIDENCE_REFERENCE_INVALID", "Manual acceptance evidence must use a review, file, URI or content digest reference.", [criterion.criterionId]);
        }
      }
    }
  }
  for (const evidence of input.acceptanceEvidence) {
    if (!criteriaById.has(evidence.criterionId)) addBlocker(blockers, "ACCEPTANCE_EVIDENCE_UNEXPECTED", "Evidence refers to an unknown acceptance criterion.", [evidence.criterionId]);
  }

  const testFirstEvidence = input.testFirstEvidence;
  if (!testFirstEvidence) {
    addBlocker(blockers, "TEST_FIRST_EVIDENCE_MISSING", "Test-first evidence or an authorized reviewed exception is required.");
  } else if (testFirstEvidence.kind === "test-first") {
    if (!FULL_SHA.test(testFirstEvidence.testCommit) || !FULL_SHA.test(testFirstEvidence.implementationCommit) ||
        testFirstEvidence.testPath.length === 0 || testFirstEvidence.implementationPath.length === 0 ||
        !matchesWriteScope(testFirstEvidence.testPath, input.writePaths) || !matchesWriteScope(testFirstEvidence.implementationPath, input.writePaths)) {
      addBlocker(blockers, "TEST_FIRST_EVIDENCE_INVALID", "Test-first evidence must identify commits and paths for tests and implementation.");
    }
    if (!input.testFirstEvidenceValid) addBlocker(blockers, "TEST_FIRST_EVIDENCE_INVALID", "The test-first commits or paths could not be verified against the reviewed ref.");
  } else if (testFirstEvidence.kind === "reviewed-exception") {
    if (!input.authorizedReviewers.includes(testFirstEvidence.reviewer)) {
      addBlocker(blockers, "TEST_FIRST_EXCEPTION_UNAUTHORIZED", "The test-first exception reviewer is not authorized.", [testFirstEvidence.reviewer]);
    }
    if (testFirstEvidence.reason.trim().length < 10 || testFirstEvidence.reviewRef.trim().length < 8) {
      addBlocker(blockers, "TEST_FIRST_EXCEPTION_INVALID", "A reviewed test-first exception requires a reason and review reference.");
    }
  } else {
    addBlocker(blockers, "TEST_FIRST_EVIDENCE_INVALID", "The test-first evidence kind is unsupported.");
  }

  const readyForHumanReview = blockers.length === 0;
  return {
    schemaVersion: 1,
    runId: input.runId,
    changeId: input.changeId,
    taskId: input.taskId,
    approvalDigest: input.approvalDigest,
    baseCommit: input.baseCommit,
    reviewedRef: input.reviewedRef,
    evaluatedRef: input.evaluatedRef,
    startedAt: input.startedAt,
    completedAt: input.completedAt,
    automatedStatus: readyForHumanReview ? "passed" : "blocked",
    readyForHumanReview,
    humanAcceptance: { status: "pending", evaluatedRef: input.evaluatedRef },
    checks,
    redactedLogs: [...logsByRef.values()],
    writePaths: [...input.writePaths],
    changedPaths,
    outOfScopePaths,
    evaluatedTreeClean,
    scopeDiffVerified: input.scopeDiffVerified,
    verificationDeadlineMet: input.verificationDeadlineMet,
    acceptanceCriteria: [...input.acceptanceCriteria],
    acceptanceEvidence,
    ...(testFirstEvidence ? { testFirstEvidence } : {}),
    testFirstEvidenceValidated: input.testFirstEvidenceValid,
    blockers,
  };
}
