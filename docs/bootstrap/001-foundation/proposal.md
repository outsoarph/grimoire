# Proposed first change — Grimoire local foundation

**Draft, not approved.** Bootstrap change ID reserved for this draft: chg-0bc4519c-198d-4cc9-b12d-fc49db98dbe5; revision 1. A real change manifest must be initialized from an actual repository base commit before execution. Do not fabricate a base SHA or approval. The package's technical specification is intended future behavior, not living deployed specs.

## Objective

Ship a verified local-first Grimoire v0.1 foundation: deterministic artifacts and graph, repeatable grim-* command contracts, composable skill workflow, local approval gates, isolated bounded local Codex-compatible execution, evidence and archive. Focus on one golden workflow before GitHub/worker service.

## In scope

- Phase 0 CLI/distribution and runtime feasibility spike.
- Core schema validation, project scaffold, change and living-spec inventory, delta/digest/task graph.
- Skills/draft workflow, gate and safe workspace isolation.
- Verification/evidence, final archive and local golden fixture.
- Documentation, package build/release validation, test-first discipline.

## Out of scope

Persistent cloud controller, GitHub remote automation, multiple runtime adapters, dashboard, paid hosted product, cross-repo stores, real production access and auto-merge/deploy.

## Acceptance

- Satisfy v0.1 golden criteria in docs/03-technical-specification.md.
- Validate test fixtures and mock contracts; real Codex smoke only with supported/configured runtime before advertising compatibility.
- All commands prefixed grim-. No missing permission inferred.
- Pass owner review and approved release gates.

## Risks / unresolved decisions

Pending ratification of constitution and ADRs; distribution choice and dependency provenance review (Apache-2.0 selected); CLI platform spike; skill discovery and local runtime adapter compatibility. Do not dispatch implementation tasks until the change scope, base, and approval are valid.
