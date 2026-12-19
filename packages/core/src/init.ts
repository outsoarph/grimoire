import { closeSync, fsyncSync, linkSync, lstatSync, mkdirSync, openSync, readdirSync, rmdirSync, unlinkSync, writeFileSync, type Stats } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { createDefaultConfig, inspectConfig, type Diagnostic, type ProjectMode, validateConfigValue } from "./config.ts";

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

export interface InitResult {
  ok: boolean;
  exitCode: number;
  data: Record<string, unknown>;
  diagnostics: Diagnostic[];
}

function failure(code: string, message: string, path?: string, exitCode = 3): InitResult {
  return {
    ok: false,
    exitCode,
    data: { state: "blocked" },
    diagnostics: [{ code, severity: "error", message, ...(path ? { path } : {}) }],
  };
}

function isSafePartialScaffold(metadataPath: string): boolean {
  const allowed = new Set(["specs", "changes", "templates"]);
  for (const entry of readdirSync(metadataPath, { withFileTypes: true })) {
    if (!allowed.has(entry.name) || !entry.isDirectory() || entry.isSymbolicLink()) return false;
    if (readdirSync(join(metadataPath, entry.name)).length > 0) return false;
  }
  return true;
}

function cleanupInterruptedConfigWrites(metadataPath: string): void {
  for (const entry of readdirSync(metadataPath, { withFileTypes: true })) {
    if (/^\.config-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.tmp$/.test(entry.name) && entry.isFile()) {
      unlinkSync(join(metadataPath, entry.name));
    }
  }
}

export function initializeProject(root: string, mode: ProjectMode, dryRun: boolean): InitResult {
  const existing = inspectConfig(root);
  const metadataPath = join(root, ".grimoire");
  const configPath = join(metadataPath, "config.json");

  if (existing.status === "invalid") {
    return {
      ok: false,
      exitCode: existing.diagnostics.some(item => item.code === "CONFIG_SCHEMA_INVALID") ? 2 : 4,
      data: { state: "invalid" },
      diagnostics: existing.diagnostics,
    };
  }
  if (existing.status === "valid") {
    if (existing.config.mode !== mode) {
      return failure("INIT_MODE_CONFLICT", "The existing project mode differs; no files were changed.", ".grimoire/config.json", 3);
    }
    return {
      ok: true,
      exitCode: 0,
      data: { state: "already-initialized", root, mode, dryRun, createdPaths: [] },
      diagnostics: [],
    };
  }

  let metadata: Stats | undefined;
  try {
    metadata = statIfPresent(metadataPath);
  } catch {
    return failure("PROJECT_METADATA_UNREADABLE", "The .grimoire path cannot be inspected safely.", ".grimoire", 4);
  }
  if (metadata && (metadata.isSymbolicLink() || !metadata.isDirectory())) {
    return failure("PROJECT_METADATA_INVALID", ".grimoire must be a real directory, not a link or file.", ".grimoire", 2);
  }
  if (metadata) {
    try {
      cleanupInterruptedConfigWrites(metadataPath);
      if (!isSafePartialScaffold(metadataPath)) {
        return failure("INIT_CONFLICT", "The existing .grimoire directory contains user content; no files were changed.", ".grimoire", 3);
      }
    } catch {
      return failure("PROJECT_METADATA_UNREADABLE", "The .grimoire directory cannot be inspected safely.", ".grimoire", 4);
    }
  }

  let config: ReturnType<typeof createDefaultConfig>;
  try {
    config = createDefaultConfig(root, mode);
  } catch {
    return failure("INIT_TEMPLATE_INVALID", "The installed default config template is missing or invalid.", "templates/project/config.json", 2);
  }
  const templateDiagnostics = validateConfigValue(config).map(item => ({
    ...item,
    path: "templates/project/config.json",
  }));
  if (templateDiagnostics.length) {
    return {
      ok: false,
      exitCode: 2,
      data: { state: "blocked" },
      diagnostics: templateDiagnostics,
    };
  }

  const directories = [
    { absolute: metadataPath, relative: ".grimoire" },
    { absolute: join(metadataPath, "specs"), relative: ".grimoire/specs" },
    { absolute: join(metadataPath, "changes"), relative: ".grimoire/changes" },
  ];
  let createdPaths: string[];
  try {
    createdPaths = [
      ...directories.filter(item => !statIfPresent(item.absolute)).map(item => item.relative),
      ".grimoire/config.json",
    ];
  } catch {
    return failure("PROJECT_METADATA_UNREADABLE", "The .grimoire directory cannot be inspected safely.", ".grimoire", 4);
  }

  if (dryRun) {
    return {
      ok: true,
      exitCode: 0,
      data: { state: "planned", root, mode, dryRun: true, createdPaths },
      diagnostics: [],
    };
  }

  const createdDirectories: string[] = [];
  let configCreated = false;
  let temporaryPath: string | undefined;
  let descriptor: number | undefined;
  try {
    for (const item of directories) {
      if (!statIfPresent(item.absolute)) {
        mkdirSync(item.absolute, { mode: 0o755 });
        createdDirectories.push(item.absolute);
      }
    }

    temporaryPath = join(metadataPath, ".config-" + randomUUID() + ".tmp");
    descriptor = openSync(temporaryPath, "wx", 0o644);
    writeFileSync(descriptor, JSON.stringify(config, null, 2) + "\n", "utf8");
    fsyncSync(descriptor);
    closeSync(descriptor);
    descriptor = undefined;
    // A hard link publishes the fully written file atomically and fails if another init
    // created config.json concurrently; both paths are on the same filesystem.
    linkSync(temporaryPath, configPath);
    configCreated = true;
    unlinkSync(temporaryPath);
    temporaryPath = undefined;
  } catch {
    if (descriptor !== undefined) {
      try { closeSync(descriptor); } catch { /* best effort cleanup */ }
    }
    if (temporaryPath) {
      try { unlinkSync(temporaryPath); } catch { /* do not replace the original failure */ }
    }
    if (configCreated) {
      try { unlinkSync(configPath); } catch { /* do not replace the original failure */ }
    }
    for (const path of createdDirectories.reverse()) {
      try { rmdirSync(path); } catch { /* remove only directories that are still empty */ }
    }
    return failure("INIT_WRITE_FAILED", "The scaffold could not be written safely; existing content was preserved.", ".grimoire", 4);
  }

  return {
    ok: true,
    exitCode: 0,
    data: { state: "initialized", root, mode, dryRun: false, createdPaths },
    diagnostics: [],
  };
}
