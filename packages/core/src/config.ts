import { lstatSync, readFileSync, type Stats } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SchemaDefinitionError, validateAgainstSchema } from "./schema.ts";

export type ProjectMode = "greenfield" | "brownfield";
export interface ProjectConfig {
  schemaVersion: number;
  projectSlug: string;
  mode: ProjectMode;
  runtime: string;
  workProvider: string;
  policyPreset: string;
  checks: Array<{
    id: string;
    argv: string[];
    required: boolean;
    timeoutSeconds: number;
  }>;
}
export interface Diagnostic {
  code: string;
  severity: "error" | "warning" | "info";
  message: string;
  path?: string;
}
export type ConfigInspection =
  | { status: "missing" }
  | { status: "valid"; config: ProjectConfig }
  | { status: "invalid"; diagnostics: Diagnostic[] };

export function configInspectionExitCode(diagnostics: Diagnostic[]): 2 | 4 {
  const unavailableCodes = new Set(["PROJECT_METADATA_UNREADABLE", "CONFIG_UNREADABLE", "CONFIG_SCHEMA_UNAVAILABLE"]);
  return diagnostics.some(item => unavailableCodes.has(item.code)) ? 4 : 2;
}

const FRAMEWORK_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const CONFIG_SCHEMA = join(FRAMEWORK_ROOT, "schemas", "config.schema.json");
const CONFIG_TEMPLATE = join(FRAMEWORK_ROOT, "templates", "project", "config.json");

function isMissing(error: unknown): boolean {
  return typeof error === "object" && error !== null &&
    "code" in error && (error as { code?: string }).code === "ENOENT";
}

function statIfPresent(path: string): Stats | undefined {
  try {
    return lstatSync(path);
  } catch (error) {
    if (isMissing(error)) return undefined;
    throw error;
  }
}

function error(code: string, message: string, path?: string): Diagnostic {
  return { code, severity: "error", message, ...(path ? { path } : {}) };
}

function slugify(value: string): string {
  const slug = value.normalize("NFKD").toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "project";
}

function readSchema(): unknown {
  const raw = readFileSync(CONFIG_SCHEMA, "utf8");
  return JSON.parse(raw) as unknown;
}

export function validateConfigValue(value: unknown): Diagnostic[] {
  try {
    return validateAgainstSchema(value, readSchema()).map(message =>
      error("CONFIG_SCHEMA_INVALID", message, ".grimoire/config.json"));
  } catch (reason) {
    const message = reason instanceof SchemaDefinitionError
      ? "The installed config schema is unsupported: " + reason.message
      : "The installed config schema is missing or invalid.";
    return [error("CONFIG_SCHEMA_UNAVAILABLE", message, "schemas/config.schema.json")];
  }
}

export function inspectConfig(root: string): ConfigInspection {
  const metadataPath = join(root, ".grimoire");
  let metadata: Stats | undefined;
  try {
    metadata = statIfPresent(metadataPath);
  } catch {
    return { status: "invalid", diagnostics: [error("PROJECT_METADATA_UNREADABLE", "The .grimoire path cannot be inspected safely.", ".grimoire")] };
  }
  if (!metadata) return { status: "missing" };
  if (metadata.isSymbolicLink() || !metadata.isDirectory()) {
    return { status: "invalid", diagnostics: [error("PROJECT_METADATA_INVALID", ".grimoire must be a real directory, not a link or file.", ".grimoire")] };
  }

  const configPath = join(metadataPath, "config.json");
  let configStat: Stats | undefined;
  try {
    configStat = statIfPresent(configPath);
  } catch {
    return { status: "invalid", diagnostics: [error("CONFIG_UNREADABLE", "The project config path cannot be inspected safely.", ".grimoire/config.json")] };
  }
  if (!configStat) return { status: "missing" };
  if (configStat.isSymbolicLink() || !configStat.isFile()) {
    return { status: "invalid", diagnostics: [error("CONFIG_PATH_INVALID", "The project config must be a regular file, not a link or directory.", ".grimoire/config.json")] };
  }

  let rawConfig: string;
  try {
    rawConfig = readFileSync(configPath, "utf8");
  } catch {
    return { status: "invalid", diagnostics: [error("CONFIG_UNREADABLE", "The project config cannot be read safely.", ".grimoire/config.json")] };
  }

  let value: unknown;
  try {
    value = JSON.parse(rawConfig) as unknown;
  } catch {
    return { status: "invalid", diagnostics: [error("CONFIG_JSON_INVALID", "The project config is not valid JSON.", ".grimoire/config.json")] };
  }

  const diagnostics = validateConfigValue(value);
  if (diagnostics.length) return { status: "invalid", diagnostics };
  return { status: "valid", config: value as ProjectConfig };
}

export function createDefaultConfig(root: string, mode: ProjectMode): ProjectConfig {
  const template = JSON.parse(readFileSync(CONFIG_TEMPLATE, "utf8")) as Record<string, unknown>;
  return {
    ...template,
    projectSlug: slugify(basename(root)),
    mode,
  } as ProjectConfig;
}
