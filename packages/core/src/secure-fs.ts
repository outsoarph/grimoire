import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmdirSync,
} from "node:fs";
import { resolve } from "node:path";

export class SecurePathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SecurePathError";
  }
}

export interface SecureFileSnapshot {
  content: Buffer;
  mode: number;
}

export interface SecureProjectRoot {
  readonly path: string;
  readonly directoryFd: number;
  readonly device: bigint;
  readonly inode: bigint;
  close(): void;
}

export interface CreatedSecureDirectory {
  parentFd: number;
  name: string;
  path: string;
}

export interface SecureParentHandle {
  directoryFd: number;
  leaf: string;
  leafPath: string;
  close(): void;
}

function errno(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

function descriptorPath(fd: number): string {
  if (process.platform === "win32") throw new SecurePathError("Descriptor-relative file access is unavailable on this platform.");
  return (process.platform === "linux" ? "/proc/self/fd/" : "/dev/fd/") + fd;
}

export function secureDescriptorChildPath(parentFd: number, name: string): string {
  if (name.length === 0 || name.includes("/") || name.includes("\\") || name === "." || name === ".." || name.includes("\0")) {
    throw new SecurePathError("Descriptor-relative child name is invalid.");
  }
  return descriptorPath(parentFd) + "/" + name;
}

function validatePath(path: string): string[] {
  if (typeof path !== "string" || path.length === 0 || path.includes("\\") || path.includes("\0") || path.startsWith("/") || /^[A-Za-z]:/.test(path)) {
    throw new SecurePathError("Path must be a repository-relative POSIX path.");
  }
  const segments = path.split("/");
  if (segments.some(segment => segment.length === 0 || segment === "." || segment === "..")) {
    throw new SecurePathError("Path contains an unsafe segment.");
  }
  return segments;
}

/** Hold one verified project-root descriptor across a multi-file operation. */
export function openSecureProjectRoot(root: string): SecureProjectRoot {
  const project = resolve(root);
  let directoryFd: number | undefined;
  try {
    const rootInfo = lstatSync(project, { bigint: true });
    if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) throw new SecurePathError("Project root must be a real directory.");
    directoryFd = openSync(project, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
    const openedRoot = fstatSync(directoryFd, { bigint: true });
    if (!openedRoot.isDirectory() || openedRoot.dev !== rootInfo.dev || openedRoot.ino !== rootInfo.ino) {
      throw new SecurePathError("Project root changed while it was opened.");
    }
    let closed = false;
    return Object.freeze({
      path: project,
      directoryFd,
      device: openedRoot.dev,
      inode: openedRoot.ino,
      close() {
        if (closed) return;
        closed = true;
        closeSync(directoryFd!);
      },
    });
  } catch (error) {
    if (directoryFd !== undefined) {
      try { closeSync(directoryFd); } catch { /* descriptor may already be closed */ }
    }
    if (error instanceof SecurePathError) throw error;
    throw new SecurePathError("Unable to hold a stable project root.");
  }
}

export function secureProjectRootMatches(root: string, expected: SecureProjectRoot): boolean {
  try {
    if (resolve(root) !== expected.path) return false;
    const current = lstatSync(expected.path, { bigint: true });
    const held = fstatSync(expected.directoryFd, { bigint: true });
    return !current.isSymbolicLink() && current.isDirectory() && held.isDirectory() &&
      current.dev === expected.device && current.ino === expected.inode &&
      held.dev === expected.device && held.ino === expected.inode;
  } catch {
    return false;
  }
}

/** Open every parent component relative to an already-open directory descriptor. */
export function openSecureParent(
  root: string,
  path: string,
  createDirectories = false,
  onDirectoryCreated?: (directory: CreatedSecureDirectory) => void,
  expectedRoot?: SecureProjectRoot,
): SecureParentHandle | null {
  const segments = validatePath(path);
  const project = resolve(root);
  if (expectedRoot && project !== expectedRoot.path) throw new SecurePathError("Project root does not match the held transaction root.");
  const descriptors: number[] = [];
  const created: CreatedSecureDirectory[] = [];
  try {
    const rootInfo = lstatSync(project, { bigint: true });
    if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) throw new SecurePathError("Project root must be a real directory.");
    const rootFd = openSync(project, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
    descriptors.push(rootFd);
    const openedRoot = fstatSync(rootFd, { bigint: true });
    if (!openedRoot.isDirectory() || openedRoot.dev !== rootInfo.dev || openedRoot.ino !== rootInfo.ino) {
      throw new SecurePathError("Project root changed while it was opened.");
    }
    if (expectedRoot) {
      const heldRoot = fstatSync(expectedRoot.directoryFd, { bigint: true });
      if (!heldRoot.isDirectory() || heldRoot.dev !== expectedRoot.device || heldRoot.ino !== expectedRoot.inode ||
          openedRoot.dev !== expectedRoot.device || openedRoot.ino !== expectedRoot.inode) {
        throw new SecurePathError("Project root changed during the transaction.");
      }
    }

    let parentFd = rootFd;
    const parents = segments.slice(0, -1);
    for (let index = 0; index < parents.length; index += 1) {
      const name = parents[index];
      const childPath = descriptorPath(parentFd) + "/" + name;
      let childFd: number;
      try {
        childFd = openSync(childPath, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
      } catch (error) {
        if (errno(error, "ENOENT") && createDirectories) {
          try {
            mkdirSync(childPath, 0o755);
            const directory = { parentFd, name, path: [...parents.slice(0, index + 1)].join("/") };
            created.push(directory);
            onDirectoryCreated?.(directory);
          } catch (mkdirError) {
            if (!errno(mkdirError, "EEXIST")) throw mkdirError;
          }
          childFd = openSync(childPath, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
        } else if (errno(error, "ENOENT")) {
          for (const fd of descriptors.reverse()) closeSync(fd);
          return null;
        } else {
          throw error;
        }
      }
      descriptors.push(childFd);
      const info = fstatSync(childFd, { bigint: true });
      if (!info.isDirectory()) throw new SecurePathError("Path parent is not a directory.");
      parentFd = childFd;
    }

    const leafPath = descriptorPath(parentFd) + "/" + segments[segments.length - 1];
    let closed = false;
    return {
      directoryFd: parentFd,
      leaf: segments[segments.length - 1],
      leafPath,
      close() {
        if (closed) return;
        closed = true;
        for (const fd of descriptors.reverse()) closeSync(fd);
      },
    };
  } catch (error) {
    for (const directory of [...created].reverse()) {
      try { rmdirSync(secureDescriptorChildPath(directory.parentFd, directory.name)); } catch { /* only empty directories can be removed */ }
    }
    for (const fd of descriptors.reverse()) {
      try { closeSync(fd); } catch { /* descriptor may already be closed */ }
    }
    if (error instanceof SecurePathError) throw error;
    if (errno(error, "ENOENT") && !createDirectories) return null;
    throw new SecurePathError("Unable to open a stable project path.");
  }
}

export function readSecureProjectFile(root: string, path: string, optional = false, expectedRoot?: SecureProjectRoot): SecureFileSnapshot | null {
  const parent = openSecureParent(root, path, false, undefined, expectedRoot);
  if (!parent) {
    if (optional) return null;
    throw new SecurePathError("Required project file is missing: " + path);
  }
  let fd: number | undefined;
  try {
    try {
      fd = openSync(parent.leafPath, constants.O_RDONLY | constants.O_NOFOLLOW);
    } catch (error) {
      if (errno(error, "ENOENT") && optional) return null;
      if (errno(error, "ELOOP")) throw new SecurePathError("Project path contains a symbolic link: " + path);
      throw error;
    }
    const before = fstatSync(fd, { bigint: true });
    if (!before.isFile()) throw new SecurePathError("Project path is not a regular file: " + path);
    const content = readFileSync(fd);
    const after = fstatSync(fd, { bigint: true });
    if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size ||
        before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs) {
      throw new SecurePathError("Project file changed while it was read: " + path);
    }
    return { content, mode: Number(before.mode & 0o777n) };
  } catch (error) {
    if (error instanceof SecurePathError) throw error;
    throw new SecurePathError("Unable to read stable project file: " + path);
  } finally {
    if (fd !== undefined) closeSync(fd);
    parent.close();
  }
}

export function secureParentMatches(root: string, path: string, directoryFd: number, expectedRoot?: SecureProjectRoot): boolean {
  const current = openSecureParent(root, path, false, undefined, expectedRoot);
  if (!current) return false;
  try {
    const expectedInfo = fstatSync(directoryFd, { bigint: true });
    const currentInfo = fstatSync(current.directoryFd, { bigint: true });
    return expectedInfo.dev === currentInfo.dev && expectedInfo.ino === currentInfo.ino;
  } finally {
    current.close();
  }
}
