#!/usr/bin/env node
// Disposable TypeScript prototype. Native type stripping is not a type check.
import { execFileSync } from "node:child_process";

type SpikeReport = {
  prototype: "grim-spike";
  engine: "node";
  version: string;
  gitAvailable: boolean;
  runtimeAdapter: "not-configured";
};

if (process.argv.length !== 3 || process.argv[2] !== "--json") {
  console.error("Usage: grim-spike --json");
  process.exitCode = 2;
} else {
  let gitAvailable = false;
  try {
    execFileSync("git", ["--version"], {
      shell: false,
      timeout: 2000,
      killSignal: "SIGKILL",
      stdio: "ignore",
      env: { PATH: process.env.PATH ?? "", LANG: "C", LC_ALL: "C" },
    });
    gitAvailable = true;
  } catch {
    // No runtime or Git configuration is inferred or modified.
  }
  const report: SpikeReport = {
    prototype: "grim-spike",
    engine: "node",
    version: process.version,
    gitAvailable,
    runtimeAdapter: "not-configured",
  };
  process.stdout.write(JSON.stringify(report) + "\n");
}
