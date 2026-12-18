# Proposed change — idempotent intake

**State:** unapproved example only.

Repeated webhook events must not create duplicate support tickets. Preserve tenant isolation and original ticket content.

- In scope: canonical channel, validated external identifier, key-based deduplication, first-ticket subject, tenant-aware get/list and regression evidence.
- Out of scope: cross-tenant merges, new channels, production migration, third-party network calls and billing.
- Risk: high (tenant isolation). Human technical/security approval needed.
