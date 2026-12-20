---
name: grim-design
description: Draft a minimal architecture and contract design grounded in the repository's actual implementation and reviewed decisions.
---

# grim-design

Design only the behavior and scope in the proposal and requirements.

## Method

1. Inspect the actual affected modules, callers, tests and relevant ADRs. Label proposed architecture separately from shipped structure.
2. Trace data and call boundaries. Keep provider and runtime details behind existing adapters; do not invent an abstraction without a requirement.
3. Describe behavior, data/contracts, failure cases, security and path handling, compatibility, migration and rollback where relevant.
4. Compare realistic options and record tradeoffs. Raise unresolved choices through `grim-clarify`.
5. Identify observability and evidence needed to prove acceptance. Do not declare design approval.

## Output: `design.md`

Include current architecture and evidence, proposed behavior, interfaces/data, error handling, security/privacy impact, compatibility or migration, rollback, alternatives, risks, verification evidence and open decisions. Reference exact paths/symbols and relevant ADR IDs. Keep the design proportional to the change.
