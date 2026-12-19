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
