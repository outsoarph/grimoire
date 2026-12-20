import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { MissionManifest } from "../../packages/core/src/mission.ts";
import {
  runtimeMissionBinding,
  type RuntimeAdapter,
  type RuntimeCapabilities,
  type RuntimeReceipt,
} from "../../packages/core/src/runtime.ts";

export interface FakeRuntimeOptions {
  available?: boolean;
  capabilityDelayMs?: number;
  delayMs?: number;
  mismatchBinding?: boolean;
  maximumWallSeconds?: number;
}

export class FakeRuntimeAdapter implements RuntimeAdapter {
  readonly runtimeId = "fake";
  starts = 0;
  private readonly options: FakeRuntimeOptions;

  constructor(options: FakeRuntimeOptions = {}) {
    this.options = options;
  }

  async capabilities(mission: MissionManifest, timeoutMs: number, signal: AbortSignal): Promise<RuntimeCapabilities> {
    if ((this.options.capabilityDelayMs ?? 0) > 0) {
      await new Promise<void>((resolve, reject) => {
        let timer: ReturnType<typeof setTimeout>;
        const onAbort = (): void => {
          clearTimeout(timer);
          signal.removeEventListener("abort", onAbort);
          reject(new Error("Fake capability check received cancellation."));
        };
        timer = setTimeout(() => {
          signal.removeEventListener("abort", onAbort);
          resolve();
        }, this.options.capabilityDelayMs);
        if (signal.aborted) onAbort();
        else signal.addEventListener("abort", onAbort, { once: true });
      });
    }
    const binding = runtimeMissionBinding(mission, timeoutMs);
    if (this.options.mismatchBinding) binding.baseCommit = "f".repeat(40);
    const available = this.options.available ?? true;
    return {
      runtimeId: this.runtimeId,
      available,
      ...(available ? {} : { reason: "Fake runtime is disabled for this test." }),
      maximumWallSeconds: this.options.maximumWallSeconds ?? 120,
      supportsCancellation: true,
      binding,
    };
  }

  async start(mission: MissionManifest, workspace: string, _timeoutMs: number, signal: AbortSignal): Promise<RuntimeReceipt> {
    this.starts += 1;
    const startedAt = new Date().toISOString();
    const delayMs = this.options.delayMs ?? 0;
    if (delayMs > 0) {
      await new Promise<void>((resolve, reject) => {
        let timer: ReturnType<typeof setTimeout>;
        const onAbort = (): void => {
          clearTimeout(timer);
          signal.removeEventListener("abort", onAbort);
          reject(new Error("Fake runtime received cancellation."));
        };
        timer = setTimeout(() => {
          signal.removeEventListener("abort", onAbort);
          resolve();
        }, delayMs);
        if (signal.aborted) onAbort();
        else signal.addEventListener("abort", onAbort, { once: true });
      });
    }
    if (signal.aborted) throw new Error("Fake runtime received cancellation.");

    const resultPath = join(workspace, "src/first/fake-runtime-result.txt");
    mkdirSync(dirname(resultPath), { recursive: true });
    writeFileSync(resultPath, "fake runtime completed\n", { flag: "wx" });
    const finishedAt = new Date().toISOString();
    return {
      runId: mission.runId,
      status: "completed",
      startedAt,
      finishedAt,
      exitCode: 0,
      processId: null,
      stdoutSummary: "fake runtime completed",
      stderrSummary: "",
    };
  }
}
