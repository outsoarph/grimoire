import { spawnSync } from "node:child_process";
import {
  applyArchivePlan,
  archiveTransactionRootHandle,
  archiveSpecPathForCapability,
  planArchive,
  withArchiveTransaction,
  type ArchivePlan,
  type ArchivePlanRequest,
  type ArchiveTransactionContext,
} from "../../core/src/archive.ts";
import { loadChange } from "../../core/src/artifacts.ts";
import type { SecureProjectRoot } from "../../core/src/secure-fs.ts";

const FULL_SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;

export class ArchiveRunnerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ArchiveRunnerError";
  }
}

export type ArchiveRunnerResult = Readonly<{
  state: "planned" | "applied";
  plan: ArchivePlan;
  appliedPaths: readonly string[];
  message: string;
}>;

function git(root: string, args: readonly string[], transaction?: ArchiveTransactionContext): ReturnType<typeof spawnSync> {
  if (transaction) archiveTransactionRootHandle(root, transaction);
  const result = spawnSync("git", ["-C", root, ...args], {
    cwd: root,
    encoding: "utf8",
    timeout: 10_000,
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
    shell: false,
  });
  if (transaction) archiveTransactionRootHandle(root, transaction);
  return result;
}

function validateCurrentState(request: ArchivePlanRequest, transaction?: ArchiveTransactionContext): string {
  const stableRoot: SecureProjectRoot | undefined = transaction
    ? archiveTransactionRootHandle(request.root, transaction)
    : undefined;
  const head = git(request.root, ["rev-parse", "--verify", "HEAD"], transaction);
  if (head.error || head.status !== 0) throw new ArchiveRunnerError("GIT_STATE_UNAVAILABLE: Git could not read the evaluated repository state.");
  const currentCommit = head.stdout.trim();
  if (!FULL_SHA.test(currentCommit) || currentCommit !== request.acceptanceContext.currentCommit) {
    throw new ArchiveRunnerError("ARCHIVE_REF_STALE: The current Git ref differs from the accepted evaluated ref.");
  }
  const worktree = git(request.root, ["status", "--porcelain", "--untracked-files=all"], transaction);
  if (worktree.error || worktree.status !== 0) throw new ArchiveRunnerError("GIT_STATE_UNAVAILABLE: Git could not inspect worktree state.");
  const changes = worktree.stdout.split(/\r?\n/).filter(Boolean)
    .filter(line => !(line.startsWith("?? ") && line.slice(3) === ".grimoire/.grim-archive-lock"));
  if (changes.length > 0) throw new ArchiveRunnerError("ARCHIVE_WORKTREE_DIRTY: Archive planning requires the evaluated worktree to be clean.");

  const loaded = loadChange(request.root, request.paths, stableRoot);
  const baseCommit = loaded.change.baseCommit;
  if (typeof baseCommit !== "string" || !FULL_SHA.test(baseCommit)) {
    throw new ArchiveRunnerError("ARCHIVE_BASE_INVALID: The approved change has no valid base commit.");
  }
  const ancestry = git(request.root, ["merge-base", "--is-ancestor", baseCommit, currentCommit], transaction);
  if (ancestry.error || ancestry.status !== 0) {
    throw new ArchiveRunnerError("ARCHIVE_BASE_STALE: The approved base is not an ancestor of the evaluated ref.");
  }

  for (const target of request.specTargets) {
    const snapshot = target.baseSnapshot;
    const path = archiveSpecPathForCapability(target.capability);
    if (snapshot.commit !== baseCommit) {
      throw new ArchiveRunnerError("ARCHIVE_BASE_INVALID: Capability baseline snapshot does not match the approved base.");
    }
    const show = git(request.root, ["show", `${baseCommit}:${path}`], transaction);
    if (snapshot.content === null) {
      if (!show.error && show.status === 0) throw new ArchiveRunnerError("ARCHIVE_BASE_INVALID: An allegedly absent baseline exists in Git.");
      if (show.error || show.status !== 0) {
        const treePath = git(request.root, ["ls-tree", "-z", "--full-tree", baseCommit, "--", path], transaction);
        if (treePath.error || treePath.status !== 0 || treePath.stdout.length !== 0) {
          throw new ArchiveRunnerError("GIT_STATE_UNAVAILABLE: Git could not confirm that the approved base path is absent.");
        }
      }
    } else if (show.error || show.status !== 0 || show.stdout !== snapshot.content) {
      throw new ArchiveRunnerError("ARCHIVE_BASE_INVALID: Capability snapshot does not match the approved Git base.");
    }
  }
  return currentCommit;
}

/** Validate Git's exact evaluated state before preparing or applying the final integration plan. */
export function runArchive(request: ArchivePlanRequest, dryRun = true): ArchiveRunnerResult {
  if (dryRun) {
    validateCurrentState(request);
    const plan = planArchive(request);
    return { state: "planned", plan, appliedPaths: [], message: "Archive plan validated; no files were written." };
  }
  return withArchiveTransaction(request.root, transaction => {
    validateCurrentState(request, transaction);
    const plan = planArchive(request, transaction);
    validateCurrentState(request, transaction);
    const applied = applyArchivePlan(request, plan, transaction);
    return { state: "applied", plan, appliedPaths: applied.applied, message: "Archive plan applied to the current worktree." };
  });
}
