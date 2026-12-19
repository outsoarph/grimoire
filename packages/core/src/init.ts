import { closeSync, fsyncSync, linkSync, lstatSync, mkdirSync, openSync, readdirSync, rmdirSync, unlinkSync, writeFileSync, type Stats } from "node:fs";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { configInspectionExitCode, createDefaultConfig, inspectConfig, type Diagnostic, type ProjectMode, validateConfigValue } from "./config.ts";
import { inspectLabelCatalog, loadDefaultLabelCatalog, type LabelCatalog } from "./labels.ts";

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

function writeNewFileAtomically(path: string, content: string): void {
  const directory = dirname(path);
  let temporaryPath: string | undefined;
  let descriptor: number | undefined;
  let targetCreated = false;
  try {
    temporaryPath = join(directory, "." + randomUUID() + ".tmp");
    descriptor = openSync(temporaryPath, "wx", 0o644);
    writeFileSync(descriptor, content, "utf8");
    fsyncSync(descriptor);
    closeSync(descriptor);
    descriptor = undefined;
    linkSync(temporaryPath, path);
    targetCreated = true;
    unlinkSync(temporaryPath);
    temporaryPath = undefined;
  } catch (error) {
    if (descriptor !== undefined) {
      try { closeSync(descriptor); } catch { /* best effort cleanup */ }
    }
    if (temporaryPath) {
      try { unlinkSync(temporaryPath); } catch { /* preserve the original failure */ }
    }
    if (targetCreated) {
      try { unlinkSync(path); } catch { /* preserve the original failure */ }
    }
    throw error;
  }
}

export function initializeProject(root: string, mode: ProjectMode, dryRun: boolean): InitResult {
  const existing = inspectConfig(root);
  const metadataPath = join(root, ".grimoire");
  const configPath = join(metadataPath, "config.json");
  const githubPath = join(root, ".github");
  const labelCatalogPath = join(githubPath, "labels.json");

  if (existing.status === "invalid") {
    return {
      ok: false,
      exitCode: configInspectionExitCode(existing.diagnostics),
      data: { state: "invalid" },
      diagnostics: existing.diagnostics,
    };
  }
  const configMissing = existing.status === "missing";
  if (existing.status === "valid") {
    if (existing.config.mode !== mode) {
      return failure("INIT_MODE_CONFLICT", "The existing project mode differs; no files were changed.", ".grimoire/config.json", 3);
    }
  }

  if (configMissing) {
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
        if (!isSafePartialScaffold(metadataPath)) {
          return failure("INIT_CONFLICT", "The existing .grimoire directory contains user content or an incomplete staging file; no files were changed.", ".grimoire", 3);
        }
      } catch {
        return failure("PROJECT_METADATA_UNREADABLE", "The .grimoire directory cannot be inspected safely.", ".grimoire", 4);
      }
    }
  }

  const labelInspection = inspectLabelCatalog(root);
  if (labelInspection.status === "invalid") {
    return {
      ok: false,
      exitCode: labelInspection.exitCode,
      data: { state: "invalid" },
      diagnostics: labelInspection.diagnostics,
    };
  }
  let labelCatalog: LabelCatalog;
  if (labelInspection.status === "valid") {
    labelCatalog = labelInspection.catalog;
  } else {
    const template = loadDefaultLabelCatalog();
    if (template.status === "invalid") {
      return {
        ok: false,
        exitCode: template.exitCode,
        data: { state: "blocked" },
        diagnostics: template.diagnostics,
      };
    }
    labelCatalog = template.catalog;
  }

  let config: ReturnType<typeof createDefaultConfig>;
  if (configMissing) {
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
  } else {
    config = existing.config;
  }

  const directories: Array<{ absolute: string; relative: string }> = [];
  if (configMissing) {
    directories.push(
      { absolute: metadataPath, relative: ".grimoire" },
      { absolute: join(metadataPath, "specs"), relative: ".grimoire/specs" },
      { absolute: join(metadataPath, "changes"), relative: ".grimoire/changes" },
    );
  }
  if (labelInspection.status === "missing") {
    directories.push({ absolute: githubPath, relative: ".github" });
  }
  let createdPaths: string[];
  try {
    createdPaths = [
      ...directories.filter(item => !statIfPresent(item.absolute)).map(item => item.relative),
      ...(configMissing ? [".grimoire/config.json"] : []),
      ...(labelInspection.status === "missing" ? [".github/labels.json"] : []),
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
  const createdFiles: string[] = [];
  try {
    for (const item of directories) {
      if (!statIfPresent(item.absolute)) {
        mkdirSync(item.absolute, { mode: 0o755 });
        createdDirectories.push(item.absolute);
      }
    }

    if (configMissing) {
      writeNewFileAtomically(configPath, JSON.stringify(config, null, 2) + "\n");
      createdFiles.push(configPath);
    }
    if (labelInspection.status === "missing") {
      writeNewFileAtomically(labelCatalogPath, JSON.stringify(labelCatalog, null, 2) + "\n");
      createdFiles.push(labelCatalogPath);
    }
  } catch {
    for (const path of createdFiles.reverse()) {
      try { unlinkSync(path); } catch { /* preserve the original failure */ }
    }
    for (const path of createdDirectories.reverse()) {
      try { rmdirSync(path); } catch { /* remove only directories that are still empty */ }
    }
    return failure("INIT_WRITE_FAILED", "The scaffold could not be written safely; existing content was preserved.", ".grimoire", 4);
  }

  return {
    ok: true,
    exitCode: 0,
    data: { state: createdPaths.length > 0 ? "initialized" : "already-initialized", root, mode, dryRun: false, createdPaths },
    diagnostics: [],
  };
}
