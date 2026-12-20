import { createLocalWorktree, type LocalWorktree, WorktreeError } from "../../git/src/worktree.ts";
import { validateMissionManifest, type MissionManifest, type MissionPolicyContext, type MissionValidationResult } from "../../core/src/mission.ts";
import { runtimeMissionBinding, type RuntimeAdapter, type RuntimeCapabilities, type RuntimeReceipt } from "../../core/src/runtime.ts";

export type MissionRunResult =
  | { ok: true; mission: MissionManifest; worktree: LocalWorktree; receipt: RuntimeReceipt }
  | { ok: false; code: string; message: string; worktree?: LocalWorktree; validation?: MissionValidationResult };

function copyMission(mission: MissionManifest): MissionManifest {
  return {
    ...mission,
    contextRefs: [...mission.contextRefs],
    writePaths: [...mission.writePaths],
    checks: [...mission.checks],
    budget: { ...mission.budget },
    remoteEffects: [...mission.remoteEffects],
  };
}

function bindingMatches(left: unknown, right: RuntimeCapabilities["binding"]): boolean {
  if (typeof left !== "object" || left === null) return false;
  const binding = left as Partial<RuntimeCapabilities["binding"]>;
  if (!Array.isArray(binding.writePaths) || !Array.isArray(binding.checks) ||
      typeof binding.budget !== "object" || binding.budget === null) return false;
  return binding.runId === right.runId && binding.changeId === right.changeId && binding.taskId === right.taskId &&
    binding.revision === right.revision && binding.approvalDigest === right.approvalDigest && binding.baseCommit === right.baseCommit &&
    binding.deadline === right.deadline && binding.timeoutMs === right.timeoutMs &&
    binding.budget.wallSeconds === right.budget.wallSeconds && binding.budget.maxReportedTokens === right.budget.maxReportedTokens &&
    binding.writePaths.length === right.writePaths.length && binding.writePaths.every((value, index) => value === right.writePaths[index]) &&
    binding.checks.length === right.checks.length && binding.checks.every((value, index) => value === right.checks[index]);
}

function validCapabilities(value: unknown, mission: MissionManifest, timeoutMs: number): value is RuntimeCapabilities {
  if (typeof value !== "object" || value === null) return false;
  const capabilities = value as Partial<RuntimeCapabilities>;
  return capabilities.runtimeId === mission.runtime && typeof capabilities.available === "boolean" &&
    Number.isSafeInteger(capabilities.maximumWallSeconds) && (capabilities.maximumWallSeconds as number) >= 0 &&
    typeof capabilities.supportsCancellation === "boolean" &&
    (capabilities.reason === undefined || typeof capabilities.reason === "string") &&
    bindingMatches(capabilities.binding, runtimeMissionBinding(mission, timeoutMs));
}

function validReceipt(value: RuntimeReceipt, mission: MissionManifest, timeoutMs: number): boolean {
  if (!value || value.runId !== mission.runId ||
      !["completed", "failed", "cancelled"].includes(value.status) ||
      typeof value.startedAt !== "string" || typeof value.finishedAt !== "string" ||
      (value.exitCode !== null && !Number.isInteger(value.exitCode)) ||
      (value.processId !== null && (!Number.isSafeInteger(value.processId) || value.processId < 1)) ||
      typeof value.stdoutSummary !== "string" || typeof value.stderrSummary !== "string") return false;
  const started = Date.parse(value.startedAt);
  const finished = Date.parse(value.finishedAt);
  return Number.isFinite(started) && Number.isFinite(finished) && finished >= started && finished - started <= timeoutMs;
}

