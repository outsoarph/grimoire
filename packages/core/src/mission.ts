import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadChange, type Task } from "./artifacts.ts";
import { evaluateScopeApproval, type ApprovalEvaluationContext } from "./approval.ts";
import { SchemaDefinitionError, validateAgainstSchema } from "./schema.ts";

export interface MissionManifest {
  schemaVersion: 1;
  runId: string;
  repoId: string;
  changeId: string;
  taskId: string;
  revision: number;
  approvalDigest: string;
  baseCommit: string;
  runtime: string;
  contextRefs: string[];
  writePaths: string[];
  checks: string[];
  deadline: string;
  maxAttempts: number;
  budget: { wallSeconds: number; maxReportedTokens?: number };
  networkPolicy: "deny-by-default" | "explicit-allowlist";
  remoteEffects: Array<"draft-pr-if-authorized" | "issue-update-if-authorized">;
}

export type MissionIntent = Pick<MissionManifest,
  "runId" | "repoId" | "taskId" | "runtime" | "contextRefs" | "deadline" | "maxAttempts" | "budget" | "networkPolicy" | "remoteEffects"
>;

export interface MissionPolicyContext {
  approvalRecord: unknown;
  approvalContext: ApprovalEvaluationContext;
  configuredRuntime: string;
  maximumWallSeconds: number;
  maximumAttempts: number;
  maximumReportedTokens?: number;
  now?: number;
}

export type MissionValidationResult =
  | { ok: true; mission: MissionManifest; task: Task; timeoutMs: number }
  | { ok: false; code: string; message: string; blockers?: Array<{ code: string; message: string }> };

const MISSION_SCHEMA_PATH = fileURLToPath(new URL("../../../schemas/mission.schema.json", import.meta.url));
const MAX_TIMER_SECONDS = Math.floor(2_147_483_647 / 1_000);
let cachedSchema: unknown;

function missionSchema(): unknown {
  if (cachedSchema === undefined) cachedSchema = JSON.parse(readFileSync(MISSION_SCHEMA_PATH, "utf8")) as unknown;
  return cachedSchema;
}

function failure(code: string, message: string): MissionValidationResult {
  return { ok: false, code, message };
}

