import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { matchesWriteScope } from "../../core/src/artifacts.ts";
import { validateMissionManifest, type MissionManifest, type MissionPolicyContext, type MissionValidationResult } from "../../core/src/mission.ts";
import {
  runtimeMissionBinding,
  type RuntimeAdapter,
  type RuntimeCapabilities,
  type RuntimeCheckCommand,
  type RuntimeCheckReceipt,
  type RuntimeReceipt,
} from "../../core/src/runtime.ts";
import { createLocalWorktree, listWorktreeChangedPaths, type LocalWorktree, WorktreeError } from "../../git/src/worktree.ts";

export type MissionRunResult =
  | { ok: true; mission: MissionManifest; worktree: LocalWorktree; receipt: RuntimeReceipt; checks: RuntimeCheckReceipt[] }
  | {
      ok: false;
      code: string;
      message: string;
      worktree?: LocalWorktree;
      validation?: MissionValidationResult;
      checks?: RuntimeCheckReceipt[];
      outOfScopePaths?: string[];
      indeterminate?: boolean;
    };

export type CheckResolution =
  | { ok: true; commands: RuntimeCheckCommand[] }
  | { ok: false; code: string; message: string };

export type BoundedCall<T> = { ok: true; value: T } | { ok: false; timedOut: boolean; indeterminate: boolean };
type ScopeValidation =
  | { ok: true }
  | { ok: false; code: string; message: string; outOfScopePaths?: string[] };

const MAX_TIMER_MS = 2_147_483_647;
const CANCELLATION_ACK_TIMEOUT_MS = 500;

function checkCommandDigest(checkId: string, step: number, argv: readonly string[], timeoutMs: number): string {
  return "sha256:" + createHash("sha256").update(JSON.stringify([checkId, step, argv, timeoutMs])).digest("hex");
}

function copyCheckCommands(commands: readonly RuntimeCheckCommand[]): RuntimeCheckCommand[] {
  return commands.map(command => ({ ...command, argv: [...command.argv] }));
}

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

