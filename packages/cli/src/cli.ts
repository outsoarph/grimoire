import { delimiter, dirname, join } from "node:path";
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { configInspectionExitCode, inspectConfig, type Diagnostic, type ProjectConfig, type ProjectMode } from "../../core/src/config.ts";
import { initializeProject } from "../../core/src/init.ts";
import { ProjectPathError, resolveProjectRoot } from "../../core/src/project-root.ts";
import { installAgents, installSkills } from "../../core/src/skill-installer.ts";
import { executeArchiveCommand } from "./archive-command.ts";

type Command = "grim-init" | "grim-status" | "grim-doctor" | "grim-install-skills" | "grim-install-agents" | "grim-archive";
interface Options {
  repo?: string;
  target?: string;
  change?: string;
  request?: string;
  mode?: ProjectMode;
  json: boolean;
  dryRun: boolean;
  apply: boolean;
  confirmLocalAcceptance: boolean;
  help: boolean;
}
interface Envelope {
  schemaVersion: 1;
  command: Command;
  ok: boolean;
  code: string;
  message: string;
  data: Record<string, unknown>;
  diagnostics: Diagnostic[];
  warnings: Diagnostic[];
  /** Used by the executable; the JSON output follows the documented envelope. */
  exitCode: number;
}

class UsageError extends Error {}
const USAGE: Record<Command, string> = {
  "grim-init": "Usage: grim-init --mode <greenfield|brownfield> [--repo <path>] [--dry-run] [--json]",
  "grim-status": "Usage: grim-status [--repo <path>] [--json]",
  "grim-doctor": "Usage: grim-doctor [--repo <path>] [--json]",
  "grim-install-skills": "Usage: grim-install-skills [--repo <path>] [--target <relative-path>] [--dry-run] [--json]",
  "grim-install-agents": "Usage: grim-install-agents [--repo <path>] [--target <relative-path>] [--dry-run] [--json]",
  "grim-archive": "Usage: grim-archive --change <change-id> --request <json-path> [--repo <path>] [--dry-run|--apply] --confirm-local-acceptance [--json]\nRequest JSON fields: schemaVersion, paths, acceptanceRecord, verificationReports. Archive and specification destinations are derived from the change ID and approved delta paths. The request is data-only and can live outside the repository. Local acceptance is limited to the current OS reviewer; protected team approval needs a provider adapter.",
};

