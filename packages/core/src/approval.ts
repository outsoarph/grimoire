import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { computeChangeDigest, loadChange, type ChangeBundlePaths } from "./artifacts.ts";
import { SchemaDefinitionError, validateAgainstSchema } from "./schema.ts";
import type { SecureProjectRoot } from "./secure-fs.ts";

export type ApprovalGate = "spec" | "acceptance";
export type ChangeRisk = "low" | "medium" | "high" | "critical";
export type ApprovalMode = "local" | "team";
export type ApprovalTrust = "untrusted" | "explicit-local-human" | "verified-protected-provider";
export type RestrictedOperation = "production-access" | "production-deployment" | "direct-main-push" | "destructive";

export interface ApprovalRecord {
  schemaVersion: 1;
  changeId: string;
  revision: number;
  digest: string;
  baseCommit: string;
  approvedCommit: string;
  policyDigest: string;
  gate: ApprovalGate;
  reviewer: string;
  authority: "local-review" | "protected-provider-review";
  decision: "approved" | "rejected";
  timestamp: string;
  reviewRef?: string;
  evaluatedRef?: string;
}

export interface ScopeApprovalInput {
  /** Root of the repository whose artifacts are being reviewed. */
  root: string;
  /** Explicit paths and trusted check IDs used to validate the complete change bundle. */
  paths: ChangeBundlePaths;
  /** Held root descriptor used when approval is evaluated inside an archive transaction. */
  stableRoot?: SecureProjectRoot;
  /** Current trusted ID-to-definition registry, including resolved argv and timeout policy. */
  trustedCheckDefinitions: ReadonlyMap<string, unknown>;
  gate: ApprovalGate;
  /** Full commit SHA read from the repository by a trusted Git adapter. */
  currentCommit: string;
  reviewer: string;
  decision: "approved" | "rejected";
  reviewRef?: string;
  timestamp?: string;
}

export interface ApprovalEvaluationContext extends Omit<ScopeApprovalInput, "reviewer" | "decision" | "reviewRef" | "timestamp"> {
  mode: ApprovalMode;
  /** This signal must come from an authenticated user/provider interaction, never from the record. */
  trust: ApprovalTrust;
  /** Reviewer identities from the active, trusted approval policy. */
  authorizedReviewers: ReadonlySet<string>;
  requestedOperations?: readonly RestrictedOperation[];
  /** True only after a separate provider adapter verifies protected review evidence. */
  providerReviewVerified?: boolean;
}

export interface ApprovalBlocker {
  code: string;
  message: string;
}

export interface ApprovalGateResult {
  ready: boolean;
  authority: "local-review" | "protected-provider-review" | null;
  teamAuthority: boolean;
  requiredCheckIds: string[];
  blockers: ApprovalBlocker[];
  warnings: string[];
}

interface ScopeFacts {
  changeId: string;
  revision: number;
  baseCommit: string;
  digest: string;
  policyDigest: string;
  risk: ChangeRisk;
  requiredCheckIds: string[];
}

const APPROVAL_SCHEMA_PATH = fileURLToPath(new URL("../../../schemas/approval.schema.json", import.meta.url));
const FULL_SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const DIGEST = /^sha256:[0-9a-f]{64}$/;
const RISK_ORDER: readonly ChangeRisk[] = ["low", "medium", "high", "critical"];
let cachedSchema: unknown;

function approvalSchema(): unknown {
  if (cachedSchema === undefined) cachedSchema = JSON.parse(readFileSync(APPROVAL_SCHEMA_PATH, "utf8")) as unknown;
  return cachedSchema;
}

function blocker(code: string, message: string): ApprovalBlocker {
  return { code, message };
}

