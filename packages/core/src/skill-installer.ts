import { createHash, randomBytes } from "node:crypto";
import {
  linkSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
  type Stats,
} from "node:fs";
import { dirname, join, resolve, sep } from "node:path";

export interface SkillInstallDiagnostic {
  code: string;
  severity: "error" | "warning";
  message: string;
}

export interface SkillInstallResult {
  ok: boolean;
  exitCode: number;
  data: Record<string, unknown>;
  diagnostics: SkillInstallDiagnostic[];
}

export interface SkillInstallWritePort {
  atomicWrite(path: string, bytes: Buffer, exclusive: boolean): void;
}

interface SkillSource {
  name: string;
  bytes: Buffer;
  sha256: string;
}

interface ManifestSkill {
  name: string;
  sha256: string;
}

interface SkillManifest {
  schemaVersion: 1;
  managedBy: "grimoire";
  packageVersion: string;
  skills: ManifestSkill[];
}

interface PlannedWrite {
  path: string;
  bytes: Buffer;
  previous: Buffer | null;
  action: "install" | "upgrade" | "manifest";
}

class SkillInstallError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "SkillInstallError";
    this.code = code;
  }
}

const SKILL_NAME = /^grim-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const AGENT_FILE = /^agent0[1-5]\.toml$/;
const SHA256 = /^[a-f0-9]{64}$/;
const DEFAULT_TARGET = ".agents/skills";
const MANIFEST_FILE = ".grimoire-manifest.json";

function fail(code: string, message: string): never {
  throw new SkillInstallError(code, message);
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function safeRelativePath(value: string): string[] {
  if (!value.trim() || value.includes("\0")) {
    fail("SKILL_TARGET_INVALID", "The skill target must be a nonempty project-relative path.");
  }
  if (value.startsWith("/") || /^[a-zA-Z]:[\\/]/.test(value)) {
    fail("SKILL_TARGET_INVALID", "The skill target must stay inside the project root.");
  }
  const parts = value.split(/[\\/]/);
  if (parts.some(part => !part || part === "." || part === "..")) {
    fail("SKILL_TARGET_INVALID", "The skill target cannot contain empty, dot, or parent path segments.");
  }
  return parts;
}

function statIfPresent(path: string): Stats | undefined {
  try {
    return lstatSync(path);
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  }
}

function inspectDirectoryChain(root: string, relativeParts: string[]): string[] {
  const missing: string[] = [];
  let current = root;
  let missingSeen = false;
  for (const part of relativeParts) {
    current = join(current, part);
    const info = statIfPresent(current);
    if (!info) {
      missingSeen = true;
      missing.push(current);
      continue;
    }
    if (missingSeen) fail("SKILL_PATH_UNSAFE", "A skill destination parent exists beneath a missing directory.");
    if (info.isSymbolicLink()) fail("SKILL_PATH_UNSAFE", "Skill destination paths cannot contain symbolic links.");
    if (!info.isDirectory()) fail("SKILL_PATH_CONFLICT", "A skill destination parent is not a directory.");
  }
  return missing;
}

function readSources(sourceRoot: string, profiles: boolean): SkillSource[] {
  const rootInfo = statIfPresent(sourceRoot);
  if (!rootInfo || rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) {
    fail("SKILL_SOURCE_UNAVAILABLE", "The bundled Grimoire skill templates are unavailable.");
  }

  let names: string[];
  try {
    names = readdirSync(sourceRoot).filter(name => (profiles ? AGENT_FILE : SKILL_NAME).test(name)).sort();
  } catch {
    fail("SKILL_SOURCE_UNAVAILABLE", "The bundled Grimoire skill templates could not be read.");
  }
  if (profiles && names.length !== 5) {
    fail("SKILL_SOURCE_INVALID", "The package must contain all five bundled Codex profiles.");
  }
  if (names.length === 0) fail("SKILL_SOURCE_INVALID", "No grim-prefixed skill templates were found in the package.");

  return names.map(name => {
    const directory = join(sourceRoot, name);
    const directoryInfo = statIfPresent(directory);
    const sourcePath = profiles ? directory : join(directory, "SKILL.md");
    const sourceInfo = statIfPresent(sourcePath);
    if ((!profiles && (!directoryInfo || directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory())) ||
        !sourceInfo || sourceInfo.isSymbolicLink() || !sourceInfo.isFile()) {
      fail("SKILL_SOURCE_INVALID", profiles ? "A bundled profile must be a regular TOML file." : "A bundled skill must be a real directory containing a regular SKILL.md file.");
    }
    const bytes = readFileSync(sourcePath);
    return { name, bytes, sha256: sha256(bytes) };
  });
}

function parseManifest(bytes: Buffer, profiles: boolean): SkillManifest {
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString("utf8"));
  } catch {
    fail("SKILL_MANIFEST_INVALID", "The existing skill manifest is not valid JSON; no files were changed.");
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    fail("SKILL_MANIFEST_INVALID", "The existing skill manifest has an unsupported structure; no files were changed.");
  }
  const raw = value as Record<string, unknown>;
  if (raw.schemaVersion !== 1 || raw.managedBy !== "grimoire" || typeof raw.packageVersion !== "string" ||
      !Array.isArray(raw.skills)) {
    fail("SKILL_MANIFEST_INVALID", "The existing skill manifest is not a supported Grimoire manifest; no files were changed.");
  }
  const seen = new Set<string>();
  const skills = raw.skills.map(item => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      fail("SKILL_MANIFEST_INVALID", "The existing skill manifest contains an invalid skill record; no files were changed.");
    }
    const record = item as Record<string, unknown>;
    if (typeof record.name !== "string" || !(profiles ? AGENT_FILE : SKILL_NAME).test(record.name) || typeof record.sha256 !== "string" ||
        !SHA256.test(record.sha256) || seen.has(record.name)) {
      fail("SKILL_MANIFEST_INVALID", "The existing skill manifest contains a duplicate or invalid skill record; no files were changed.");
    }
    seen.add(record.name);
    return { name: record.name, sha256: record.sha256 };
  });
  return {
    schemaVersion: 1,
    managedBy: "grimoire",
    packageVersion: raw.packageVersion,
    skills,
  };
}

