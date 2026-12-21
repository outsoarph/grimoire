# Proposed first change — Grimoire local foundation

**Revision 10 · T009 scope update authorized by the task owner on 2026-12-21.** Change ID: `chg-0bc4519c-198d-4cc9-b12d-fc49db98dbe5`. Base and scope are bound by [change.json](change.json). This is a proposed engineering baseline, not shipped functionality or permission to execute agents.

## Objective

Ship a verified local-first Grimoire v0.1 foundation: deterministic artifacts and graph, repeatable grim-* command contracts, composable skill workflow, local approval gates, isolated bounded local Codex-compatible execution, evidence and archive. Focus on one golden workflow before GitHub/worker service. See the explicitly empty [greenfield baseline](baseline.md) and capability deltas in `specs/`.

## In scope

- T001 technology/distribution, provenance, trusted-check registry and bootstrap CI spike. TypeScript/Node.js is the candidate, not a final choice; evaluate Python and record the evidence-based decision. T001 also defines the default project-local Grimoire label catalog, emoji-prefixed display names, repository override contract, and the future Zero-Blocker Ticket Contract. The maintainer reviews and activates the verified required check before T002.
- Core schema validation, project scaffold, change and living-spec inventory, delta/digest/task graph, synchronized package manifest and lockfile for public CLI commands, project-local default label catalog with an emoji-prefixed Grimoire preset and repository overrides, and grim-* skills. The overnight eligibility contract is documented for later GitHub/runtime integration. Issue tagging and provider-side label changes remain deferred.
- Local approval gates, isolated pinned worktrees and bounded fake-first runtime; independent verification with validated timestamps, exact Git base-path checks, and archive recovery bound to a locked project root and verified file snapshots. Stale-lock cleanup uses an exclusive acquisition fence and fails closed if that fence is stale.
- Documentation, package build/release readiness, tests and review of configured actual Codex support. Publishing tags or packages is separate authorization.

## Out of scope

Persistent cloud controller, GitHub remote automation, multiple runtime adapters, dashboard, paid hosted product, cross-repo stores, real production access and auto-merge/deploy. T002 creates local label configuration only. Creating or updating GitHub labels/issues and applying labels to issues are deferred to later GitHub work-management scope.

## Acceptance and gates

- Cover all 25 v0.1 requirement IDs with observable ADDED scenarios and traceable accepted task checks in the canonical [task graph](tasks.json).
- Approved architecture decisions relevant to each task, verified baseline CI before core implementation, and explicit task-level authorization at the reviewed scope/digest/base. No dispatch from an issue or approval label alone.
- End-to-end golden fixture with positive and negative checks, independently verified receipts at the evaluated ref, human acceptance and atomic living-spec reconciliation. All owned commands/skills start grim-.
- Real Codex compatibility requires a supported/configured successful authorized smoke; blocked/skipped mandatory checks remain blockers. If a release claim must change, review a revised scope before release.

## Risks / unresolved decisions

Constitution v0.1.0 is ratified; scoped technical decisions, CLI/platform choice, check implementations and approval authority for each high-risk task still require review. Apache-2.0 is selected; external dependency provenance must be reviewed. No current runtime capability or budget is assumed. Early framework bootstrapping is human-governed via protected pull requests and evidence; after T005/T006 validation, use the implemented local gate only for appropriately scoped missions. Do not dispatch tasks until their scope, base, approved digest, checks, prerequisites, human authorization and budget are valid.
