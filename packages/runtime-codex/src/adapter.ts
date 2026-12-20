import type { MissionManifest } from "../../core/src/mission.ts";
import {
  runtimeMissionBinding,
  type RuntimeAdapter,
  type RuntimeCapabilities,
  type RuntimeReceipt,
} from "../../core/src/runtime.ts";

/** Feasibility boundary for Codex; it deliberately performs no launch or network call. */
export class CodexRuntimeAdapter implements RuntimeAdapter {
  readonly runtimeId = "codex";

  async capabilities(mission: MissionManifest, timeoutMs: number, _signal: AbortSignal): Promise<RuntimeCapabilities> {
    return {
      runtimeId: this.runtimeId,
      available: false,
      reason: "A bounded Codex launch is not configured for this local adapter.",
      maximumWallSeconds: 0,
      supportsCancellation: false,
      binding: runtimeMissionBinding(mission, timeoutMs),
    };
  }

  async start(_mission: MissionManifest, _workspace: string, _timeoutMs: number, _signal: AbortSignal): Promise<RuntimeReceipt> {
    throw new Error("Codex runtime is unavailable; no process was started.");
  }
}