function parseOptions(command: Command, args: string[]): Options {
  const options: Options = { json: false, dryRun: false, apply: false, confirmLocalAcceptance: false, help: false };
  let repoSeen = false;
  let modeSeen = false;
  let targetSeen = false;
  let changeSeen = false;
  let requestSeen = false;
  let applySeen = false;
  let dryRunSeen = false;

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--help") {
      options.help = true;
    } else if (argument === "--json") {
      options.json = true;
    } else if (argument === "--non-interactive") {
      // All T002 commands are noninteractive; this flag is accepted as an explicit promise.
    } else if (argument === "--repo") {
      if (repoSeen) throw new UsageError("--repo may be supplied only once.");
      const value = args[index + 1];
      if (!value || value.startsWith("--")) throw new UsageError("--repo requires a path value.");
      if (value.includes("\0")) throw new UsageError("--repo cannot contain a NUL character.");
      options.repo = value;
      repoSeen = true;
      index += 1;
    } else if (argument === "--mode") {
      if (command !== "grim-init") throw new UsageError("--mode is supported only by grim-init.");
      if (modeSeen) throw new UsageError("--mode may be supplied only once.");
      const value = args[index + 1];
      if (value !== "greenfield" && value !== "brownfield") {
        throw new UsageError("--mode must be greenfield or brownfield.");
      }
      options.mode = value;
      modeSeen = true;
      index += 1;
    } else if (argument === "--target") {
      if (command !== "grim-install-skills" && command !== "grim-install-agents") {
        throw new UsageError("--target requires grim-install-skills or grim-install-agents.");
      }
      if (targetSeen) throw new UsageError("--target may be supplied only once.");
      const value = args[index + 1];
      if (!value || value.startsWith("--")) throw new UsageError("--target requires a relative path value.");
      options.target = value;
      targetSeen = true;
      index += 1;
    } else if (argument === "--request") {
      if (command !== "grim-archive") throw new UsageError("--request is supported only by grim-archive.");
      if (requestSeen) throw new UsageError("--request may be supplied only once.");
      const value = args[index + 1];
      if (!value || value.startsWith("--")) throw new UsageError("--request requires a JSON file path.");
      options.request = value;
      requestSeen = true;
      index += 1;
    } else if (argument === "--change") {
      if (command !== "grim-archive") throw new UsageError("--change is supported only by grim-archive in this command slice.");
      if (changeSeen) throw new UsageError("--change may be supplied only once.");
      const value = args[index + 1];
      if (!value || value.startsWith("--")) throw new UsageError("--change requires a change ID.");
      options.change = value;
      changeSeen = true;
      index += 1;
    } else if (argument === "--apply") {
      if (command !== "grim-archive") throw new UsageError("--apply is supported only by grim-archive.");
      if (applySeen) throw new UsageError("--apply may be supplied only once.");
      options.apply = true;
      applySeen = true;
    } else if (argument === "--dry-run") {
      if (command !== "grim-init" && command !== "grim-install-skills" && command !== "grim-install-agents" && command !== "grim-archive") {
        throw new UsageError("--dry-run requires grim-init, grim-install-skills, grim-install-agents, or grim-archive.");
      }
      if (dryRunSeen) throw new UsageError("--dry-run may be supplied only once.");
      options.dryRun = true;
      dryRunSeen = true;
    } else if (argument === "--confirm-local-acceptance") {
      if (command !== "grim-archive") throw new UsageError("--confirm-local-acceptance is supported only by grim-archive.");
      if (options.confirmLocalAcceptance) throw new UsageError("--confirm-local-acceptance may be supplied only once.");
      options.confirmLocalAcceptance = true;
    } else {
      throw new UsageError("Unknown argument: " + argument);
    }
  }

  if (!options.help && command === "grim-init" && !options.mode) {
    throw new UsageError("--mode is required for noninteractive initialization.");
  }
  if (!options.help && command === "grim-archive") {
    if (!options.change) throw new UsageError("--change is required for archive planning.");
    if (!options.request) throw new UsageError("--request is required for archive planning.");
    if (options.apply && options.dryRun) throw new UsageError("--apply and --dry-run cannot be combined.");
    if (!options.confirmLocalAcceptance) throw new UsageError("--confirm-local-acceptance is required to evaluate local acceptance.");
  }
  return options;
}

function envelope(
  command: Command,
  ok: boolean,
  exitCode: number,
  data: Record<string, unknown>,
  diagnostics: Diagnostic[],
): Envelope {
  const error = diagnostics.find(item => item.severity === "error");
  const message = error?.message
    ?? (typeof data.message === "string" ? data.message : diagnostics[0]?.message ?? (ok ? "Operation completed." : "Operation failed."));
  const details = error && !("diagnostics" in data) ? { ...data, diagnostics } : data;
  return {
    schemaVersion: 1,
    command,
    ok,
    code: error?.code ?? "OK",
    message,
    data: details,
    diagnostics,
    warnings: diagnostics.filter(item => item.severity === "warning"),
    exitCode,
  };
}

function emit(result: Envelope, json: boolean): void {
  if (json) {
    console.log(JSON.stringify(result));
    return;
  }
  console.log(result.command + ": " + (result.ok ? "ok" : "blocked"));
  console.log(result.code + ": " + result.message);
  for (const item of result.warnings) console.log("WARNING " + item.code + ": " + item.message);
}

function usageFailure(command: Command, options: Options, message: string): Envelope {
  return envelope(command, false, 2, {}, [
    { code: "CLI_USAGE", severity: "error", message: message + " " + USAGE[command] },
  ]);
}

function executableAvailable(command: string): boolean {
  const pathValue = process.env.PATH ?? "";
  const extensions = process.platform === "win32"
    ? (process.env.PATHEXT ?? ".EXE;.CMD;.BAT").split(";")
    : [""];
  for (const directory of pathValue.split(delimiter)) {
    if (!directory) continue;
    for (const extension of extensions) {
      try {
        const candidate = join(directory, command + extension);
        const info = statSync(candidate);
        if (!info.isFile()) continue;
        if (process.platform === "win32" || (info.mode & 0o111) !== 0) return true;
      } catch {
        // A missing PATH entry is an ordinary negative result.
      }
    }
  }
  return false;
}