/** Validate approval and runtime capability before creating an isolated local worktree. */
export async function executeMission(
  manifestValue: unknown,
  policy: MissionPolicyContext,
  runtime: RuntimeAdapter,
  repositoryRoot: string,
  worktreeRoot: string,
): Promise<MissionRunResult> {
  const validation = validateMissionManifest(manifestValue, policy);
  if (!validation.ok) return { ok: false, code: validation.code, message: validation.message, validation };
  // Keep the approved snapshot private from both the caller and the runtime adapter.
  const mission = copyMission(validation.mission);
  const executionDeadlineMs = Math.min(
    Date.parse(mission.deadline),
    Date.now() + mission.budget.wallSeconds * 1_000,
  );
  if (runtime.runtimeId !== mission.runtime) {
    return { ok: false, code: "RUNTIME_MISMATCH", message: "The runtime adapter does not match the mission runtime." };
  }

  let capabilities: RuntimeCapabilities;
  const capabilityController = new AbortController();
  let capabilityTimer: ReturnType<typeof setTimeout> | undefined;
  let capabilityTimedOut = false;
  let capabilityTimeoutMs = 0;
  try {
    const availableMs = executionDeadlineMs - Date.now();
    if (availableMs <= 0) {
      return { ok: false, code: "MISSION_TIMEOUT", message: "The mission deadline expired before runtime capability checks." };
    }
    capabilityTimeoutMs = Math.min(validation.timeoutMs, availableMs);
    const timeout = new Promise<never>((_resolve, reject) => {
      capabilityTimer = setTimeout(() => {
        capabilityTimedOut = true;
        capabilityController.abort();
        reject(new Error("MISSION_TIMEOUT"));
      }, capabilityTimeoutMs);
    });
    capabilities = await Promise.race([
      runtime.capabilities(copyMission(mission), capabilityTimeoutMs, capabilityController.signal),
      timeout,
    ]);
  } catch {
    return {
      ok: false,
      code: capabilityTimedOut ? "MISSION_TIMEOUT" : "RUNTIME_CAPABILITY_FAILED",
      message: capabilityTimedOut
        ? "The mission deadline expired during runtime capability checks; no worktree or run was created."
        : "The runtime capability check failed before any worktree or run was created.",
    };
  } finally {
    if (capabilityTimer !== undefined) clearTimeout(capabilityTimer);
  }
  if (executionDeadlineMs <= Date.now()) {
    return { ok: false, code: "MISSION_TIMEOUT", message: "The mission deadline expired during runtime capability checks; no worktree or run was created." };
  }
  if (!validCapabilities(capabilities, mission, capabilityTimeoutMs)) {
    return { ok: false, code: "RUNTIME_BINDING_INVALID", message: "The runtime capability response did not bind the exact mission scope and budget." };
  }
  if (!capabilities.available) {
    return {
      ok: false,
      code: "RUNTIME_UNAVAILABLE",
      message: capabilities.reason || "The configured runtime is unavailable; no worktree or run was created.",
    };
  }
  if (!capabilities.supportsCancellation || capabilities.maximumWallSeconds < mission.budget.wallSeconds) {
    return { ok: false, code: "RUNTIME_BOUNDS_UNSUPPORTED", message: "The runtime cannot enforce the mission timeout and wall-time budget." };
  }
  if (executionDeadlineMs <= Date.now()) {
    return { ok: false, code: "MISSION_TIMEOUT", message: "The mission deadline expired during runtime capability checks; no worktree or run was created." };
  }

  let worktree: LocalWorktree;
  const worktreeTimeoutMs = executionDeadlineMs - Date.now();
  if (worktreeTimeoutMs <= 0) {
    return { ok: false, code: "MISSION_TIMEOUT", message: "The mission deadline expired before worktree setup." };
  }
  try {
    worktree = createLocalWorktree(repositoryRoot, worktreeRoot, mission.runId, mission.baseCommit, worktreeTimeoutMs);
  } catch (error) {
    const timedOut = executionDeadlineMs <= Date.now();
    return {
      ok: false,
      code: timedOut ? "MISSION_TIMEOUT" : "WORKTREE_BLOCKED",
      message: timedOut
        ? "The mission deadline expired during isolated worktree setup."
        : error instanceof WorktreeError ? error.message : "The isolated worktree could not be created.",
    };
  }

  const remainingMs = executionDeadlineMs - Date.now();
  if (remainingMs <= 0) {
    return { ok: false, code: "MISSION_TIMEOUT", message: "The mission deadline expired before the runtime started.", worktree };
  }

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timeoutHit = false;
  try {
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        timeoutHit = true;
        controller.abort();
        reject(new Error("MISSION_TIMEOUT"));
      }, remainingMs);
    });
    const receipt = await Promise.race([
      runtime.start(copyMission(mission), worktree.path, remainingMs, controller.signal),
      timeout,
    ]);
    if (!validReceipt(receipt, mission, remainingMs)) {
      return { ok: false, code: "RUNTIME_RECEIPT_INVALID", message: "The runtime returned a receipt with mismatched or out-of-budget metadata.", worktree };
    }
    if (receipt.status !== "completed" || receipt.exitCode !== 0) {
      return { ok: false, code: "RUNTIME_FAILED", message: "The bounded runtime did not complete successfully.", worktree };
    }
    return { ok: true, mission, worktree, receipt };
  } catch (error) {
    const timedOut = timeoutHit || (error instanceof Error && error.message === "MISSION_TIMEOUT");
    if (!controller.signal.aborted) controller.abort();
    return {
      ok: false,
      code: timedOut ? "MISSION_TIMEOUT" : "RUNTIME_FAILED",
      message: timedOut ? "The runtime exceeded the mission timeout and received a cancellation signal." : "The runtime failed; its isolated worktree was preserved for review.",
      worktree,
    };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
