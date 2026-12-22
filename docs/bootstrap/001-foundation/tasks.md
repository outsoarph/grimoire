# Generated task review view

Change: `chg-0bc4519c-198d-4cc9-b12d-fc49db98dbe5` · Revision 11

> Derived from tasks.json. This view is not approval or execution authority; readiness is derived from validated scope, policy, approved refs and prerequisite evidence.

## T001 — Technology, provenance and bootstrap CI spike

Evaluate TypeScript/Node.js versus Python in disposable prototypes; record a reviewed technology/packaging ADR and evidence, establish baseline validation CI and a trusted check registry before core development, and define the project-local Grimoire label catalog and repository override contract for T002. No production runtime or unapproved network access.

- Requirements: REQ-CLI-001, REQ-CLI-002, REQ-CORE-001, REQ-PORT-001, REQ-QA-001, REQ-SEC-001
- Dependencies: None
- Risk: high
- Write scope: `docs/decisions/**`, `docs/02-architecture.md`, `docs/03-technical-specification.md`, `docs/05-workflows.md`, `docs/bootstrap/001-foundation/proposal.md`, `docs/bootstrap/001-foundation/specs/core/delta.md`, `fixtures/spike/**`, `docs/checks/**`, `.github/workflows/**`, `scripts/bootstrap/**`, `tests/bootstrap/**`
- Checks: bootstrap-ci, doc-review

Acceptance:
- T001-AC-01: ADR and license review rationale recorded. (manual)
- T001-AC-02: A grim-prefixed prototype launches and reports its environment without claiming production compatibility. (manual)
- T001-AC-03: Compare a pinned CLI prototype, packaging, offline determinism and safe Git/runtime boundaries; record selected stack/platform support, dependency license provenance and any blockers in owner-reviewed ADR. No speculative compatibility claim. (manual)
- T001-AC-04: Run a new bootstrap validation workflow against synthetic artifacts; capture successful and intentionally failing check receipts, use pinned actions and read-only tokens, and have an administrator require the verified baseline check on main before T002 starts. (manual)
- T001-AC-05: Define reviewed executable argv, timeouts and evidence for unit/contract/golden checks in the chosen stack; clarify runtime-smoke capability and check policy. Confirm actual source root and exact candidate write paths; reapprove affected scope/policy digest before T002 can start. (manual)
- T001-AC-06: Run the standalone synthetic benchmark protocol where the fixture and evaluator are available; record actual setup/run limitations and any blocker. No claim of framework comparisons without measured evidence. (manual)
- T001-AC-07: Define the default Grimoire label dictionary and emoji-prefixed display names, including zero-blockers, overnight-ready, needs-decision, blocked, security and agent-failed. Document the four-condition overnight ticket contract and exclusions. Keep the dictionary local metadata; defer issue tagging and queue execution. (manual)

## T002 — Scaffold and diagnose a project

Deliver local grim-init, grim-status and grim-doctor vertical slice with safe default config and validation, including a project-local default Grimoire label catalog and repository overrides. Use only the T001-approved toolchain, package manifests, paths and reviewed CI checks; do not initialize multiple competing stacks or apply labels to GitHub issues. Trusted workflow edits require explicit high-risk authorization and CI-policy review.

- Requirements: REQ-CLI-001, REQ-CLI-002, REQ-CORE-001, REQ-CORE-002, REQ-CORE-008, REQ-SEC-001
- Dependencies: T001
- Risk: high
- Write scope: `packages/cli/**`, `packages/core/**`, `templates/**`, `tests/scaffold/**`, `schemas/**`, `package.json`, `package-lock.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json`, `tsconfig.base.json`, `pyproject.toml`, `uv.lock`, `requirements-dev.txt`, `.gitignore`, `tests/contract/**`, `.github/workflows/**`, `.github/labels.json`
- Checks: contract, unit

Acceptance:
- T002-AC-01: Repeat init preserves content and dry-run writes nothing. (automated)
- T002-AC-02: Invalid root/path/schema are rejected; JSON output and exit codes conform. (automated)
- T002-AC-03: Greenfield and brownfield fixtures validate mode behavior, conflict preservation, actionable unknown flags, machine-readable diagnostics and offline deterministic operations; the selected package manifests and lockfile are reviewed. (automated)
- T002-AC-04: Before T002 starts, an authorized human explicitly approves its high-risk scope, including trusted workflow edits, at the reviewed base and scope/policy digest. Independently review any workflow changes against the trusted CI policy, including pinned actions, least-privilege permissions and required checks, before acceptance. (manual)
- T002-AC-05: Scaffold the versioned default label catalog at .github/labels.json when absent; validate the built-in IDs and meanings for grimoire, zero-blockers, overnight-ready, blocked, needs-decision, security and agent-failed, unique Unicode names including emoji, six-digit RGB colors and custom entries. Preserve valid repository overrides on repeat init, honor dry-run without writes, and make no GitHub API calls or issue-label changes. (automated)