function sameStrings(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function scopeFor(context: MissionPolicyContext): ReturnType<typeof loadChange> | MissionValidationResult {
  try {
    return loadChange(context.approvalContext.root, context.approvalContext.paths);
  } catch {
    return failure("MISSION_SCOPE_INVALID", "The approved change bundle could not be validated.");
  }
}

function isFailure(value: ReturnType<typeof loadChange> | MissionValidationResult): value is MissionValidationResult {
  return "ok" in value && value.ok === false;
}

/** Build the manifest's identity and execution scope from a freshly validated task. */
export function createMissionManifest(intent: MissionIntent, context: MissionPolicyContext): MissionValidationResult {
  const scope = scopeFor(context);
  if (isFailure(scope)) return scope;
  const task = scope.tasks.find(item => item.id === intent.taskId);
  if (!task) return failure("MISSION_TASK_UNKNOWN", "The requested task is not present in the validated change graph.");

  const rawChange = scope.change;
  const candidate: MissionManifest = {
    schemaVersion: 1,
    runId: intent.runId,
    repoId: intent.repoId,
    changeId: rawChange.changeId as string,
    taskId: intent.taskId,
    revision: rawChange.revision as number,
    approvalDigest: scope.digest,
    baseCommit: rawChange.baseCommit as string,
    runtime: intent.runtime,
    contextRefs: [...intent.contextRefs],
    writePaths: [...task.writePaths],
    checks: [...task.checks],
    deadline: intent.deadline,
    maxAttempts: intent.maxAttempts,
    budget: { ...intent.budget },
    networkPolicy: intent.networkPolicy,
    remoteEffects: [...intent.remoteEffects],
  };
  return validateMissionManifest(candidate, context);
}

/** Validate an existing manifest against current artifacts, approval, runtime and budgets. */
export function validateMissionManifest(value: unknown, context: MissionPolicyContext): MissionValidationResult {
  let issues: string[];
  try {
    issues = validateAgainstSchema(value, missionSchema());
  } catch (error) {
    return failure("MISSION_SCHEMA_UNAVAILABLE", error instanceof SchemaDefinitionError
      ? "The mission schema is unsupported."
      : "The mission schema is missing or invalid.");
  }
  if (issues.length > 0) return failure("MISSION_INVALID", "The mission manifest does not match the v1 contract: " + issues.join(" "));
  const mission = value as MissionManifest;

  if (!Number.isSafeInteger(context.maximumWallSeconds) || context.maximumWallSeconds < 1 ||
      context.maximumWallSeconds > MAX_TIMER_SECONDS ||
      !Number.isSafeInteger(context.maximumAttempts) || context.maximumAttempts < 1 ||
      (context.maximumReportedTokens !== undefined &&
        (!Number.isSafeInteger(context.maximumReportedTokens) || context.maximumReportedTokens < 1))) {
    return failure("MISSION_POLICY_INVALID", "A positive trusted wall-time and attempt limit is required.");
  }
  if (mission.runtime === "unconfigured" || !context.configuredRuntime || context.configuredRuntime === "unconfigured") {
    return failure("RUNTIME_UNCONFIGURED", "No runtime is configured for this project.");
  }
  if (mission.runtime !== context.configuredRuntime) {
    return failure("RUNTIME_MISMATCH", "The mission runtime differs from the trusted project configuration.");
  }
  if (mission.networkPolicy !== "deny-by-default" || mission.remoteEffects.length > 0) {
    return failure("MISSION_REMOTE_EFFECTS_DENIED", "This local mission requires deny-by-default networking and no remote effects.");
  }
  if (mission.budget.wallSeconds > context.maximumWallSeconds) {
    return failure("MISSION_BUDGET_EXCEEDED", "The mission wall-time budget exceeds the trusted policy limit.");
  }
  if (mission.maxAttempts > context.maximumAttempts) {
    return failure("MISSION_ATTEMPTS_EXCEEDED", "The mission attempt limit exceeds the trusted policy limit.");
  }
  if (mission.budget.maxReportedTokens !== undefined &&
      (context.maximumReportedTokens === undefined || mission.budget.maxReportedTokens > context.maximumReportedTokens)) {
    return failure("MISSION_TOKEN_BUDGET_UNENFORCEABLE", "A reported-token budget requires an explicit trusted maximum.");
  }

  const scope = scopeFor(context);
  if (isFailure(scope)) return scope;
  const rawChange = scope.change;
  if (mission.changeId !== rawChange.changeId || mission.revision !== rawChange.revision ||
      mission.approvalDigest !== scope.digest || mission.baseCommit !== rawChange.baseCommit) {
    return failure("MISSION_SCOPE_STALE", "The mission does not match the current change ID, revision, digest and approved base.");
  }
  const task = scope.tasks.find(item => item.id === mission.taskId);
  if (!task) return failure("MISSION_TASK_UNKNOWN", "The requested task is not present in the validated change graph.");
  if (!sameStrings(mission.writePaths, task.writePaths) || !sameStrings(mission.checks, task.checks)) {
    return failure("MISSION_TASK_SCOPE_MISMATCH", "Mission write paths and checks must exactly match the validated task.");
  }
  if (mission.contextRefs.some(path => !scope.boundFiles.includes(path))) {
    return failure("MISSION_CONTEXT_UNBOUND", "Every mission context reference must be an approval-bound file.");
  }

  const approval = evaluateScopeApproval(context.approvalRecord, context.approvalContext);
  if (!approval.ready) {
    return {
      ok: false,
      code: "MISSION_APPROVAL_BLOCKED",
      message: "The current approval does not authorize this mission.",
      blockers: approval.blockers,
    };
  }
  if (task.checks.some(id => !approval.requiredCheckIds.includes(id))) {
    return failure("MISSION_CHECKS_UNAPPROVED", "The approval does not bind every required task check.");
  }

  const now = context.now ?? Date.now();
  const deadline = Date.parse(mission.deadline);
  const remainingMs = deadline - now;
  const budgetMs = mission.budget.wallSeconds * 1_000;
  if (!Number.isFinite(now) || !Number.isFinite(deadline) || remainingMs <= 0) {
    return failure("MISSION_DEADLINE_EXPIRED", "The mission deadline must be a valid future time.");
  }
  if (remainingMs > budgetMs) {
    return failure("MISSION_DEADLINE_EXCEEDS_BUDGET", "The mission deadline extends beyond its wall-time budget.");
  }

  return { ok: true, mission, task, timeoutMs: Math.min(remainingMs, budgetMs) };
}