function canonicalJson(value: unknown, active = new Set<object>()): string {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value) as string;
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value) as string;
  if (Array.isArray(value)) {
    if (active.has(value)) throw new Error("Trusted check definitions must not contain cycles.");
    active.add(value);
    const encoded = "[" + Array.from(value, item => canonicalJson(item, active)).join(",") + "]";
    active.delete(value);
    return encoded;
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const prototype = Object.getPrototypeOf(record);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new Error("Trusted check definitions must contain only JSON data.");
    }
    if (active.has(record)) throw new Error("Trusted check definitions must not contain cycles.");
    active.add(record);
    const encoded = "{" + Object.keys(record).sort().map(key => {
      const item = record[key];
      if (item === undefined) throw new Error("Trusted check definitions must not contain undefined values.");
      return JSON.stringify(key) + ":" + canonicalJson(item, active);
    }).join(",") + "}";
    active.delete(record);
    return encoded;
  }
  throw new Error("Trusted check definitions must contain only JSON data.");
}

function trustedCheckRegistryDigest(
  definitions: ReadonlyMap<string, unknown>,
  registeredCheckIds: ReadonlySet<string>,
): string {
  if (!definitions || typeof definitions.entries !== "function" || !Number.isInteger(definitions.size)) {
    throw new Error("A resolved trusted check registry is required.");
  }
  const entries = [...definitions.entries()].sort(([left], [right]) => left.localeCompare(right));
  if (entries.length === 0 || entries.some(([id]) => !/^[a-z][a-z0-9-]*$/.test(id)) ||
      entries.length !== registeredCheckIds.size || entries.some(([id]) => !registeredCheckIds.has(id))) {
    throw new Error("Resolved check definitions must exactly match the registered check ID set.");
  }
  const hash = createHash("sha256");
  hash.update("grimoire:trusted-check-registry:v1\0", "utf8");
  hash.update(canonicalJson(entries), "utf8");
  return "sha256:" + hash.digest("hex");
}

function approvalPolicyDigest(input: ScopeApprovalInput): string {
  const policyPaths = [...input.paths.approvalInputs.policies, ...input.paths.approvalInputs.configs];
  const policyFilesDigest = computeChangeDigest(input.root, policyPaths, input.stableRoot);
  const checkRegistryDigest = trustedCheckRegistryDigest(input.trustedCheckDefinitions, input.paths.registeredCheckIds);
  const hash = createHash("sha256");
  hash.update("grimoire:approval-policy:v1\0", "utf8");
  hash.update(canonicalJson({ policyFilesDigest, checkRegistryDigest }), "utf8");
  return "sha256:" + hash.digest("hex");
}

function validRecord(value: unknown): value is ApprovalRecord {
  try {
    return validateAgainstSchema(value, approvalSchema()).length === 0;
  } catch (error) {
    if (error instanceof SchemaDefinitionError) return false;
    return false;
  }
}

function validatedScope(input: ScopeApprovalInput): ScopeFacts {
  if (!FULL_SHA.test(input.currentCommit)) throw new Error("The evaluated repository ref must be a full commit SHA.");
  const change = loadChange(input.root, input.paths, input.stableRoot);
  const raw = change.change;
  const changeId = raw.changeId;
  const revision = raw.revision;
  const baseCommit = raw.baseCommit;
  const manifestRisk = raw.risk;
  if (typeof changeId !== "string" || typeof revision !== "number" || !Number.isInteger(revision) ||
      typeof baseCommit !== "string" || !FULL_SHA.test(baseCommit) || typeof manifestRisk !== "string") {
    throw new Error("The validated change manifest is missing approval binding fields.");
  }

  const risks = [manifestRisk, ...change.tasks.map(task => task.risk)];
  if (risks.some(value => !RISK_ORDER.includes(value as ChangeRisk))) {
    throw new Error("The validated scope contains an unsupported risk value.");
  }
  const risk = risks.reduce<ChangeRisk>((highest, value) => {
    const candidate = value as ChangeRisk;
    return RISK_ORDER.indexOf(candidate) > RISK_ORDER.indexOf(highest) ? candidate : highest;
  }, "low");

  const requiredCheckIds = [...new Set(change.tasks.flatMap(task => [...task.checks]))].sort();
  const policyDigest = approvalPolicyDigest(input);
  return {
    changeId,
    revision,
    baseCommit,
    digest: change.digest,
    policyDigest,
    risk,
    requiredCheckIds,
  };
}