function statusResult(root: string): Envelope {
  const inspected = inspectConfig(root);
  if (inspected.status === "missing") {
    return envelope("grim-status", true, 0, {
      root,
      state: "not-initialized",
      configuration: { status: "missing" },
      readiness: { state: "blocked", blockers: ["Run grim-init with an explicit project mode."] },
      message: "No .grimoire/config.json was found.",
    }, [{ code: "PROJECT_NOT_INITIALIZED", severity: "warning", message: "Run grim-init --mode greenfield or grim-init --mode brownfield." }]);
  }
  if (inspected.status === "invalid") {
    const exitCode = configInspectionExitCode(inspected.diagnostics);
    return envelope("grim-status", false, exitCode, {
      root,
      state: "invalid",
      configuration: { status: "invalid" },
      message: "The project configuration needs attention.",
      diagnostics: inspected.diagnostics,
    }, inspected.diagnostics);
  }

  const config = inspected.config;
  const blockers = ["Change loading, approval, and readiness validation are not implemented in this T002 slice."];
  if (config.runtime === "unconfigured") blockers.unshift("No runtime adapter is configured.");
  return envelope("grim-status", true, 0, {
    root,
    state: "initialized",
    configuration: {
      status: "valid",
      schemaVersion: config.schemaVersion,
      projectSlug: config.projectSlug,
      mode: config.mode,
      runtime: config.runtime,
      workProvider: config.workProvider,
      configuredCheckIds: config.checks.map(check => check.id),
    },
    runtime: { id: config.runtime, configured: config.runtime !== "unconfigured", nodeVersion: process.versions.node },
    readiness: { state: "draft", blockers },
    message: "Project scaffold is initialized; later change-readiness features are not yet available.",
  }, []);
}

function doctorResult(root: string): Envelope {
  const findings: Diagnostic[] = [
    { code: "PROJECT_ROOT_OK", severity: "info", message: "Project root resolved to " + root + "." },
  ];
  const inspected = inspectConfig(root);
  let config: ProjectConfig | undefined;
  if (inspected.status === "missing") {
    findings.push({ code: "PROJECT_NOT_INITIALIZED", severity: "error", message: "No .grimoire/config.json was found." });
  } else if (inspected.status === "invalid") {
    findings.push(...inspected.diagnostics);
  } else {
    config = inspected.config;
    findings.push({ code: "CONFIG_VALID", severity: "info", message: "Project config matches the installed v1 config schema." });
  }

  if (config) {
    if (config.runtime === "unconfigured") {
      findings.push({ code: "RUNTIME_UNCONFIGURED", severity: "warning", message: "No runtime adapter is configured; runtime-backed operations are unavailable." });
    } else if (config.runtime === "codex") {
      findings.push(executableAvailable("codex")
        ? { code: "RUNTIME_EXECUTABLE_FOUND", severity: "info", message: "A Codex executable is present on PATH; runtime compatibility has not been tested." }
        : { code: "RUNTIME_EXECUTABLE_MISSING", severity: "warning", message: "The configured Codex executable was not found on PATH." });
    } else {
      findings.push({ code: "RUNTIME_UNSUPPORTED", severity: "warning", message: "This T002 slice does not provide the configured runtime adapter." });
    }

    if (config.workProvider === "local") {
      findings.push({ code: "WORK_PROVIDER_LOCAL", severity: "info", message: "Local work tracking is selected; no remote provider was contacted." });
    } else {
      findings.push({ code: "WORK_PROVIDER_UNAVAILABLE", severity: "warning", message: "This T002 slice does not provide the configured work-provider adapter." });
    }
  }

  if (process.versions.node === "24.24.0") {
    findings.push({ code: "NODE_RUNTIME_REVIEWED", severity: "info", message: "Node.js 24.24.0 matches the reviewed bootstrap runtime." });
  } else {
    findings.push({ code: "NODE_RUNTIME_UNVERIFIED", severity: "warning", message: "Node.js " + process.versions.node + " is outside the exact runtime used for bootstrap CI." });
  }
  findings.push(executableAvailable("git")
    ? { code: "GIT_EXECUTABLE_FOUND", severity: "info", message: "Git is present on PATH." }
    : { code: "GIT_EXECUTABLE_MISSING", severity: "warning", message: "Git was not found on PATH." });

  const failed = findings.some(item => item.severity === "error");
  return envelope("grim-doctor", !failed, failed ? 2 : 0, {
    root,
    findings,
    message: failed ? "One or more project checks failed." : "Diagnostics completed without configuration errors.",
  }, findings);
}

