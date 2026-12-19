# Proposed first change — Grimoire local foundation

**Revision 2 · Awaiting owner-reviewed approval.** Change ID: `chg-0bc4519c-198d-4cc9-b12d-fc49db98dbe5`. Base and scope are bound by [change.json](change.json). This is a proposed engineering baseline, not shipped functionality or permission to execute agents.

## Objective

Ship a verified local-first Grimoire v0.1 foundation: deterministic artifacts and graph, repeatable grim-* command contracts, composable skill workflow, local approval gates, isolated bounded local Codex-compatible execution, evidence and archive. Focus on one golden workflow before GitHub/worker service. See the explicitly empty [greenfield baseline](baseline.md) and capability deltas in `specs/`.

## In scope

- T001 technology/distribution, provenance, trusted-check registry and bootstrap CI spike. TypeScript/Node.js is the candidate, not a final choice; evaluate Python and record the evidence-based decision. The maintainer reviews and activates the verified required check before T002.
- Core schema validation, project scaffold, change and living-spec inventory, delta/digest/task graph, and grim-* skills.
- Local approval gates, isolated pinned worktrees and bounded fake-first runtime; independent verification, archive planning and golden fixture.
- Documentation, package build/release readiness, tests and review of configured actual Codex support. Publishing tags or packages is separate authorization.

## Out of scope

Persistent cloud controller, GitHub remote automation, multiple runtime adapters, dashboard, paid hosted product, cross-repo stores, real production access and auto-merge/deploy. No remote automation is implied by human-authored GitHub tracking issues.

## Acceptance and gates

- Cover all 25 v0.1 requirement IDs with observable ADDED scenarios and traceable accepted task checks in the canonical [task graph](tasks.json).
- Approved architecture decisions relevant to each task, verified baseline CI before core implementation, and explicit task-level authorization at the reviewed scope/digest/base. No dispatch from an issue or approval label alone.
- End-to-end golden fixture with positive and negative checks, independently verified receipts at the evaluated ref, human acceptance and atomic living-spec reconciliation. All owned commands/skills start grim-.
- Real Codex compatibility requires a supported/configured successful authorized smoke; blocked/skipped mandatory checks remain blockers. If a release claim must change, review a revised scope before release.

## Risks / unresolved decisions

Constitution v0.1.0 is ratified; scoped technical decisions, CLI/platform choice, check implementations and approval authority for each high-risk task still require review. Apache-2.0 is selected; external dependency provenance must be reviewed. No current runtime capability or budget is assumed. Early framework bootstrapping is human-governed via protected pull requests and evidence; after T005/T006 validation, use the implemented local gate only for appropriately scoped missions. Do not dispatch tasks until their scope, base, approved digest, checks, prerequisites, human authorization and budget are valid.
