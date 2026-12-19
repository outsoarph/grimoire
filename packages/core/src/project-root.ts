import { lstatSync, realpathSync, type Stats } from "node:fs";
import { dirname, join, resolve } from "node:path";

export class ProjectPathError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ProjectPathError";
    this.code = code;
  }
}

function missing(error: unknown): boolean {
  return typeof error === "object" && error !== null &&
    "code" in error && (error as { code?: string }).code === "ENOENT";
}

function statIfPresent(path: string): Stats | undefined {
  try {
    return lstatSync(path);
  } catch (error) {
    if (missing(error)) return undefined;
    throw error;
  }
}

function canonicalDirectory(candidate: string): string {
  const info = statIfPresent(candidate);
  if (!info) {
    throw new ProjectPathError("PROJECT_ROOT_INVALID", "The project root does not exist.");
  }
  if (info.isSymbolicLink()) {
    throw new ProjectPathError("PROJECT_ROOT_SYMLINK", "A project root cannot be a symbolic link.");
  }
  if (!info.isDirectory()) {
    throw new ProjectPathError("PROJECT_ROOT_INVALID", "The project root must be a directory.");
  }
  try {
    return realpathSync(candidate);
  } catch {
    throw new ProjectPathError("PROJECT_ROOT_INVALID", "The project root cannot be resolved safely.");
  }
}

export function resolveProjectRoot(repo?: string, cwd = process.cwd()): string {
  const start = canonicalDirectory(cwd);

  if (repo !== undefined) {
    if (!repo.trim() || repo.includes("\0")) {
      throw new ProjectPathError("PROJECT_ROOT_INVALID", "The --repo path must be a nonempty path without NUL characters.");
    }
    return canonicalDirectory(resolve(start, repo));
  }

  let current = start;
  while (true) {
    const metadata = statIfPresent(join(current, ".grimoire"));
    if (metadata) {
      if (metadata.isSymbolicLink()) {
        throw new ProjectPathError("PROJECT_METADATA_SYMLINK", "Refusing to follow a symbolic .grimoire path.");
      }
      if (!metadata.isDirectory()) {
        throw new ProjectPathError("PROJECT_METADATA_INVALID", ".grimoire exists but is not a directory.");
      }
      return current;
    }

    const git = statIfPresent(join(current, ".git"));
    if (git) {
      if (git.isSymbolicLink()) {
        throw new ProjectPathError("PROJECT_GIT_SYMLINK", "A symbolic .git path cannot identify a safe project root.");
      }
      return current;
    }

    const parent = dirname(current);
    if (parent === current) return start;
    current = parent;
  }
}

export function statProjectPath(path: string): Stats | undefined {
  return statIfPresent(path);
}
