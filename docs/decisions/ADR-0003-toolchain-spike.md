# ADR-0003 — CLI toolchain spike (T001, initial review)

**Status:** Maintainer approved TypeScript / Node.js on 2026-12-19. Effective as the repository decision upon independent review and protected merge of this ADR; this does not authorize T002.

## Context

The [foundation task graph](../bootstrap/001-foundation/tasks.json) requires a local-first, deterministic, runtime-neutral CLI with separate `grim-*` executables, versioned JSON contracts and bounded Git/runtime ports. T001 compares Node/TypeScript and Python in disposable, synthetic prototypes before a toolchain choice. Grimoire is Apache-2.0; do not bundle an interpreter or another framework.

## Observations

Both candidates ran their own `grim-spike --json` source and packaged prototype offline on Linux x86-64, with repeatable reports at the same runtime and Git availability, fixed argv, missing-Git handling and invalid-argument exit 2. See [spike evidence](../checks/T001-spike-evidence.md).

| Decision dimension | TypeScript / Node | Python |
|---|---|---|
| Tested version | Node 24.24.0; npm 11.21.3 | Python 3.12.16 |
| CLI / distribution experiment | Native TS execution; offline npm tarball from a private zero-dependency package | Stdlib source; stdlib zipapp |
| Output / failure | Passed smoke and negative assertions | Passed smoke and negative assertions |
| Types and contracts | Static type system candidate; native runtime stripping does not type-check. Compiler and schema dependency not evaluated. | Built-in type annotations; no static checker or third-party schema validator evaluated. |
| Git / runtime | Fixed-argv Git version probe with bounded timeout; no Codex adapter exercised | Same experiment; no Codex adapter exercised |
| Gaps | npm install/bin shims, lockfile dependency workflow, compiler, schema library, supported platforms | pip/wheel entry points, schema library, static checker, supported platforms |

## Decision

Select **TypeScript / Node.js** as Grimoire's primary implementation stack, as explicitly approved by the maintainer on 2026-12-19. This resolves the ADR-006 candidate choice upon protected integration; other ADR-0001 decisions are unchanged. Its typed API direction and package/bin model fit the proposed separate command contracts and the existing design; the experiment established basic viability, not superiority in performance or compatibility. Python remains a viable alternative. No final minimum version, npm namespace reservation, OS-support promise, dependency approval, or publication is established.

For the selected stack, propose the existing candidate `packages/core/**`, `packages/cli/**`, `packages/git/**`, `packages/runtime-codex/**` and one reviewed root package/lockfile configuration. T002 must not scaffold alternative stacks, and its exact write scope and policy need review at the new base. Select compiler/schema/test dependencies only after pinned provenance, license and offline installation checks. Do not add any new runtime adapter in this spike.

## Consequences and next gate

- Keep the source fixtures separate from production packages; do not publish them to a registry. The test harness is Python stdlib solely for the paired experiment, not a required Grimoire runtime.
- For the selected toolchain, independently review the actual trusted check commands/timeouts and the new bootstrap workflow. Establish a least-privilege CI workflow with reviewed full-SHA-pinned actions, positive/negative cases, independent policy review, and actual required-check activation by an administrator. Record blocked checks, not fabricated successes.
- Pin Node 24.24.0 for this bootstrap experiment and CI, using native type stripping without static checking. The eventual supported minimum version is unresolved. Actual compiler/type checking, JSON Schema validation, runtime/skill discovery, packaging installation and platform matrix remain open. No real Codex smoke or external benchmark has been authorized or executed.
- Rollback: discard the isolated spike branch and retain the existing approved planning baseline; no consumer state, package releases or production assets are changed. A contrary toolchain choice requires a reviewed decision and narrowed subsequent scope.
