# Capability delta: support/intake

## ADDED Requirements

### REQ-INTAKE-001 — Idempotent per-tenant ingestion

A duplicate delivery with the same tenant, normalized channel and trimmed event identifier MUST return the original ticket without creating another.

- **Scenario S-001:** Given an existing ticket, when the same event arrives again, then its ID and original subject are returned and ticket count is unchanged.
- **Scenario S-002:** Given two tenants or two distinct channels, when an equal external event identifier is received, then the deliveries remain independent.

### REQ-INTAKE-002 — Validation and normalization

Input MUST accept only supported channels and nonempty string event IDs; normalize surrounding whitespace and channel case without losing identifier case.

- **Scenario S-003:** Given valid mixed-case channel and padded ID, when created, then the channel is canonical and ID trimmed.
- **Scenario S-004:** Given an invalid channel or empty/untyped ID, when created, then reject without mutating ticket state or ID sequence.