function sameStrings(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function bindingMatches(left: unknown, right: RuntimeCapabilities["binding"]): boolean {
  if (typeof left !== "object" || left === null) return false;
  const binding = left as Partial<RuntimeCapabilities["binding"]>;
  if (!Array.isArray(binding.contextRefs) || !Array.isArray(binding.writePaths) ||
      !Array.isArray(binding.checks) || !Array.isArray(binding.remoteEffects) ||
      typeof binding.budget !== "object" || binding.budget === null) return false;
  return binding.runId === right.runId && binding.repoId === right.repoId && binding.runtime === right.runtime &&
    binding.changeId === right.changeId && binding.taskId === right.taskId && binding.revision === right.revision &&
    binding.approvalDigest === right.approvalDigest && binding.baseCommit === right.baseCommit &&
    binding.deadline === right.deadline && binding.maxAttempts === right.maxAttempts &&
    binding.networkPolicy === right.networkPolicy && binding.timeoutMs === right.timeoutMs &&
    binding.budget.wallSeconds === right.budget.wallSeconds &&
    binding.budget.maxReportedTokens === right.budget.maxReportedTokens &&
    sameStrings(binding.contextRefs, right.contextRefs) && sameStrings(binding.writePaths, right.writePaths) &&
    sameStrings(binding.checks, right.checks) && sameStrings(binding.remoteEffects, right.remoteEffects);
}

export function validCapabilities(value: unknown, mission: MissionManifest, timeoutMs: number): value is RuntimeCapabilities {
  if (typeof value !== "object" || value === null) return false;
  const capabilities = value as Partial<RuntimeCapabilities>;
  return capabilities.runtimeId === mission.runtime && typeof capabilities.available === "boolean" &&
    Number.isSafeInteger(capabilities.maximumWallSeconds) && (capabilities.maximumWallSeconds as number) >= 0 &&
    typeof capabilities.supportsCancellation === "boolean" && typeof capabilities.networkDenyEnforced === "boolean" &&
    typeof capabilities.filesystemSandboxEnforced === "boolean" &&
    (capabilities.reason === undefined || typeof capabilities.reason === "string") &&
    bindingMatches(capabilities.binding, runtimeMissionBinding(mission, timeoutMs));
}

export function resolveCheckCommands(mission: MissionManifest, policy: MissionPolicyContext): CheckResolution {
  const commands: RuntimeCheckCommand[] = [];
  const definitions = policy.approvalContext.trustedCheckDefinitions;
  for (const checkId of mission.checks) {
    const rawDefinition = definitions.get(checkId);
    if (typeof rawDefinition !== "object" || rawDefinition === null || Array.isArray(rawDefinition)) {
      return { ok: false, code: "MISSION_CHECK_UNAVAILABLE", message: `No trusted executable definition is available for ${checkId}.` };
    }
    const definition = rawDefinition as { state?: unknown; steps?: unknown };
    if (definition.state !== "executable" || !Array.isArray(definition.steps) || definition.steps.length === 0) {
      return { ok: false, code: "MISSION_CHECK_UNAVAILABLE", message: `Required check ${checkId} is not executable.` };
    }
    for (const [index, rawStep] of definition.steps.entries()) {
      if (typeof rawStep !== "object" || rawStep === null || Array.isArray(rawStep)) {
        return { ok: false, code: "MISSION_CHECK_INVALID", message: `The trusted definition for ${checkId} has an invalid step.` };
      }
      const step = rawStep as { argv?: unknown; timeoutMs?: unknown };
      if (!Array.isArray(step.argv) || step.argv.length === 0 ||
          step.argv.some(argument => typeof argument !== "string" || argument.includes("\0")) ||
          typeof step.argv[0] !== "string" || step.argv[0].length === 0 ||
          !Number.isSafeInteger(step.timeoutMs) || (step.timeoutMs as number) < 1 || (step.timeoutMs as number) > MAX_TIMER_MS) {
        return { ok: false, code: "MISSION_CHECK_INVALID", message: `The trusted definition for ${checkId} has an invalid argv or timeout.` };
      }
      const argv = [...step.argv] as string[];
      const timeoutMs = step.timeoutMs as number;
      commands.push({ checkId, step: index + 1, argv, timeoutMs, commandDigest: checkCommandDigest(checkId, index + 1, argv, timeoutMs) });
    }
  }
  return { ok: true, commands };
}

function validReceipt(
  value: unknown,
  mission: MissionManifest,
  timeoutMs: number,
  invocationStartedAt: number,
  deadlineMs: number,
  observedAt: number,
): value is RuntimeReceipt {
  if (typeof value !== "object" || value === null) return false;
  const receipt = value as Partial<RuntimeReceipt>;
  if (receipt.runId !== mission.runId || !["completed", "failed", "cancelled"].includes(receipt.status as string) ||
      typeof receipt.startedAt !== "string" || typeof receipt.finishedAt !== "string" ||
      (receipt.exitCode !== null && !Number.isInteger(receipt.exitCode)) ||
      (receipt.processId !== null && (!Number.isSafeInteger(receipt.processId) || (receipt.processId as number) < 1)) ||
      typeof receipt.stdoutSummary !== "string" || typeof receipt.stderrSummary !== "string") return false;
  const started = Date.parse(receipt.startedAt);
  const finished = Date.parse(receipt.finishedAt);
  return Number.isFinite(started) && Number.isFinite(finished) && started >= invocationStartedAt &&
    finished >= started && finished - started <= timeoutMs && finished <= deadlineMs && finished <= observedAt;
}

function validCheckReceipts(
  value: unknown,
  mission: MissionManifest,
  commands: readonly RuntimeCheckCommand[],
  invocationStartedAt: number,
  deadlineMs: number,
  observedAt: number,
): value is RuntimeCheckReceipt[] {
  if (!Array.isArray(value) || value.length !== commands.length) return false;
  return value.every((rawReceipt, index) => {
    if (typeof rawReceipt !== "object" || rawReceipt === null) return false;
    const receipt = rawReceipt as Partial<RuntimeCheckReceipt>;
    const command = commands[index]!;
    if (receipt.runId !== mission.runId || receipt.baseCommit !== mission.baseCommit ||
        receipt.checkId !== command.checkId || receipt.step !== command.step ||
        receipt.commandDigest !== command.commandDigest ||
        !["passed", "failed", "not-run"].includes(receipt.status as string) ||
        typeof receipt.startedAt !== "string" || typeof receipt.finishedAt !== "string" ||
        (receipt.exitCode !== null && !Number.isInteger(receipt.exitCode))) return false;
    const started = Date.parse(receipt.startedAt);
    const finished = Date.parse(receipt.finishedAt);
    return Number.isFinite(started) && Number.isFinite(finished) && started >= invocationStartedAt && finished >= started &&
      finished - started <= command.timeoutMs && finished <= deadlineMs && finished <= observedAt &&
      (receipt.status !== "passed" || receipt.exitCode === 0) &&
      (receipt.status !== "not-run" || receipt.exitCode === null);
  });
}

async function settledAfterAbort<T>(operation: Promise<T>): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation.then(() => true, () => true),
      new Promise<boolean>(resolve => {
        timer = setTimeout(() => resolve(false), CANCELLATION_ACK_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/** Abort at the deadline, then allow a bounded termination acknowledgement. */
export async function callBounded<T>(deadlineMs: number, controller: AbortController, operation: () => Promise<T>): Promise<BoundedCall<T>> {
  const remainingMs = deadlineMs - Date.now();
  if (remainingMs <= 0) {
    controller.abort();
    return { ok: false, timedOut: true, indeterminate: false };
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;
  const operationPromise = Promise.resolve().then(() => {
    if (deadlineMs <= Date.now()) {
      controller.abort();
      throw new Error("MISSION_TIMEOUT");
    }
    return operation();
  });
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
      reject(new Error("MISSION_TIMEOUT"));
    }, remainingMs);
  });
  try {
    const value = await Promise.race([operationPromise, timeout]);
    if (Date.now() >= deadlineMs) {
      controller.abort();
      const settled = await settledAfterAbort(operationPromise);
      return { ok: false, timedOut: true, indeterminate: !settled };
    }
    return { ok: true, value };
  } catch {
    const deadlineReached = timedOut || Date.now() >= deadlineMs;
    if (deadlineReached) {
      if (!controller.signal.aborted) controller.abort();
      const settled = await settledAfterAbort(operationPromise);
      return { ok: false, timedOut: true, indeterminate: !settled };
    }
    return { ok: false, timedOut: false, indeterminate: false };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

function validateWorktreeScope(worktree: LocalWorktree, mission: MissionManifest, deadlineMs: number): ScopeValidation {
  const remainingMs = deadlineMs - Date.now();
  if (remainingMs <= 0) return { ok: false, code: "MISSION_TIMEOUT", message: "The mission deadline expired during scope verification." };
  let changedPaths: string[];
  try {
    changedPaths = listWorktreeChangedPaths(worktree.path, mission.baseCommit, remainingMs);
  } catch (error) {
    const timedOut = deadlineMs <= Date.now();
    return {
      ok: false,
      code: timedOut ? "MISSION_TIMEOUT" : "WORKTREE_DIFF_FAILED",
      message: timedOut ? "The mission deadline expired during worktree diff verification." :
        error instanceof WorktreeError ? error.message : "The worktree diff could not be verified.",
    };
  }
  const outOfScopePaths = changedPaths.filter(path => !matchesWriteScope(path, mission.writePaths));
  return outOfScopePaths.length === 0
    ? { ok: true }
    : {
        ok: false,
        code: "WORKTREE_SCOPE_VIOLATION",
        message: "The runtime changed files outside the approved task write paths.",
        outOfScopePaths,
      };
}

/** Validate approval and runtime capabilities before creating a worktree, then verify execution evidence. */
export async function executeMission(
  manifestValue: unknown,
  policy: MissionPolicyContext,
  runtime: RuntimeAdapter,
  repositoryRoot: string,
  worktreeRoot: string,
): Promise<MissionRunResult> {
  const validation = validateMissionManifest(manifestValue, policy);
  if (!validation.ok) return { ok: false, code: validation.code, message: validation.message, validation };
  const mission = copyMission(validation.mission);
  let trustedRoot: string;
  try {
    trustedRoot = realpathSync(policy.approvalContext.root);
    if (trustedRoot !== realpathSync(repositoryRoot)) throw new Error("Repository mismatch");
  } catch {
    return { ok: false, code: "MISSION_REPOSITORY_MISMATCH", message: "The execution checkout does not match the validated approval repository." };
  }
  const executionDeadlineMs = Math.min(
    Date.parse(mission.deadline),
    Date.now() + mission.budget.wallSeconds * 1_000,
  );
  if (runtime.runtimeId !== mission.runtime) {
    return { ok: false, code: "RUNTIME_MISMATCH", message: "The runtime adapter does not match the mission runtime." };
  }
  const checkResolution = resolveCheckCommands(mission, policy);
  if (!checkResolution.ok) return { ok: false, code: checkResolution.code, message: checkResolution.message };
  const checkCommands = checkResolution.commands;

  const capabilityController = new AbortController();
  const availableMs = executionDeadlineMs - Date.now();
  if (availableMs <= 0) {
    return { ok: false, code: "MISSION_TIMEOUT", message: "The mission deadline expired before runtime capability checks." };
  }
  const capabilityTimeoutMs = Math.min(validation.timeoutMs, availableMs);
  const capabilityCall = await callBounded(
    Date.now() + capabilityTimeoutMs,
    capabilityController,
    () => runtime.capabilities(copyMission(mission), capabilityTimeoutMs, capabilityController.signal),
  );
  if (!capabilityCall.ok) {
    return {
      ok: false,
      code: capabilityCall.indeterminate ? "RUNTIME_CAPABILITY_INDETERMINATE" : capabilityCall.timedOut ? "MISSION_TIMEOUT" : "RUNTIME_CAPABILITY_FAILED",
      message: capabilityCall.indeterminate
        ? "The runtime capability probe did not acknowledge cancellation; no worktree or run was created."
        : capabilityCall.timedOut ? "The mission deadline expired during runtime capability checks; no worktree or run was created."
          : "The runtime capability check failed before any worktree or run was created.",
      indeterminate: capabilityCall.indeterminate,
    };
  }
  const capabilities: RuntimeCapabilities = capabilityCall.value;
  if (executionDeadlineMs <= Date.now()) {
    return { ok: false, code: "MISSION_TIMEOUT", message: "The mission deadline expired during runtime capability checks; no worktree or run was created." };
  }
  if (!validCapabilities(capabilities, mission, capabilityTimeoutMs)) {
    return { ok: false, code: "RUNTIME_BINDING_INVALID", message: "The runtime capability response did not bind the complete mission authority and budget." };
  }
  if (!capabilities.available) {
    return {
      ok: false,
      code: "RUNTIME_UNAVAILABLE",
      message: capabilities.reason || "The configured runtime is unavailable; no worktree or run was created.",
    };
  }
  if (!capabilities.networkDenyEnforced) {
    return { ok: false, code: "RUNTIME_NETWORK_POLICY_UNENFORCED", message: "The runtime cannot enforce the mission's deny-by-default network policy." };
  }
  if (!capabilities.filesystemSandboxEnforced) {
    return { ok: false, code: "RUNTIME_FILESYSTEM_SANDBOX_UNENFORCED", message: "The runtime cannot contain writes to the isolated workspace." };
  }
  if (!capabilities.supportsCancellation || capabilities.maximumWallSeconds < mission.budget.wallSeconds) {
    return { ok: false, code: "RUNTIME_BOUNDS_UNSUPPORTED", message: "The runtime cannot enforce cancellation and the mission wall-time budget." };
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
    worktree = createLocalWorktree(trustedRoot, worktreeRoot, mission.runId, mission.baseCommit, worktreeTimeoutMs);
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

  const controller = new AbortController();
  const runtimeStartedAt = Date.now();
  const runtimeCall = await callBounded(
    executionDeadlineMs,
    controller,
    () => runtime.start(copyMission(mission), worktree.path, executionDeadlineMs - Date.now(), controller.signal),
  );
  if (!runtimeCall.ok) {
    return {
      ok: false,
      code: runtimeCall.indeterminate ? "RUNTIME_INDETERMINATE" : runtimeCall.timedOut ? "MISSION_TIMEOUT" : "RUNTIME_FAILED",
      message: runtimeCall.indeterminate
        ? "The runtime did not acknowledge cancellation; its isolated worktree was preserved for review."
        : runtimeCall.timedOut
        ? "The runtime exceeded the mission deadline and acknowledged cancellation before return."
        : "The runtime failed; its isolated worktree was preserved for review.",
      worktree,
      indeterminate: runtimeCall.indeterminate,
    };
  }
  const observedAt = Date.now();
  const receipt = runtimeCall.value;
  const remainingRuntimeMs = executionDeadlineMs - runtimeStartedAt;
  if (!validReceipt(receipt, mission, remainingRuntimeMs, runtimeStartedAt, executionDeadlineMs, observedAt)) {
    return { ok: false, code: "RUNTIME_RECEIPT_INVALID", message: "The runtime returned mismatched or out-of-window receipt metadata.", worktree };
  }
  if (receipt.status !== "completed" || receipt.exitCode !== 0) {
    return { ok: false, code: "RUNTIME_FAILED", message: "The bounded runtime did not complete successfully.", worktree };
  }

  const runtimeScope = validateWorktreeScope(worktree, mission, executionDeadlineMs);
  if (!runtimeScope.ok) return { ...runtimeScope, ok: false, worktree };

  const checkController = new AbortController();
  const checksStartedAt = Date.now();
  const checksCall = await callBounded(
    executionDeadlineMs,
    checkController,
    () => runtime.runChecks(copyMission(mission), worktree.path, copyCheckCommands(checkCommands), executionDeadlineMs - Date.now(), checkController.signal),
  );
  if (!checksCall.ok) {
    return {
      ok: false,
      code: checksCall.indeterminate ? "CHECK_INDETERMINATE" : checksCall.timedOut ? "MISSION_TIMEOUT" : "CHECK_EXECUTION_FAILED",
      message: checksCall.indeterminate
        ? "The required checks did not acknowledge cancellation; the isolated worktree was preserved for review."
        : checksCall.timedOut
        ? "The mission deadline expired while required checks were being stopped."
        : "The runtime failed while executing the trusted required checks.",
      worktree,
      indeterminate: checksCall.indeterminate,
    };
  }
  const checksObservedAt = Date.now();
  const checks = checksCall.value;
  if (!validCheckReceipts(checks, mission, checkCommands, checksStartedAt, executionDeadlineMs, checksObservedAt)) {
    return { ok: false, code: "CHECK_RECEIPT_INVALID", message: "The runtime returned missing or out-of-window check evidence.", worktree };
  }
  if (checks.some(check => check.status !== "passed" || check.exitCode !== 0)) {
    return { ok: false, code: "CHECK_FAILED", message: "One or more required checks failed or were not run.", worktree, checks };
  }

  const checksScope = validateWorktreeScope(worktree, mission, executionDeadlineMs);
  if (!checksScope.ok) return { ...checksScope, ok: false, worktree, checks };
  if (Date.now() >= executionDeadlineMs) {
    return { ok: false, code: "MISSION_TIMEOUT", message: "The mission deadline expired before verification completed.", worktree, checks };
  }
  if (checksStartedAt >= executionDeadlineMs) {
    return { ok: false, code: "MISSION_TIMEOUT", message: "The mission deadline expired before required checks started.", worktree, checks };
  }
  return { ok: true, mission, worktree, receipt, checks };
}
