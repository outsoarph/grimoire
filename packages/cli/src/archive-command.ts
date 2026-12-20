import { userInfo } from "node:os";
import { spawnSync } from "node:child_process";
import { CHECKS } from "../../../scripts/bootstrap/check-registry.ts";
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadChange, type ChangeBundlePaths } from "../../core/src/artifacts.ts";
import { runArchive } from "./archive-runner.ts";
import type { ArchivePlanRequest, ArchiveSpecTarget } from "../../core/src/archive.ts";

type JsonObject = Record<string, unknown>;

export interface ArchiveCommandOptions {
  requestPath: string;
  dryRun: boolean;
  confirmLocalAcceptance: boolean;
}

export interface ArchiveCommandResult {
  ok: boolean;
  exitCode: number;
  data: Record<string, unknown>;
  diagnostics: { code: string; severity: "error"; message: string }[];
}

function object(value: unknown, label: string): JsonObject {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("ARCHIVE_REQUEST_INVALID: " + label + " must be an object.");
  }
  return value as JsonObject;
}

function exactKeys(value: JsonObject, expected: readonly string[], label: string): void {
  const actual = Object.keys(value).sort();
  const allowed = [...expected].sort();
  if (actual.length !== allowed.length || actual.some((key, index) => key !== allowed[index])) {
    throw new Error("ARCHIVE_REQUEST_INVALID: " + label + " has missing or unsupported fields.");
  }
}

function string(value: unknown, label: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error("ARCHIVE_REQUEST_INVALID: " + label + " must be a nonempty string.");
  }
  return value;
}

function strings(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || value.some(item => typeof item !== "string" || item.length === 0)) {
    throw new Error("ARCHIVE_REQUEST_INVALID: " + label + " must be an array of nonempty strings.");
  }
  return value as string[];
}

function parsePaths(value: unknown): ChangeBundlePaths {
  const raw = object(value, "paths");
  exactKeys(raw, ["change", "proposal", "baseline", "taskGraph", "design", "plan", "deltas", "approvalInputs"], "paths");
  const approvalInputs = object(raw.approvalInputs, "paths.approvalInputs");
  exactKeys(approvalInputs, ["constitution", "standards", "policies", "configs"], "paths.approvalInputs");
  return {
    change: string(raw.change, "paths.change"),
    proposal: string(raw.proposal, "paths.proposal"),
    baseline: string(raw.baseline, "paths.baseline"),
    taskGraph: string(raw.taskGraph, "paths.taskGraph"),
    design: string(raw.design, "paths.design"),
    plan: string(raw.plan, "paths.plan"),
    deltas: strings(raw.deltas, "paths.deltas"),
    approvalInputs: {
      constitution: string(approvalInputs.constitution, "paths.approvalInputs.constitution"),
      standards: strings(approvalInputs.standards, "paths.approvalInputs.standards"),
      policies: strings(approvalInputs.policies, "paths.approvalInputs.policies"),
      configs: strings(approvalInputs.configs, "paths.approvalInputs.configs"),
    },
    registeredCheckIds: new Set(CHECKS.keys()),
  };
}

function parseTargets(value: unknown): Omit<ArchiveSpecTarget, "baseSnapshot">[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("ARCHIVE_REQUEST_INVALID: specTargets must be a nonempty array.");
  }
  return value.map((item, index) => {
    const target = object(item, "specTargets[" + index + "]");
    exactKeys(target, ["capability", "path", "deltaPaths"], "specTargets[" + index + "]");
    return {
      capability: string(target.capability, "specTargets[" + index + "].capability"),
      path: string(target.path, "specTargets[" + index + "].path"),
      deltaPaths: strings(target.deltaPaths, "specTargets[" + index + "].deltaPaths"),
    };
  });
}

function git(root: string, args: readonly string[]): ReturnType<typeof spawnSync> {
  return spawnSync("git", ["-C", root, ...args], {
    cwd: root,
    encoding: "utf8",
    timeout: 10_000,
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
    shell: false,
  });
}

function currentCommit(root: string): string {
  const result = git(root, ["rev-parse", "--verify", "HEAD"]);
  if (result.error || result.status !== 0) {
    throw new Error("GIT_STATE_UNAVAILABLE: Git could not read the evaluated repository state.");
  }
  return result.stdout.trim();
}