function atomicWrite(path: string, bytes: Buffer, exclusive: boolean): void {
  const temporary = join(dirname(path), ".grim-tmp-" + randomBytes(8).toString("hex"));
  try {
    writeFileSync(temporary, bytes, { flag: "wx", mode: 0o644 });
    if (exclusive) {
      linkSync(temporary, path);
      unlinkSync(temporary);
    } else {
      renameSync(temporary, path);
    }
  } finally {
    try { unlinkSync(temporary); } catch { /* temporary path is already gone */ }
  }
}

const FILE_WRITE_PORT: SkillInstallWritePort = { atomicWrite };

function rollback(applied: PlannedWrite[], createdDirectories: string[]): void {
  for (const item of [...applied].reverse()) {
    try {
      if (item.previous === null) unlinkSync(item.path);
      else atomicWrite(item.path, item.previous, false);
    } catch { /* Preserve the original write error; the receipt remains blocked. */ }
  }
  for (const directory of [...createdDirectories].reverse()) {
    try { rmdirSync(directory); } catch { /* Remove only empty directories created by this operation. */ }
  }
}

function resultFailure(error: unknown): SkillInstallResult {
  const item = error instanceof SkillInstallError
    ? { code: error.code, severity: "error" as const, message: error.message }
    : { code: "SKILL_INSTALL_FAILED", severity: "error" as const, message: "Skill installation failed safely; inspect the destination and retry." };
  return { ok: false, exitCode: item.code === "SKILL_INSTALL_FAILED" ? 4 : 3, data: { state: "blocked" }, diagnostics: [item] };
}

