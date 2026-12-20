import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { MissionManifest } from "../../packages/core/src/mission.ts";
import {
  runtimeMissionBinding,
  type RuntimeAdapter,
  type RuntimeCapabilities,
  type RuntimeCheckCommand,
  type RuntimeCheckReceipt,
  type RuntimeReceipt,
} from "../../packages/core/src/runtime.ts";

export interface FakeRuntimeOptions {
  available?: boolean;
  capabilityDelayMs?: number;
  delayMs?: number;
  mismatchBinding?: boolean;
  mismatchBindingField?: "contextRefs" | "networkPolicy" | "repoId";
  maximumWallSeconds?: number;
  networkDenyEnforced?: boolean;
  filesystemSandboxEnforced?: boolean;
  receiptTimeOffsetMs?: number;
  resultPath?: string;
  cancellationDelayMs?: number;
  writeAfterAbort?: boolean;
}

export class FakeRuntimeAdapter implements RuntimeAdapter {
  readonly runtimeId = "fake";
  starts = 0;
  cancellationAcknowledgedAt: number | undefined;
  lateWriteCompletedAt: number | undefined;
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
    if (this.options.mismatchBindingField === "contextRefs") binding.contextRefs.push("unapproved.md");
    if (this.options.mismatchBindingField === "networkPolicy") binding.networkPolicy = "explicit-allowlist";
    if (this.options.mismatchBindingField === "repoId") binding.repoId = "other-repo";
    const available = this.options.available ?? true;
    return {
      runtimeId: this.runtimeId,
      available,
      ...(available ? {} : { reason: "Fake runtime is disabled for this test." }),
      maximumWallSeconds: this.options.maximumWallSeconds ?? 120,
      supportsCancellation: true,
      networkDenyEnforced: this.options.networkDenyEnforced ?? true,
      filesystemSandboxEnforced: this.options.filesystemSandboxEnforced ?? true,
      binding,
    };
  }

  async start(mission: MissionManifest, workspace: string, _timeoutMs: number, signal: AbortSignal): Promise<RuntimeReceipt> {
    this.starts += 1;
    const offset = this.options.receiptTimeOffsetMs ?? 0;
    const startedAt = new Date(Date.now() + offset).toISOString();
    const delayMs = this.options.delayMs ?? 0;
    if (delayMs > 0) {
      await new Promise<void>((resolve, reject) => {
        let timer: ReturnType<typeof setTimeout>;
        const onAbort = (): void => {
          clearTimeout(timer);
          signal.removeEventListener("abort", onAbort);
          setTimeout(() => {
            if (this.options.writeAfterAbort) {
              this.writeResult(workspace, "fake runtime wrote during cancellation\n");
              this.lateWriteCompletedAt = Date.now();
            }
            this.cancellationAcknowledgedAt = Date.now();
            reject(new Error("Fake runtime acknowledged cancellation after stopping writes."));
          }, this.options.cancellationDelayMs ?? 0);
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

    this.writeResult(workspace, "fake runtime completed\n");
    const finishedAt = new Date(Date.now() + offset).toISOString();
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

  async runChecks(
    mission: MissionManifest,
    workspace: string,
    checks: readonly RuntimeCheckCommand[],
    timeoutMs: number,
    signal: AbortSignal,
  ): Promise<RuntimeCheckReceipt[]> {
    const startedAllAt = Date.now();
    return checks.map((check): RuntimeCheckReceipt => {
      const commandDigest = "sha256:" + createHash("sha256")
        .update(JSON.stringify([check.checkId, check.step, check.argv, check.timeoutMs]))
        .digest("hex");
      const startedAt = Date.now();
      const remainingMs = timeoutMs - (startedAt - startedAllAt);
      if (signal.aborted || remainingMs <= 0) {
        return {
          runId: mission.runId,
          baseCommit: mission.baseCommit,
          checkId: check.checkId,
          step: check.step,
          commandDigest,
          status: "not-run",
          startedAt: new Date(startedAt).toISOString(),
          finishedAt: new Date(startedAt).toISOString(),
          exitCode: null,
        };
      }
      const timeout = Math.min(check.timeoutMs, remainingMs);
      const result = spawnSync(check.argv[0]!, check.argv.slice(1), {
        cwd: workspace,
        shell: false,
        timeout,
        killSignal: "SIGKILL",
        windowsHide: true,
        encoding: "utf8",
        maxBuffer: 1_048_576,
        env: { PATH: process.env.PATH ?? "", LANG: "C", LC_ALL: "C" },
        stdio: ["ignore", "pipe", "pipe"],
      });
      const finishedAt = Date.now();
      return {
        runId: mission.runId,
        baseCommit: mission.baseCommit,
        checkId: check.checkId,
        step: check.step,
        commandDigest,
        status: !result.error && result.status === 0 && !result.signal ? "passed" : "failed",
        startedAt: new Date(startedAt).toISOString(),
        finishedAt: new Date(finishedAt).toISOString(),
        exitCode: result.status,
      };
    });
  }

  private writeResult(workspace: string, content: string): void {
    const resultPath = join(workspace, this.options.resultPath ?? "src/first/fake-runtime-result.txt");
    mkdirSync(dirname(resultPath), { recursive: true });
    writeFileSync(resultPath, content, { flag: "wx" });
  }
}
