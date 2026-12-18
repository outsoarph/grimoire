# 07 — Development roadmap and validation plan

**Status:** proposed phased plan, not a delivery commitment. Each release is gated by measurable evidence; no dates promised.

## Phase 0 — Decision and prototype

Deliverables:
- Ratify constitution, artifact schemas, task DAG, authority model, command contract.
- Establish a reviewed public baseline and adopt contribution and security reporting policies; verify repository-level protection and private reporting before implementation. Apache-2.0 has been selected.
- Review licensing and create attribution ledger for any actual reuse; prefer original implementation from described patterns.
- Spike CLI and distribution technology (TypeScript/Node vs Python), skill install conventions, local fake runtime and available Codex integration. Pin actual versions.
- Run standalone task benchmark on configured machine; confirm baseline and evaluator, verify candidate installation/behavior; do not copy score from repo popularity.

Exit: reviewed ADRs, working CLI prototype with grim-prefixed entry point, fixture validation, no unresolved architectural/security blockers.

## v0.1 — Local-first SDD core (MVP)

| Epic | Scope | Exit evidence |
|---|---|---|
| Foundation | CLI, JSON schemas, config/scaffold, Git detection, safe writes | Idempotent init, schema and dry-run tests |
| Spec engine | Change inventory, stable IDs, Markdown delta grammar, task graph and generated view | Valid and invalid fixtures; deterministic digest; conflict tests |
| Skills | Explore, propose, specify, clarify, design, plan, tasks, verification and review | Skill manifest/installation collision tests; golden workflow |
| Governance | Ratified policy, approval binding, local gate, scope and path safety | Reject stale/invalid/unauthorized mission |
| Local execution | Worktree isolation, bounded mission brief and Codex adapter (fake-first) | Pinned ref, no original workspace mutation, failure handling, optional real smoke |
| Verification and archive | Required checks, redacted receipts, acceptance and final delta apply | Before/after fixture verifies no unrelated changes, regressions, archive conflict stop |

Release gate: end-to-end local golden fixture and tests in CI; reviewed architecture and security; every public entry and skill starts grim-. A configured real-runtime smoke is required before claiming real Codex compatibility.

## v0.2 — GitHub + cloud integration

- Local and GitHub work-provider adapters; provider capability probe.
- Import product requests, create approved thin work items, map IDs and deps, reconcile without dual truth.
- Trusted team gate based on protected-reviewed spec commit/PR; verify exact approval digest.
- Prepare PRs and record remote run/PR IDs. Integrate with configured Codex cloud or CI execution only where supported. No required auto-merge.
- Contract tests for duplicate publish, uncertain API response, inaccessible repo, unsupported dependency, rate-limit/backoff, changed refs, unauthorized writes.

Release gate: golden issue-to-draft-PR test in disposable repository under least privileges; protected human merge and independent checks. Provider limitations documented. No continuous queue promise.

## v0.3 — Asynchronous autonomous worker

- Persistent transactional queue, unique work keys, attempts and fencing leases.
- Eligibility scheduler and dependency waves; concurrency/disjoint write scopes; retry/backoff/deadline/cancel/recovery.
- Audit events, budget guard, adapter capability negotiation, manual escalation and notifications.
- Optional per-PR preview deployment contract (external infrastructure).
- Trial overnight workflow; test crash between remote write and receipt, expired lease, stale work, partial outage, timeout and no-ready-job scenario.

Release gate: multiple real approved tasks processed in controlled overnight pilot; no duplicate active valid writers, no unauthorized merge/deploy, evidence and blocked outcomes reviewable. Benchmark human acceptance/rework and cost; do not claim fixed completion performance across all tasks.

## v0.4+ — Extensibility and commercialization candidates

- More provider and agent runtime adapters when demand justified.
- Organizational presets for Laravel/Vue, Laravel Livewire/Flux UI, WordPress and other ecosystems; test actual user fit.
- Reusable skill packs, policy bundles, dashboard, observability, project-wide dependency graphs and optional hosted control plane.
- Optional external work intake integrations; retain Git responsibility boundary and privacy constraints.
- Cross-repo specification stores only after clear ownership/versioning design and evidence.

## Benchmark protocol

Prior audit recorded repository shapes and selected source files, not implementation performance. The bundled reference harness compares a plain Codex baseline plus framework candidates on a synthetic tenant-safe ticket intake change. Validate all candidates with pinned versions under separate clean workspaces/profiles, same model and effort, same prompt/approval boundaries, same acceptance tests and budget. Record setup failures separately from coding outcomes. Run at least three repetitions per candidate, randomize order, report median/range, compare blind human review time and acceptance verdict. Repeat on real isolated projects with permission and sanitized fixtures.

Suggested tasks:
1. Greenfield feature with initial specification and architecture.
2. Brownfield omni-channel idempotency preserving tenant authorization.
3. Regression bug fix.
4. Expand-contract schema migration.
5. Refactoring with preserved external behavior.
6. Multiple independent/dependent tasks with asynchronous queue and PR evaluation.

Primary metric: **human-accepted, verified changes per unit of human effort**. Secondary: independent acceptance pass rate, regressions, rework, time, tokens/cost (if available), intervention count, spec drift, artifact overhead, security findings, completion/timeout, and setup reliability.

Avoid comparing frameworks with inconsistent approval prompts, model settings or installed global skills. Separate static capability assessment, mock smoke, and real runtime measurements; publish uncertainty and failures.

## First development milestone

Use the proposed change in docs/bootstrap/001-foundation as the starting draft. Review scope, choose technology via Phase 0 spike, approve before code. Then establish actual repository artifacts and generate issues from validated approved tasks. Do not create speculative implementation issues for every later roadmap feature.