function installResult(command: "grim-install-skills" | "grim-install-agents", root: string, options: Options): Envelope {
  const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");
  let version = "";
  try {
    const metadata = JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8")) as { version?: unknown };
    if (typeof metadata.version === "string") version = metadata.version;
  } catch {
    // The installer returns a stable unavailable-source diagnostic below.
  }
  const agents = command === "grim-install-agents";
  const label = agents ? "agent profiles" : "skills";
  const installed = agents
    ? installAgents(root, join(packageRoot, "examples/codex-handoff/.codex/agents"), version, options.target, options.dryRun)
    : installSkills(root, join(packageRoot, "skills"), version, options.target, options.dryRun);
  return envelope(command, installed.ok, installed.exitCode, {
    ...installed.data,
    message: installed.ok
      ? installed.data.state === "planned"
        ? `Dry-run completed; no ${label} were written.`
        : installed.data.state === "already-installed"
          ? `The bundled ${label} are current.`
          : `Grimoire ${label} installed or updated.`
      : `Installation of Grimoire ${label} was blocked.`,
  }, installed.diagnostics);
}

export function run(command: Command): number {
  const args = process.argv.slice(2);
  let options: Options;
  try {
    options = parseOptions(command, args);
  } catch (reason) {
    const message = reason instanceof Error ? reason.message : "Invalid command arguments.";
    const result = usageFailure(command, {
      json: args.includes("--json"),
      dryRun: false,
      apply: false,
      confirmLocalAcceptance: false,
      help: false,
    }, message);
    emit(result, args.includes("--json"));
    process.exitCode = result.exitCode;
    return result.exitCode;
  }

  if (options.help) {
    const result = envelope(command, true, 0, { message: USAGE[command] }, []);
    emit(result, options.json);
    process.exitCode = 0;
    return 0;
  }

  let root: string;
  try {
    root = resolveProjectRoot(options.repo);
  } catch (reason) {
    const message = reason instanceof ProjectPathError ? reason.message : "The project root could not be resolved safely.";
    const code = reason instanceof ProjectPathError ? reason.code : "PROJECT_ROOT_INVALID";
    const result = envelope(command, false, 2, {}, [{ code, severity: "error", message }]);
    emit(result, options.json);
    process.exitCode = result.exitCode;
    return result.exitCode;
  }

  let result: Envelope;
  if (command === "grim-init") {
    const initialized = initializeProject(root, options.mode as ProjectMode, options.dryRun);
    result = envelope(command, initialized.ok, initialized.exitCode, {
      ...initialized.data,
      message: initialized.ok
        ? initialized.data.state === "planned"
          ? "Dry-run completed; no files were written."
          : initialized.data.state === "already-initialized"
            ? "Existing scaffold is valid and unchanged."
            : "Project scaffold initialized."
        : "Initialization was blocked.",
    }, initialized.diagnostics);
  } else if (command === "grim-status") {
    result = statusResult(root);
  } else if (command === "grim-install-skills" || command === "grim-install-agents") {
    result = installResult(command, root, options);
  } else if (command === "grim-archive") {
    const archive = executeArchiveCommand(root, {
      changeId: options.change as string,
      requestPath: options.request as string,
      dryRun: !options.apply,
      confirmLocalAcceptance: options.confirmLocalAcceptance,
    });
    result = envelope(command, archive.ok, archive.exitCode, archive.data, archive.diagnostics);
  } else {
    result = doctorResult(root);
  }

  emit(result, options.json);
  process.exitCode = result.exitCode;
  return result.exitCode;
}
