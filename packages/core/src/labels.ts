import { lstatSync, readFileSync, type Stats } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Diagnostic } from "./config.ts";
import { SchemaDefinitionError, validateAgainstSchema } from "./schema.ts";

export interface LabelDefinition {
  id: string;
  name: string;
  color: string;
  description: string;
}

export interface LabelCatalog {
  schemaVersion: 1;
  labels: LabelDefinition[];
}

export type LabelCatalogInspection =
  | { status: "missing" }
  | { status: "valid"; catalog: LabelCatalog }
  | { status: "invalid"; diagnostics: Diagnostic[]; exitCode: 2 | 4 };
type LabelCatalogLoadResult = Exclude<LabelCatalogInspection, { status: "missing" }>;

const FRAMEWORK_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const CATALOG_SCHEMA = join(FRAMEWORK_ROOT, "schemas", "label-catalog.schema.json");
const CATALOG_TEMPLATE = join(FRAMEWORK_ROOT, "templates", "github", "labels.json");
const BUILT_IN_IDS = ["grimoire", "zero-blockers", "overnight-ready", "blocked", "needs-decision", "security", "agent-failed"] as const;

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

function diagnostic(code: string, message: string, path: string): Diagnostic {
  return { code, severity: "error", message, path };
}

function invalid(code: string, message: string, path: string, exitCode: 2 | 4): LabelCatalogInspection {
  return { status: "invalid", diagnostics: [diagnostic(code, message, path)], exitCode };
}

function validateCatalog(value: unknown, path: string): LabelCatalogLoadResult {
  let schema: unknown;
  try {
    schema = JSON.parse(readFileSync(CATALOG_SCHEMA, "utf8")) as unknown;
    const issues = validateAgainstSchema(value, schema);
    if (issues.length > 0) {
      return {
        status: "invalid",
        diagnostics: issues.map(issue => diagnostic("LABEL_CATALOG_INVALID", issue, path)),
        exitCode: 2,
      };
    }
  } catch (reason) {
    const detail = reason instanceof SchemaDefinitionError ? "unsupported" : "missing or invalid";
    return invalid("LABEL_SCHEMA_UNAVAILABLE", "The label catalog schema is " + detail + ".", "schemas/label-catalog.schema.json", 4);
  }

  const catalog = value as LabelCatalog;
  const ids = new Set<string>();
  const names = new Set<string>();
  const issues: string[] = [];
  for (const [index, label] of catalog.labels.entries()) {
    if (ids.has(label.id)) issues.push("labels[" + index + "].id duplicates " + label.id + ".");
    ids.add(label.id);

    const normalizedName = label.name.trim().toLowerCase();
    if (normalizedName.length === 0) issues.push("labels[" + index + "].name must not be blank.");
    if (names.has(normalizedName)) issues.push("labels[" + index + "].name duplicates another label name.");
    names.add(normalizedName);
  }
  for (const id of BUILT_IN_IDS) {
    if (!ids.has(id)) issues.push("The built-in label id " + id + " is required.");
  }

  if (issues.length > 0) {
    return {
      status: "invalid",
      diagnostics: issues.map(issue => diagnostic("LABEL_CATALOG_INVALID", issue, path)),
      exitCode: 2,
    };
  }
  return { status: "valid", catalog };
}

function parseCatalog(raw: string, path: string): LabelCatalogLoadResult {
  let value: unknown;
  try {
    value = JSON.parse(raw) as unknown;
  } catch {
    return invalid("LABEL_CATALOG_INVALID", "The label catalog is not valid JSON.", path, 2);
  }
  return validateCatalog(value, path);
}

export function inspectLabelCatalog(root: string): LabelCatalogInspection {
  const directoryPath = join(root, ".github");
  const catalogPath = join(directoryPath, "labels.json");
  let directory: Stats | undefined;
  try {
    directory = statIfPresent(directoryPath);
  } catch {
    return invalid("LABEL_CATALOG_UNREADABLE", "The .github directory cannot be inspected safely.", ".github", 4);
  }
  if (!directory) return { status: "missing" };
  if (directory.isSymbolicLink() || !directory.isDirectory()) {
    return invalid("LABEL_DIRECTORY_INVALID", ".github must be a real directory, not a link or file.", ".github", 2);
  }

  let file: Stats | undefined;
  try {
    file = statIfPresent(catalogPath);
  } catch {
    return invalid("LABEL_CATALOG_UNREADABLE", "The label catalog path cannot be inspected safely.", ".github/labels.json", 4);
  }
  if (!file) return { status: "missing" };
  if (file.isSymbolicLink() || !file.isFile()) {
    return invalid("LABEL_CATALOG_PATH_INVALID", ".github/labels.json must be a regular file, not a link or directory.", ".github/labels.json", 2);
  }

  let raw: string;
  try {
    raw = readFileSync(catalogPath, "utf8");
  } catch {
    return invalid("LABEL_CATALOG_UNREADABLE", "The label catalog cannot be read safely.", ".github/labels.json", 4);
  }
  return parseCatalog(raw, ".github/labels.json");
}

export function loadDefaultLabelCatalog(): LabelCatalogLoadResult {
  let raw: string;
  try {
    raw = readFileSync(CATALOG_TEMPLATE, "utf8");
  } catch {
    return invalid("LABEL_TEMPLATE_UNAVAILABLE", "The default label catalog template cannot be read.", "templates/github/labels.json", 4);
  }
  const result = parseCatalog(raw, "templates/github/labels.json");
  if (result.status === "valid") return result;
  if (result.exitCode === 2) {
    return {
      status: "invalid",
      diagnostics: result.diagnostics.map(item => ({ ...item, code: "LABEL_TEMPLATE_INVALID" })),
      exitCode: 2,
    };
  }
  return result;
}