function baseSnapshot(root: string, commit: string, path: string): string | null {
  const result = git(root, ["show", commit + ":" + path]);
  if (result.error) throw new Error("GIT_STATE_UNAVAILABLE: Git could not read the capability baseline.");
  if (result.status !== 0) return null;
  return result.stdout;
}

function readRequest(requestPath: string): JsonObject {
  let raw: unknown;
  let descriptor: number | undefined;
  try {
    const location = resolve(requestPath);
    const expected = lstatSync(location, { bigint: true });
    if (!expected.isFile() || expected.isSymbolicLink()) {
      throw new Error("The archive request path must be a regular file, not a link.");
    }
    descriptor = openSync(location, constants.O_RDONLY | constants.O_NOFOLLOW);
    const before = fstatSync(descriptor, { bigint: true });
    if (!before.isFile() || before.dev !== expected.dev || before.ino !== expected.ino) {
      throw new Error("The archive request changed while it was opened.");
    }
    const content = readFileSync(descriptor);
    const after = fstatSync(descriptor, { bigint: true });
    if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size ||
        before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs) {
      throw new Error("The archive request changed while it was read.");
    }
    raw = JSON.parse(content.toString("utf8")) as unknown;
  } catch (error) {
    const message = error instanceof Error ? error.message : "The archive request could not be read.";
    throw new Error("ARCHIVE_REQUEST_INVALID: " + message);
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
  }
  const request = object(raw, "request");
  exactKeys(request, ["schemaVersion", "paths", "acceptanceRecord", "verificationReports", "archiveDirectory", "specTargets"], "request");
  if (request.schemaVersion !== 1) throw new Error("ARCHIVE_REQUEST_INVALID: request.schemaVersion must be 1.");
  if (!Array.isArray(request.verificationReports)) {
    throw new Error("ARCHIVE_REQUEST_INVALID: verificationReports must be an array.");
  }
  return request;
}

/** Read a data-only request and construct authority and Git facts from this CLI process. */
export function executeArchiveCommand(root: string, options: ArchiveCommandOptions): ArchiveCommandResult {
  try {
    if (!options.confirmLocalAcceptance) {
      throw new Error("LOCAL_ACCEPTANCE_CONFIRMATION_REQUIRED: Pass --confirm-local-acceptance to use local acceptance evidence.");
    }
    const request = readRequest(options.requestPath);
    const paths = parsePaths(request.paths);
    const loaded = loadChange(root, paths);
    const evaluatedRef = currentCommit(root);
    const targets = parseTargets(request.specTargets).map(target => ({
      ...target,
      baseSnapshot: {
        path: target.path,
        commit: loaded.change.baseCommit as string,
        content: baseSnapshot(root, loaded.change.baseCommit as string, target.path),
      },
    }));
    const reviewer = userInfo().username.trim();
    if (!reviewer) throw new Error("LOCAL_REVIEWER_UNAVAILABLE: The local operating-system account has no reviewer identity.");

    const archiveRequest: ArchivePlanRequest = {
      root,
      paths,
      acceptanceRecord: request.acceptanceRecord,
      acceptanceContext: {
        root,
        paths,
        trustedCheckDefinitions: CHECKS,
        gate: "acceptance",
        currentCommit: evaluatedRef,
        mode: "local",
        trust: "explicit-local-human",
        authorizedReviewers: new Set([reviewer]),
      },
      verificationReports: request.verificationReports as ArchivePlanRequest["verificationReports"],
      archiveDirectory: string(request.archiveDirectory, "archiveDirectory"),
      specTargets: targets,
    };
    const result = runArchive(archiveRequest, options.dryRun);
    return {
      ok: true,
      exitCode: 0,
      data: {
        state: result.state,
        message: result.message,
        changeId: result.plan.changeId,
        approvalDigest: result.plan.approvalDigest,
        evaluatedRef: result.plan.evaluatedRef,
        integrationFiles: result.plan.integrationFiles,
        appliedPaths: result.appliedPaths,
        plan: result.plan,
      },
      diagnostics: [],
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Archive planning failed.";
    const code = /^[A-Z][A-Z0-9_]+:/.exec(message)?.[0].slice(0, -1) ?? "ARCHIVE_FAILED";
    return {
      ok: false,
      exitCode: 1,
      data: { message },
      diagnostics: [{ code, severity: "error", message }],
    };
  }
}
