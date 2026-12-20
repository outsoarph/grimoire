import type { MissionManifest } from "./mission.ts";

export interface RuntimeMissionBinding {
  runId: string;
  repoId: string;
  runtime: string;
  changeId: string;
  taskId: string;
  revision: number;
  approvalDigest: string;
  baseCommit: string;
  contextRefs: string[];
  writePaths: string[];
  checks: string[];
  deadline: string;
  maxAttempts: number;
  budget: MissionManifest["budget"];
  networkPolicy: MissionManifest["networkPolicy"];
  remoteEffects: MissionManifest["remoteEffects"];
  timeoutMs: number;
}

export interface RuntimeCapabilities {
  runtimeId: string;
  available: boolean;
  reason?: string;
  maximumWallSeconds: number;
  /** True only when abort settles start/runChecks after the complete process tree can no longer write. */
  supportsCancellation: boolean;
  /** True only when a launcher enforces deny-by-default networking for runtime and check processes. */
  networkDenyEnforced: boolean;
  /** True only when runtime and check processes cannot write outside the isolated workspace. */
  filesystemSandboxEnforced: boolean;
  binding: RuntimeMissionBinding;
}

export interface RuntimeCheckCommand {
  checkId: string;
  step: number;
  argv: string[];
  timeoutMs: number;
  commandDigest: string;
}

export interface RuntimeCheckReceipt {
  runId: string;
  baseCommit: string;
  checkId: string;
  step: number;
  commandDigest: string;
  status: "passed" | "failed" | "not-run";
  startedAt: string;
  finishedAt: string;
  exitCode: number | null;
  /** Optional bounded output summaries for verification evidence. */
  stdoutSummary?: string;
  stderrSummary?: string;
}

export interface RuntimeReceipt {
  runId: string;
  status: "completed" | "failed" | "cancelled";
  startedAt: string;
  finishedAt: string;
  exitCode: number | null;
  processId: number | null;
  stdoutSummary: string;
  stderrSummary: string;
}

export interface RuntimeAdapter {
  readonly runtimeId: string;
  /** Capability probing must be read-only and settle after abort without external effects. */
  capabilities(mission: MissionManifest, timeoutMs: number, signal: AbortSignal): Promise<RuntimeCapabilities>;
  /** On abort, settle only after the runtime process tree is stopped and can no longer write. */
  start(mission: MissionManifest, workspace: string, timeoutMs: number, signal: AbortSignal): Promise<RuntimeReceipt>;
  /** Execute only the supplied trusted checks in the same network-restricted workspace. */
  runChecks(
    mission: MissionManifest,
    workspace: string,
    checks: readonly RuntimeCheckCommand[],
    timeoutMs: number,
    signal: AbortSignal,
  ): Promise<RuntimeCheckReceipt[]>;
}

export function runtimeMissionBinding(mission: MissionManifest, timeoutMs: number): RuntimeMissionBinding {
  return {
    runId: mission.runId,
    repoId: mission.repoId,
    runtime: mission.runtime,
    changeId: mission.changeId,
    taskId: mission.taskId,
    revision: mission.revision,
    approvalDigest: mission.approvalDigest,
    baseCommit: mission.baseCommit,
    contextRefs: [...mission.contextRefs],
    writePaths: [...mission.writePaths],
    checks: [...mission.checks],
    deadline: mission.deadline,
    maxAttempts: mission.maxAttempts,
    budget: { ...mission.budget },
    networkPolicy: mission.networkPolicy,
    remoteEffects: [...mission.remoteEffects],
    timeoutMs,
  };
}