## T003 — Validate a complete draft change

Implement change load, delta grammar, requirement inventory, structured graph, generated view and deterministic digest.

- Requirements: REQ-CORE-003, REQ-CORE-004, REQ-CORE-005, REQ-CORE-006
- Dependencies: T002
- Risk: medium
- Write scope: `packages/core/**`, `packages/cli/**`, `schemas/**`, `tests/artifacts/**`, `fixtures/artifacts/**`
- Checks: contract, unit

Acceptance:
- T003-AC-01: Valid fixture has deterministic digest and topological task order. (automated)
- T003-AC-02: Malformed delta, duplicate IDs, cycles, unknown refs and overlapping unordered write scopes fail. (automated)
- T003-AC-03: Changing a bound file invalidates the digest; modifying a generated view changes no digest; delta removal/replacement requires a known expected baseline and preserves unrelated requirements. (automated)

## T004 — Install and exercise draft workflow skills

Deliver composable grim-prefixed skill templates and installation/update manifest.

- Requirements: REQ-CLI-003, REQ-CORE-003, REQ-KNOW-002, REQ-KNOW-003
- Dependencies: T003
- Risk: medium
- Write scope: `skills/**`, `templates/**`, `packages/cli/**`, `packages/core/**`, `package.json`, `package-lock.json`, `docs/04-command-registry.md`, `docs/bootstrap/001-foundation/check-contract.md`, `scripts/bootstrap/check-registry.ts`, `tests/skills/**`, `tests/bootstrap/check-registry.test.ts`, `fixtures/skills/**`
- Checks: contract, unit

Acceptance:
- T004-AC-01: Skill install detects collisions and preserves unrelated files. (automated)
- T004-AC-02: Greenfield and brownfield sample draft follows documented contracts and labels evidence gaps. (automated)
- T004-AC-03: Version/hash manifest supports safe upgrade, backup/refusal of collisions, and preserves all non-owned skills. (automated)
- T004-AC-04: The grim-install-skills command and bundled skill templates are registered in the package and public command registry; unit check runs the installer regression suite and CLI behavior matches the documented contract. (automated)

## T005 — Gate a mission with approved scope

Bind local approval to validated digest, commit, required check policy, human decision and risk.

- Requirements: REQ-CORE-006, REQ-GOV-001, REQ-GOV-002, REQ-GOV-004, REQ-SEC-001
- Dependencies: T004
- Risk: high
- Write scope: `packages/core/**`, `packages/cli/**`, `tests/policy/**`
- Checks: contract, unit

Acceptance:
- T005-AC-01: Missing approval, stale bytes or critical risk blocks execution. (automated)
- T005-AC-02: Untrusted records cannot grant authority; local review limitations are documented. (automated)
- T005-AC-03: High-risk missions require explicit authorized human approval; local convenience approval never substitutes for team review; production/direct-main/destructive requests are denied by default. (automated)

## T006 — Start bounded isolated local execution

Create a mission manifest and local worktree; use fake runtime, then adapter feasibility.

- Requirements: REQ-EXEC-001, REQ-EXEC-002, REQ-EXEC-003, REQ-PORT-001, REQ-SEC-001
- Dependencies: T005
- Risk: high
- Write scope: `packages/git/**`, `packages/runtime-codex/**`, `packages/cli/**`, `packages/core/**`, `tests/runtime/**`, `fixtures/runtime/**`
- Checks: contract, unit

Acceptance:
- T006-AC-01: Approved base remains unchanged; task writes isolated to worktree. (automated)
- T006-AC-02: Timeout, unconfigured runtime, unsafe path and blocked approval are handled explicitly. (automated)
- T006-AC-03: Runtime capability response and mission validation bind task, digest, scope, approved base, timeout and budget; unavailable runtime produces explicit error without external effect. (automated)

## T007 — Generate independent verification evidence

Execute reviewed check registry and scope diff; map acceptance and separate human review.

- Requirements: REQ-QA-001, REQ-QA-002, REQ-QA-003
- Dependencies: T006
- Risk: high
- Write scope: `packages/core/**`, `packages/cli/**`, `tests/verification/**`
- Checks: contract, unit

