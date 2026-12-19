# Capability delta: core

**Revision 4 · ADDED**. Grimoire framework baseline is greenfield (no verified executable behavior). These requirements represent the proposed v0.1 foundation scope; reconcile accepted behavior into living specs only upon final integration. Requirement text retains the matching v0.1 rows of the [technical specification](../../../../03-technical-specification.md); scenarios clarify observable acceptance. The reviewed delta governs this change, not a shipped claim.

## ADDED Requirements

### REQ-CORE-001 — Foundation requirement

grim-init initializes selected greenfield/brownfield mode; rerun is idempotent, preserves user content, refuses overwriting conflicting artifacts; dry run changes nothing. It installs and validates the project-local Grimoire label catalog and repository overrides without remote provider calls.

- **Scenario S-001:** Given clean greenfield and existing brownfield repositories, when initialized in the selected mode, then only missing owned artifacts are created; rerun is idempotent.
- **Scenario S-002:** Given a conflicting existing file or a dry run, when initialization is requested, then report planned writes/conflict without overwriting content.
- **Scenario S-003:** Given a new project repository, when initialized, then install the versioned default label catalog at `.github/labels.json` with `zero-blockers`, `overnight-ready`, `needs-decision`, `blocked`, `security`, and `agent-failed`, without calling GitHub.
- **Scenario S-004:** Given a valid repository-customized label catalog, when initialization is repeated, then preserve its overrides, including Unicode or emoji names, and custom labels while validating stable built-in IDs and meanings.
- **Scenario S-005:** Given duplicate IDs or names, invalid color values, or a redefined built-in meaning, then reject the catalog with an actionable diagnostic and no write.
- **Scenario S-006:** Given emoji in a valid built-in or custom label name, when the catalog is read and written, then preserve the UTF-8 name and resolve the entry through its stable semantic ID.

### REQ-CORE-002 — Foundation requirement

Detect consumer root from current directory or --repo; resolve nested project paths, and reject unsafe paths and unsupported schemas. Local deterministic commands work offline.

- **Scenario S-001:** Given a nested working directory or explicit --repo, when locating a project, then resolve the correct root without a network call.
- **Scenario S-002:** Given an escaping path, unsupported schema or missing repository, when locating/loading, then fail with an actionable error and no write.

### REQ-CORE-003 — Foundation requirement

Generate proposal, delta, design, plan and task graph through skills plus deterministic validation. The framework MUST distinguish incomplete draft from approved scope.

- **Scenario S-001:** Given approved project policies and a requested change, when drafting artifacts, then produce versioned proposal, delta, design, plan and task graph with draft state.
- **Scenario S-002:** Given incomplete or inconsistent artifacts, when analyzing, then report blockers and never mark scope approved.

### REQ-CORE-004 — Foundation requirement

Inventory current specs by capability and requirement IDs; reject duplicate IDs, missing scenario references, malformed deltas or modifications/deletions of non-existent IDs.

- **Scenario S-001:** Given a baseline and valid delta, when validating, then inventory capability/requirement/scenario IDs deterministically.
- **Scenario S-002:** Given duplicate requirement IDs, missing scenario references, malformed delta or modification/removal of an absent ID, then reject.

### REQ-CORE-005 — Foundation requirement

Detect graph cycles, missing task deps, self-deps, missing acceptance refs, unsafe paths and unordered overlapping write scopes before approval.

- **Scenario S-001:** Given a valid graph, when analyzing, then produce deterministic prerequisite-first order.
- **Scenario S-002:** Given a missing/self dependency, cycle, missing acceptance reference, unsafe path or unordered overlap, then reject.

### REQ-CORE-006 — Foundation requirement

Produce a deterministic change digest over normative files and policy inputs; altering a bound file invalidates prior approval. Generated views/run metadata do not change the digest.

- **Scenario S-001:** Given identical normative content and policy, then repeat digest computation is identical.
- **Scenario S-002:** Given a changed bound file, prior approval becomes invalid; changing a generated task view or run metadata does not change the digest.

### REQ-CORE-007 — Foundation requirement

Dry-run archive validates evidence and expected base; archive delta application preserves unrelated requirements and produces an atomic Git-visible change. Conflicts block without partially updating files.

- **Scenario S-001:** Given accepted scope and expected baseline, then dry-run produces a nonmutating archive plan preserving unrelated requirements.
- **Scenario S-002:** Given conflict or invalid completion evidence, then archive blocks without partial updates.

### REQ-CORE-008 — Foundation requirement

grim-status and grim-doctor report artifact readiness, schema, missing dependencies, current directory, relevant runtime installation and blocked reason in machine-readable as well as human form.

- **Scenario S-001:** Given valid and invalid project/runtime configuration, then status/doctor report readiness, schema/root, dependencies and blockers in human and JSON formats.

