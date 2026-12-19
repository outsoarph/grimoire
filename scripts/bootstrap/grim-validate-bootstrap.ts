import { fileURLToPath } from "node:url";
import { validateFoundation } from "./validate-bootstrap.ts";

if (process.argv.length !== 2) {
  console.error("Usage: node scripts/bootstrap/grim-validate-bootstrap.ts");
  process.exitCode = 2;
} else {
  try {
    const root = fileURLToPath(new URL("../../", import.meta.url));
    const result = validateFoundation(root);
    console.log(JSON.stringify({ status: "pass", ...result }));
  } catch (error) {
    // Fixed validation diagnostics only; no file contents or arbitrary user data.
    console.error("Bootstrap validation failed.");
    process.exitCode = 1;
  }
}
