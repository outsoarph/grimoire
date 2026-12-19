import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { getCheck } from "./check-registry.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const id = process.argv[2];
const check = process.argv.length === 3 && id ? getCheck(id) : undefined;
if (!check) {
  console.error("Usage: node scripts/bootstrap/grim-check.ts <registered-check-id>");
  process.exitCode = 2;
} else if (check.state !== "executable") {
  console.log(JSON.stringify({ check: id, status: "not-run", reason: check.reason }));
  process.exitCode = 3;
} else {
  const results: { step: number; exitCode: number | null; status: "pass" | "fail"; durationMs: number }[] = [];
  // Fixed Node binary, static argv, no shell, no inherited runtime hooks or credentials.
  // These test scripts are reviewed code, not an execution sandbox.
  for (const [i, step] of check.steps.entries()) {
    const start = Date.now();
    const result = spawnSync(process.execPath, [...step.argv], {
      cwd: root, shell: false, timeout: step.timeoutMs, killSignal: "SIGKILL",
      encoding: "utf8", maxBuffer: 1_048_576,
      env: { PATH: process.env.PATH ?? "", LANG: "C", LC_ALL: "C" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const pass = result.status === 0 && !result.error && !result.signal;
    results.push({ step: i + 1, exitCode: result.status, status: pass ? "pass" : "fail", durationMs: Date.now() - start });
    if (!pass) break;
  }
  const pass = results.length === check.steps.length && results.every(r => r.status === "pass");
  console.log(JSON.stringify({ check: id, status: pass ? "pass" : "fail", results }));
  process.exitCode = pass ? 0 : 1;
}
