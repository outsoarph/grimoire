# Generated task review view (draft)

Change: `chg-0bc4519c-198d-4cc9-b12d-fc49db98dbe5` · Revision 1

> Derived from tasks.json; status/approval not implied.

## T001 — Technology and provenance spike

Prove the candidate runtime/CLI/distribution choices in a small disposable prototype; record decision.

- Requirements: REQ-PORT-001, REQ-CLI-001
- Dependencies: None
- Risk: low
- Write scope: docs/decisions/**, fixtures/spike/**
- Checks: doc-review

Acceptance:
- T001-AC-01: ADR and license review rationale recorded. (manual)
- T001-AC-02: A grim-prefixed prototype launches and reports its environment without claiming production compatibility. (manual)

## T002 — Scaffold and diagnose a project

Deliver local grim-init, grim-status and grim-doctor vertical slice with safe default config and validation.

- Requirements: REQ-CORE-001, REQ-CORE-002, REQ-CORE-008, REQ-CLI-001, REQ-CLI-002, REQ-SEC-001
- Dependencies: T001
- Risk: medium
- Write scope: packages/cli/**, packages/core/**, templates/**, tests/scaffold/**, schemas/**
- Checks: unit, contract

Acceptance:
- T002-AC-01: Repeat init preserves content and dry-run writes nothing. (automated)
- T002-AC-02: Invalid root/path/schema are rejected; JSON output and exit codes conform. (automated)

## T003 — Validate a complete draft change

Implement change load, delta grammar, requirement inventory, structured graph, generated view and deterministic digest.

- Requirements: REQ-CORE-003, REQ-CORE-004, REQ-CORE-005, REQ-CORE-006
- Dependencies: T002
- Risk: medium
- Write scope: packages/core/**, packages/cli/**, schemas/**, tests/artifacts/**
- Checks: unit, contract

Acceptance:
- T003-AC-01: Valid fixture has deterministic digest and topological task order. (automated)
- T003-AC-02: Malformed delta, duplicate IDs, cycles, unknown refs and overlapping unordered write scopes fail. (automated)

## T004 — Install and exercise draft workflow skills

Deliver composable grim-prefixed skill templates and installation/update manifest.

- Requirements: REQ-CLI-003, REQ-KNOW-002, REQ-KNOW-003, REQ-CORE-003
- Dependencies: T003
- Risk: medium
- Write scope: skills/**, templates/**, packages/cli/**, packages/core/**, tests/skills/**
- Checks: unit, contract

Acceptance:
- T004-AC-01: Skill install detects collisions and preserves unrelated files. (automated)
- T004-AC-02: Greenfield and brownfield sample draft follows documented contracts and labels evidence gaps. (automated)

## T005 — Gate a mission with approved scope

Bind local approval to validated digest, commit, required check policy, human decision and risk.

- Requirements: REQ-GOV-001, REQ-GOV-002, REQ-GOV-004, REQ-CORE-006, REQ-SEC-001
- Dependencies: T004
- Risk: high
- Write scope: packages/core/**, packages/cli/**, tests/policy/**
- Checks: unit, contract

Acceptance:
- T005-AC-01: Missing approval, stale bytes or critical risk blocks execution. (automated)
- T005-AC-02: Untrusted records cannot grant authority; local review limitations are documented. (automated)

## T006 — Start bounded isolated local execution

Create a mission manifest and local worktree; use fake runtime, then adapter feasibility.

- Requirements: REQ-EXEC-001, REQ-EXEC-002, REQ-EXEC-003, REQ-PORT-001, REQ-SEC-001
- Dependencies: T005
- Risk: high
- Write scope: packages/git/**, packages/runtime-codex/**, packages/cli/**, packages/core/**, tests/runtime/**
- Checks: unit, contract

Acceptance:
- T006-AC-01: Approved base remains unchanged; task writes isolated to worktree. (automated)
- T006-AC-02: Timeout, unconfigured runtime, unsafe path and blocked approval are handled explicitly. (automated)

## T007 — Generate independent verification evidence

Execute reviewed check registry and scope diff; map acceptance and separate human review.

- Requirements: REQ-QA-001, REQ-QA-002, REQ-QA-003
- Dependencies: T006
- Risk: high
- Write scope: packages/core/**, packages/cli/**, tests/verification/**
- Checks: unit, contract

Acceptance:
- T007-AC-01: Required failed/not-run checks block ready state. (automated)
- T007-AC-02: Receipt binds exact reviewed ref; outside-scope changes and missing evidence are rejected. (automated)

## T008 — Reconcile a verified change into spec archive

Compute and apply archive plan only for accepted scope with baseline conflict checks.

- Requirements: REQ-CORE-007, REQ-KNOW-001
- Dependencies: T007
- Risk: high
- Write scope: packages/core/**, packages/cli/**, tests/archive/**
- Checks: unit, contract

Acceptance:
- T008-AC-01: Dry-run archive is nonmutating and conflict causes no partial updates. (automated)
- T008-AC-02: Accepted delta updates correct capability and preserves unrelated requirements/history. (automated)

## T009 — Verify end-to-end local golden workflow

Run synthetic greenfield/brownfield, invalid, stale and safe failure flows in CI.

- Requirements: REQ-CORE-001, REQ-CORE-003, REQ-GOV-001, REQ-EXEC-001, REQ-QA-001, REQ-KNOW-001, REQ-CLI-001, REQ-CLI-002, REQ-PORT-001
- Dependencies: T008
- Risk: medium
- Write scope: fixtures/**, tests/e2e/**, .github/workflows/**
- Checks: golden, contract

Acceptance:
- T009-AC-01: Golden workflow completes from draft to reviewed archive; negative policy tests pass. (automated)
- T009-AC-02: Package public commands and skill IDs match grim-*; no live integration assumed. (automated)

## T010 — Review release readiness and runtime compatibility

Confirm chosen stack and actual Codex adapter through authorized disposable smoke, document limits and prepare release candidate.

- Requirements: REQ-EXEC-003, REQ-CLI-001, REQ-CLI-003, REQ-PORT-001
- Dependencies: T009
- Risk: medium
- Write scope: docs/**, README.md, package.json, packages/cli/**
- Checks: doc-review, golden, runtime-smoke

Acceptance:
- T010-AC-01: Owner-reviewed release notes distinguish mock and real runtime results. (manual)
- T010-AC-02: If actual Codex smoke is blocked, report blocker and do not claim compatibility. (manual)