export function installSkills(
  projectRoot: string,
  sourceRoot: string,
  packageVersion: string,
  target = DEFAULT_TARGET,
  dryRun = false,
  writePort: SkillInstallWritePort = FILE_WRITE_PORT,
  profiles = false,
): SkillInstallResult {
  try {
    if (!packageVersion.trim()) fail("SKILL_SOURCE_INVALID", "The Grimoire package version is unavailable.");
    const rootInfo = statIfPresent(projectRoot);
    if (!rootInfo || rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) {
      fail("SKILL_PATH_UNSAFE", "The project root is unavailable or cannot be inspected safely.");
    }

    const targetParts = safeRelativePath(target);
    const targetPath = resolve(projectRoot, ...targetParts);
    const relative = targetPath.slice(resolve(projectRoot).length);
    if (relative && !relative.startsWith(sep)) fail("SKILL_TARGET_INVALID", "The skill target must stay inside the project root.");
    const sourceSkills = readSources(sourceRoot, profiles);
    const manifestPath = join(targetPath, MANIFEST_FILE);
    const targetMissing = inspectDirectoryChain(projectRoot, targetParts);
    const oldManifestInfo = statIfPresent(manifestPath);
    if (oldManifestInfo?.isSymbolicLink() || (oldManifestInfo && !oldManifestInfo.isFile())) {
      fail("SKILL_MANIFEST_CONFLICT", "The skill manifest path is not a regular file; no files were changed.");
    }

    let oldManifest: SkillManifest | undefined;
    if (oldManifestInfo) oldManifest = parseManifest(readFileSync(manifestPath), profiles);
    const owned = new Map((oldManifest?.skills ?? []).map(item => [item.name, item.sha256]));
    const planned: PlannedWrite[] = [];
    const actions: Array<{ name: string; action: string; path: string }> = [];
    const nextSkills = new Map<string, string>();

    for (const source of sourceSkills) {
      const destination = profiles ? join(targetPath, source.name) : join(targetPath, source.name, "SKILL.md");
      const skillDirectory = join(targetPath, source.name);
      const directoryInfo = profiles ? undefined : statIfPresent(skillDirectory);
      if (directoryInfo && (directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory())) {
        fail("SKILL_COLLISION", "A non-owned path blocks installation of " + source.name + "; no files were changed.");
      }
      const fileInfo = statIfPresent(destination);
      if (fileInfo && (fileInfo.isSymbolicLink() || !fileInfo.isFile())) {
        fail("SKILL_COLLISION", "A non-owned file blocks installation of " + source.name + "; no files were changed.");
      }
      const previous = fileInfo ? readFileSync(destination) : null;
      const priorHash = owned.get(source.name);
      if (directoryInfo && priorHash === undefined) {
        fail("SKILL_COLLISION", "A skill directory named " + source.name + " already exists and is not owned by Grimoire; no files were changed.");
      }
      if (previous && priorHash === undefined) {
        fail("SKILL_COLLISION", "A skill named " + source.name + " already exists and is not owned by Grimoire; no files were changed.");
      }
      if (previous && priorHash !== undefined && sha256(previous) !== priorHash) {
        fail("SKILL_LOCAL_EDIT", "The installed " + source.name + " skill has local edits; no files were changed.");
      }

      nextSkills.set(source.name, source.sha256);
      if (!previous || sha256(previous) !== source.sha256) {
        const action = previous ? "upgrade" : "install";
        planned.push({ path: destination, bytes: source.bytes, previous, action });
        actions.push({ name: source.name, action, path: destination.slice(projectRoot.length + 1) });
      } else {
        actions.push({ name: source.name, action: "unchanged", path: destination.slice(projectRoot.length + 1) });
      }
    }

    // Retain ownership records for templates removed from a future Grimoire version;
    // this installer never deletes consumer files.
    for (const item of oldManifest?.skills ?? []) {
      if (!nextSkills.has(item.name)) nextSkills.set(item.name, item.sha256);
    }
    const manifest: SkillManifest = {
      schemaVersion: 1,
      managedBy: "grimoire",
      packageVersion,
      skills: [...nextSkills].sort(([left], [right]) => left.localeCompare(right)).map(([name, hash]) => ({ name, sha256: hash })),
    };
    const manifestBytes = Buffer.from(JSON.stringify(manifest, null, 2) + "\n", "utf8");
    const previousManifest = oldManifestInfo ? readFileSync(manifestPath) : null;
    if (!previousManifest || !previousManifest.equals(manifestBytes)) {
      planned.push({ path: manifestPath, bytes: manifestBytes, previous: previousManifest, action: "manifest" });
      actions.push({ name: MANIFEST_FILE, action: previousManifest ? "update" : "create", path: manifestPath.slice(projectRoot.length + 1) });
    }

    const plannedDirectories = targetMissing;
    if (dryRun) {
      return {
        ok: true,
        exitCode: 0,
        data: {
          state: "planned",
          dryRun: true,
          root: projectRoot,
          target: targetPath,
          actions,
          directories: plannedDirectories.map(path => path.slice(projectRoot.length + 1)),
          manifest: manifestPath.slice(projectRoot.length + 1),
        },
        diagnostics: [],
      };
    }

    const createdDirectories: string[] = [];
    const applied: PlannedWrite[] = [];
    try {
      for (const directory of [...plannedDirectories, ...(profiles ? [] : sourceSkills.map(skill => join(targetPath, skill.name)))]) {
        if (!statIfPresent(directory)) {
          mkdirSync(directory, { mode: 0o755 });
          createdDirectories.push(directory);
        }
      }
      for (const item of planned) {
        const current = statIfPresent(item.path);
        if (item.previous === null && current) fail("SKILL_COLLISION", "A destination appeared during installation; no files were overwritten.");
        if (item.previous !== null && (!current || current.isSymbolicLink() || !current.isFile() || !readFileSync(item.path).equals(item.previous))) {
          fail("SKILL_LOCAL_EDIT", "A managed destination changed during installation; no files were overwritten.");
        }
        writePort.atomicWrite(item.path, item.bytes, item.previous === null);
        applied.push(item);
      }
    } catch (error) {
      rollback(applied, createdDirectories);
      throw error;
    }

    return {
      ok: true,
      exitCode: 0,
      data: {
        state: planned.length ? "installed" : "already-installed",
        dryRun: false,
        root: projectRoot,
        target: targetPath,
        actions,
        manifest: manifestPath.slice(projectRoot.length + 1),
      },
      diagnostics: [],
    };
  } catch (error) {
    return resultFailure(error);
  }
}

export function installAgents(
  projectRoot: string,
  sourceRoot: string,
  packageVersion: string,
  target = ".codex/agents",
  dryRun = false,
): SkillInstallResult {
  const result = installSkills(projectRoot, sourceRoot, packageVersion, target, dryRun, FILE_WRITE_PORT, true);
  return {
    ...result,
    diagnostics: result.diagnostics.map(item => ({
      ...item,
      code: item.code.replace(/^SKILL_/, "AGENT_"),
      message: item.message.replaceAll("SKILL.md", "TOML").replace(/skills?/gi, word =>
        word === "Skill" ? "Profile" : word.endsWith("s") ? "profiles" : "profile"),
    })),
  };
}
