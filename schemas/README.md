# Draft JSON contracts, schema version 1

Schemas use JSON Schema Draft 2020-12. IDs under schemas.example.invalid are documentation-only placeholders and are not hosted endpoints. Validate locally against the bundled files.

- change.schema.json — change manifest
- task-graph.schema.json — canonical task graph
- config.schema.json — consumer configuration and trusted check definitions
- label-catalog.schema.json — project-local Grimoire label catalog and repository overrides
- mission.schema.json — pinned runtime request
- approval.schema.json — approval evidence record (local versus protected review)
- evidence.schema.json — redacted verification manifest

Schema validation is necessary but insufficient. Deterministic semantic validation MUST resolve repository refs, artifact digest, trusted authority, requirement/scenario refs, ID uniqueness, graph cycles, bounded path patterns/overlap, policy, deadline, and evidence freshness. A well-formed approval record is not proof of approval. Illustrative schema examples are not real credentials, commits or verified state.

Use change/schema migration versions; don't silently accept unknown contract fields or major versions. Schemas remain draft until approved in repository.

- capability-binding.schema.json — closed version-1 capability binding declaration, not an activation or authority grant. The core validator accepts complete raw bytes and an independently reviewed local evidence snapshot; it performs deterministic parsing, exact identity, closure, mode/permission and evidence checks. Only `VALIDATED_DRAFT` means every declaration-review obligation was established. It never acquires, invokes, activates, delegates, writes canonical artifacts or grants permissions. Missing or conflicting evidence blocks validation. Raw input must be captured with a 262,144-byte ceiling (detect one extra byte or signal an incomplete capture); the validator rejects oversized input and does not hash incomplete captures. Exact original bytes are never normalized. Evidence is a bounded, read-only caller-supplied attestation projection, not proof of operational trust; its verified claims require independent review of the exact scope and references. No live pilot declaration or upstream artifact is included.

### Capability authority (PC-03 candidate)

The capability-authorization and capability-authority-decision v1 schemas describe closed grant and decision records. The core validator also checks strict original record bytes, exact identity, typed logical request/state/evidence/fence shapes, semantic invariants and independently reviewed scope, ancestry, lifecycle, budget and fencing evidence. A schema-valid record or digest alone does not grant authority. The trust port remains a caller-supplied independent boundary, exercised solely by synthetic fixtures; no provider, storage, actual grant or invocation is configured.

The supervised synthetic boundary compares the current state, exact persisted decision/evidence, request, restriction snapshot, deadline and cumulative budget observation in one protected bookkeeping/reservation operation. A successful receipt describes that operation only; it is not permission for a later effect. No real budget engine or authority provider is selected.
