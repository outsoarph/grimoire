// Bootstrap policy only. Protected review, not this map, establishes trust.
type Step = Readonly<{ argv: readonly string[]; timeoutMs: number }>;
type Check = Readonly<
  { state: "executable"; steps: readonly Step[] } |
  { state: "manual" | "unavailable"; reason: string }
>;
const unit: Step = {
  argv: ["--test", "tests/bootstrap/bootstrap-validator.test.ts", "tests/bootstrap/check-registry.test.ts", "tests/skills/skill-installer.test.ts", "tests/archive/archive.test.ts", "tests/archive/archive-cli.test.ts"],
  timeoutMs: 30_000,
};
const contract: Step = { argv: ["--test", "tests/bootstrap/bootstrap-contract.test.ts"], timeoutMs: 30_000 };
const baseline: Step = { argv: ["scripts/bootstrap/grim-validate-bootstrap.ts"], timeoutMs: 30_000 };
const golden: Step = { argv: ["--test", "tests/e2e/golden.test.ts"], timeoutMs: 240_000 };

export const CHECKS: ReadonlyMap<string, Check> = new Map<string, Check>([
  ["bootstrap-ci", { state: "executable", steps: [unit, contract, baseline] }],
  ["unit", { state: "executable", steps: [unit] }],
  ["contract", { state: "executable", steps: [contract, baseline] }],
  ["doc-review", { state: "manual", reason: "Independent human review of exact artifacts required." }],
  ["golden", { state: "executable", steps: [golden] }],
  ["runtime-smoke", { state: "unavailable", reason: "No authorized configured runtime in bootstrap." }],
]);

export function getCheck(id: string): Check | undefined {
  return CHECKS.get(id);
}