function createLocalRecord(input: {
  facts: ScopeFacts;
  gate: ApprovalGate;
  currentCommit: string;
  reviewer: string;
  decision: "approved" | "rejected";
  reviewRef?: string;
  timestamp?: string;
}): ApprovalRecord {
  const reviewer = input.reviewer.trim();
  const reviewRef = input.reviewRef?.trim();
  const record: ApprovalRecord = {
    schemaVersion: 1,
    changeId: input.facts.changeId,
    revision: input.facts.revision,
    digest: input.facts.digest,
    baseCommit: input.facts.baseCommit,
    approvedCommit: input.currentCommit,
    policyDigest: input.facts.policyDigest,
    gate: input.gate,
    reviewer,
    authority: "local-review",
    decision: input.decision,
    timestamp: input.timestamp ?? new Date().toISOString(),
    ...(reviewRef ? { reviewRef } : {}),
    ...(input.gate === "acceptance" ? { evaluatedRef: input.currentCommit } : {}),
  };
  if (!validRecord(record)) throw new Error("Approval input does not match the v1 approval contract.");
  return record;
}

/**
 * Create a local decision from freshly validated files. This records intent only;
 * the later evaluator still needs trusted evidence of the human decision.
 */
export function createScopeApproval(input: ScopeApprovalInput): ApprovalRecord {
  const facts = validatedScope(input);
  return createLocalRecord({ facts, ...input });
}

/**
 * Revalidate the complete bundle and compare the record to its current digest,
 * exact commit, selected check policy, risk and trusted reviewer context.
 */
export function evaluateScopeApproval(recordValue: unknown, context: ApprovalEvaluationContext): ApprovalGateResult {
  let facts: ScopeFacts;
  try {
    facts = validatedScope(context);
  } catch {
    return {
      ready: false,
      authority: null,
      teamAuthority: false,
      requiredCheckIds: [],
      blockers: [blocker("APPROVAL_SCOPE_INVALID", "The complete change bundle or evaluated commit could not be validated.")],
      warnings: [],
    };
  }

  return evaluateApproval(recordValue, {
    changeId: facts.changeId,
    revision: facts.revision,
    digest: facts.digest,
    baseCommit: facts.baseCommit,
    approvedCommit: context.currentCommit,
    policyDigest: facts.policyDigest,
    risk: facts.risk,
    requiredGate: context.gate,
    requiredCheckIds: facts.requiredCheckIds,
    mode: context.mode,
    trust: context.trust,
    authorizedReviewers: context.authorizedReviewers,
    requestedOperations: context.requestedOperations,
    providerReviewVerified: context.providerReviewVerified,
  });
}

interface ApprovalBinding {
  changeId: string;
  revision: number;
  digest: string;
  baseCommit: string;
  approvedCommit: string;
  policyDigest: string;
  risk: ChangeRisk;
  requiredGate: ApprovalGate;
  requiredCheckIds: readonly string[];
  mode: ApprovalMode;
  trust: ApprovalTrust;
  authorizedReviewers: ReadonlySet<string>;
  requestedOperations?: readonly RestrictedOperation[];
  providerReviewVerified?: boolean;
}