Acceptance:
- T007-AC-01: Required failed/not-run checks block ready state. (automated)
- T007-AC-02: Receipt binds exact reviewed ref; outside-scope changes and missing evidence are rejected. (automated)
- T007-AC-03: Record pass/fail/not-run, evaluated ref, timestamps, redacted log evidence, exit code, and acceptance mapping; show test-first evidence or reviewed exception; human acceptance remains separate. (automated)

## T008 — Reconcile a verified change into spec archive

Compute and apply a conflict-checked archive plan for accepted scope; expose it as grim-archive and register its contract suite in CI.

- Requirements: REQ-CORE-007, REQ-KNOW-001
- Dependencies: T007
- Risk: high
- Write scope: `docs/04-command-registry.md`, `packages/core/**`, `packages/cli/**`, `package-lock.json`, `package.json`, `scripts/bootstrap/check-registry.ts`, `tests/archive/**`, `fixtures/archive/**`
- Checks: contract, unit

Acceptance:
- T008-AC-01: Dry-run archive is nonmutating and conflict causes no partial updates. (automated)
- T008-AC-02: Accepted delta updates correct capability and preserves unrelated requirements/history. (automated)
- T008-AC-03: Final integration plan includes accepted delta and archived proposal/design/tasks in one reviewed change; missing acceptance or stale evaluated state blocks archive. (automated)
- T008-AC-04: The grim-archive executable is registered and its contract suite runs under the approved unit check. (automated)
- T008-AC-05: The grim-archive CLI and command registry agree on --change and the supplementary acceptance evidence request. (automated)
- T008-AC-06: The public grim-archive executable declaration matches in package.json and package-lock.json, and the CLI returns documented exit-code classes. (automated)
- T008-AC-07: Archive apply holds its lock and verified project-root descriptor across Git validation, planning, writes, and recovery; a replaced root or unrelated recovery temp is preserved and reported. (automated)
- T008-AC-08: Archive validation rejects missing or out-of-window verification timestamps and distinguishes a genuinely absent Git base path from Git read failures; stale-lock cleanup is fenced and stale fences fail closed, while journal and rollback staging checks remain bound to the held root and expected file snapshots. (automated)

## T009 — Verify end-to-end local golden workflow and CI

Extend the existing trusted baseline CI with the synthetic greenfield/brownfield, invalid, stale and safe failure golden workflows. No new privileged workflow grants.

- Requirements: REQ-CLI-001, REQ-CLI-002, REQ-CORE-001, REQ-CORE-003, REQ-EXEC-001, REQ-GOV-001, REQ-KNOW-001, REQ-PORT-001, REQ-QA-001
- Dependencies: T008
- Risk: high
- Write scope: `.github/workflows/**`, `docs/bootstrap/001-foundation/check-contract.md`, `fixtures/**`, `scripts/bootstrap/check-registry.ts`, `tests/bootstrap/check-registry.test.ts`, `tests/e2e/**`
- Checks: contract, golden

Acceptance:
- T009-AC-01: Golden workflow completes from draft to reviewed archive; negative policy tests pass. (automated)
- T009-AC-02: Package public commands and skill IDs match grim-*; no live integration assumed. (automated)
- T009-AC-03: Independent golden checks run on exact integration head with reviewed least-privilege workflow configuration; verify negative scope, stale approval, required-check failure and noninteractive failure paths. (automated)

## T010 — Review release readiness and runtime compatibility

Confirm chosen stack and actual Codex adapter through authorized disposable smoke, document limits and prepare release candidate. A real Codex compatibility claim requires an authorized, configured, successful smoke with verifiable receipts. If unavailable, stop release readiness or request a reviewed scope revision; no publishing or release tag without separate authorization.

- Requirements: REQ-CLI-001, REQ-CLI-003, REQ-EXEC-003, REQ-PORT-001
- Dependencies: T009
- Risk: medium
- Write scope: `docs/**`, `README.md`, `package.json`, `packages/cli/**`, `CHANGELOG.md`, `package-lock.json`, `pnpm-lock.yaml`, `pyproject.toml`, `uv.lock`
- Checks: doc-review, golden, runtime-smoke

Acceptance:
- T010-AC-01: Owner-reviewed release notes distinguish mock and real runtime results. (manual)
- T010-AC-02: If actual Codex smoke is blocked, report blocker and do not claim compatibility. (manual)
- T010-AC-03: Review complete requirement coverage, approved architecture and security, actual CI results and original dependency provenance; maintainer decides release. A skipped mandatory smoke is blocked unless an explicit reviewed release-scope revision removes the claim. (manual)
