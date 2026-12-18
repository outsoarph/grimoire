# Proposed design

Resolve/validate input before changing state. Deduplication uses an explicit tuple (tenant, canonical channel, trimmed case-sensitive external ID). Return the existing ticket defensively. Preserve public behavior and verify cross-tenant invariants. This example is a synthetic in-memory implementation; no production schema, concurrency, or webhook infrastructure is specified.
