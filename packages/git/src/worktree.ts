import { spawnSync } from "node:child_process";
import { lstatSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

export class WorktreeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WorktreeError";
  }
}

export interface LocalWorktree {
  path: string;
  baseCommit: string;
  sourceHeadBefore: string;
}

const FULL_SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const RUN_ID = /^run-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_GIT_TIMEOUT_MS = 15_000;
const MAX_TIMER_MS = 2_147_483_647;
const CLEANUP_TIMEOUT_MS = 5_000;

function git(repositoryRoot: string, args: readonly string[], deadlineMs: number): string {
  const remainingMs = deadlineMs - Date.now();
  if (remainingMs <= 0) throw new WorktreeError("The mission time budget expired during worktree setup.");
  const result = spawnSync("git", ["-C", repositoryRoot, ...args], {
    encoding: "utf8",
    shell: false,
    timeout: Math.min(MAX_GIT_TIMEOUT_MS, Math.max(1, Math.ceil(remainingMs))),
    killSignal: "SIGKILL",
    windowsHide: true,
  });
  if (result.error || result.status !== 0) {
    throw new WorktreeError("A bounded local Git worktree operation failed.");
  }
  if (Date.now() >= deadlineMs) throw new WorktreeError("The mission time budget expired during worktree setup.");
  return result.stdout;
}

function isWithin(parent: string, child: string): boolean {
  const path = relative(parent, child);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path));
}

function exists(path: string): boolean {
  try {
    lstatSync(path);
    return true;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") return false;
    throw new WorktreeError("The requested worktree path cannot be inspected safely.");
  }
}

/** Add a detached worktree outside the source checkout at the exact approved base. */
export function createLocalWorktree(
  repositoryRoot: string,
  worktreeRoot: string,
  runId: string,
  baseCommit: string,
  timeoutMs = MAX_GIT_TIMEOUT_MS,
): LocalWorktree {
  if (!RUN_ID.test(runId)) throw new WorktreeError("The worktree run ID is invalid.");
  if (!FULL_SHA.test(baseCommit)) throw new WorktreeError("The approved base must be a full commit SHA.");
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > MAX_TIMER_MS) {
    throw new WorktreeError("The worktree setup requires a positive bounded time budget.");
  }
  const deadlineMs = Date.now() + timeoutMs;

  let repository: string;
  let parent: string;
  try {
    repository = realpathSync(repositoryRoot);
    parent = realpathSync(worktreeRoot);
    if (!lstatSync(worktreeRoot).isDirectory() || lstatSync(worktreeRoot).isSymbolicLink()) {
      throw new WorktreeError("The worktree root must be a real directory.");
    }
  } catch (error) {
    if (error instanceof WorktreeError) throw error;
    throw new WorktreeError("The repository or worktree root is unavailable.");
  }

  const gitRoot = git(repository, ["rev-parse", "--show-toplevel"], deadlineMs).replace(/\r?\n$/, "");
  let canonicalGitRoot: string;
  try {
    canonicalGitRoot = realpathSync(gitRoot);
  } catch {
    throw new WorktreeError("The repository root could not be verified.");
  }
  if (canonicalGitRoot !== repository) throw new WorktreeError("The selected directory is not the repository root.");
  if (isWithin(repository, parent)) throw new WorktreeError("Worktrees must be stored outside the source checkout.");

  const destination = join(parent, runId);
  if (exists(destination)) throw new WorktreeError("A worktree already exists for this run ID.");

  try {
    git(repository, ["cat-file", "-e", baseCommit + "^{commit}"], deadlineMs);
  } catch {
    throw new WorktreeError("The approved base commit is not present in the local repository.");
  }
  const sourceHeadBefore = git(repository, ["rev-parse", "HEAD"], deadlineMs).trim();
  if (!FULL_SHA.test(sourceHeadBefore)) throw new WorktreeError("The source checkout has an invalid HEAD.");

  git(repository, ["worktree", "add", "--detach", destination, baseCommit], deadlineMs);
  try {
    const worktreeHead = git(destination, ["rev-parse", "HEAD"], deadlineMs).trim();
    const sourceHeadAfter = git(repository, ["rev-parse", "HEAD"], deadlineMs).trim();
    if (worktreeHead !== baseCommit || sourceHeadAfter !== sourceHeadBefore) {
      throw new WorktreeError("Worktree creation changed the source checkout or missed the approved base.");
    }
    return { path: resolve(destination), baseCommit, sourceHeadBefore };
  } catch (error) {
    try {
      git(repository, ["worktree", "remove", "--force", destination], Date.now() + CLEANUP_TIMEOUT_MS);
    } catch {
      throw new WorktreeError("Worktree verification failed and cleanup could not be completed.");
    }
    if (error instanceof WorktreeError) throw error;
    throw new WorktreeError("The created worktree could not be verified.");
  }
}

/** Read tracked and untracked worktree changes relative to the approved base. */
export function listWorktreeChangedPaths(worktreePath: string, baseCommit: string, timeoutMs = MAX_GIT_TIMEOUT_MS): string[] {
  if (!FULL_SHA.test(baseCommit)) throw new WorktreeError("The approved base must be a full commit SHA.");
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > MAX_TIMER_MS) {
    throw new WorktreeError("Diff inspection requires a positive bounded time budget.");
  }
  const deadlineMs = Date.now() + timeoutMs;
  const tracked = git(worktreePath, ["diff", "--name-only", "--no-renames", "-z", baseCommit, "--"], deadlineMs);
  const untracked = git(worktreePath, ["ls-files", "--others", "-z"], deadlineMs);
  return [...new Set([tracked, untracked].flatMap(output => output.split("\0")).filter(Boolean))].sort();
}
