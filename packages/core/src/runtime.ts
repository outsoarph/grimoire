import type { MissionManifest } from "./mission.ts";

export interface RuntimeMissionBinding {
  runId: string;
  changeId: string;
  taskId: string;
  revision: number;
  approvalDigest: string;
  baseCommit: string;
  writePaths: string[];
  checks: string[];
  deadline: string;
  budget: MissionManifest["budget"];
  timeoutMs: number;
}

export interface RuntimeCapabilities {
  runtimeId: string;
  available: boolean;
  reason?: string;
  maximumWallSeconds: number;
  supportsCancellation: boolean;
  binding: RuntimeMissionBinding;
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
  capabilities(mission: MissionManifest, timeoutMs: number, signal: AbortSignal): Promise<RuntimeCapabilities>;
  start(mission: MissionManifest, workspace: string, timeoutMs: number, signal: AbortSignal): Promise<RuntimeReceipt>;
}

export function runtimeMissionBinding(mission: MissionManifest, timeoutMs: number): RuntimeMissionBinding {
  return {
    runId: mission.runId,
    changeId: mission.changeId,
    taskId: mission.taskId,
    revision: mission.revision,
    approvalDigest: mission.approvalDigest,
    baseCommit: mission.baseCommit,
    writePaths: [...mission.writePaths],
    checks: [...mission.checks],
    deadline: mission.deadline,
    budget: { ...mission.budget },
    timeoutMs,
  };
}