function evaluateApproval(recordValue: unknown, binding: ApprovalBinding): ApprovalGateResult {
  const blockers: ApprovalBlocker[] = [];
  const warnings: string[] = [];
  let authority: ApprovalGateResult["authority"] = null;
  let verifiedTeamAuthority = false;

  if (!recordValue) blockers.push(blocker("APPROVAL_MISSING", "No approval record was supplied."));
  else if (!validRecord(recordValue)) blockers.push(blocker("APPROVAL_INVALID", "The approval record does not match the supported schema."));

  if (binding.trust === "untrusted") {
    blockers.push(blocker("APPROVAL_UNTRUSTED", "Untrusted records cannot grant approval authority."));
  } else if (binding.trust !== "explicit-local-human" && binding.trust !== "verified-protected-provider") {
    blockers.push(blocker("APPROVAL_TRUST_UNAVAILABLE", "No supported trusted approval evidence was supplied."));
  }
  if (binding.mode !== "local" && binding.mode !== "team") {
    blockers.push(blocker("APPROVAL_MODE_INVALID", "The active approval mode is not supported."));
  }
  if (binding.requiredGate !== "spec" && binding.requiredGate !== "acceptance") {
    blockers.push(blocker("APPROVAL_GATE_INVALID", "The requested approval gate is not supported."));
  }
  if (binding.risk === "critical") {
    blockers.push(blocker("CRITICAL_RISK_BLOCKED", "Critical-risk work is blocked by the default approval policy."));
  }
  if (binding.requiredCheckIds.length === 0) {
    blockers.push(blocker("CHECK_POLICY_MISSING", "The validated scope has no required registered checks."));
  }
  if (!DIGEST.test(binding.policyDigest)) {
    blockers.push(blocker("CHECK_POLICY_INVALID", "The selected check policy digest is invalid."));
  }
  for (const operation of binding.requestedOperations ?? []) {
    blockers.push(blocker("RESTRICTED_OPERATION", "The requested operation is denied by default: " + operation + "."));
  }

  if (!recordValue || !validRecord(recordValue)) {
    return { ready: false, authority, teamAuthority: false, requiredCheckIds: [...binding.requiredCheckIds], blockers, warnings };
  }
  const record = recordValue;

  if (record.changeId !== binding.changeId || record.revision !== binding.revision || record.digest !== binding.digest ||
      record.baseCommit !== binding.baseCommit || record.approvedCommit !== binding.approvedCommit ||
      record.policyDigest !== binding.policyDigest) {
    blockers.push(blocker("STALE_APPROVAL", "Approval does not match the current change, digest, commit, base, and check policy."));
  }
  if (record.gate !== binding.requiredGate) {
    blockers.push(blocker("APPROVAL_GATE_MISMATCH", "Approval was recorded for a different review gate."));
  }
  if (record.evaluatedRef && record.evaluatedRef !== binding.approvedCommit) {
    blockers.push(blocker("EVALUATED_REF_MISMATCH", "The reviewed acceptance ref differs from the current commit."));
  }
  if (record.decision !== "approved") {
    blockers.push(blocker("APPROVAL_REJECTED", "The recorded reviewer decision is not approved."));
  }
  if (!binding.authorizedReviewers || typeof binding.authorizedReviewers.has !== "function" ||
      !binding.authorizedReviewers.has(record.reviewer)) {
    blockers.push(blocker("REVIEWER_UNAUTHORIZED", "The reviewer is not authorized by the active policy."));
  }

  if (record.authority === "local-review") {
    authority = "local-review";
    if (binding.trust !== "explicit-local-human") {
      blockers.push(blocker("LOCAL_HUMAN_DECISION_REQUIRED", "Local approval requires a separately confirmed human decision."));
    }
    if (binding.mode === "team") {
      blockers.push(blocker("TEAM_AUTHORITY_REQUIRED", "A local convenience approval cannot satisfy the protected team gate."));
    }
    if (binding.mode === "local") {
      warnings.push("Local approval is convenience evidence and does not establish protected team review.");
    }
  } else {
    authority = "protected-provider-review";
    if (binding.trust !== "verified-protected-provider" || binding.providerReviewVerified !== true) {
      blockers.push(blocker("PROVIDER_REVIEW_UNVERIFIED", "Protected-provider approval requires independently verified provider evidence."));
    } else {
      verifiedTeamAuthority = true;
    }
  }

  const ready = blockers.length === 0;
  return {
    ready,
    authority,
    teamAuthority: ready && verifiedTeamAuthority,
    requiredCheckIds: [...binding.requiredCheckIds],
    blockers,
    warnings,
  };
}
