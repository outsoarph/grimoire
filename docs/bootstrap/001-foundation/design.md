# Foundation design draft

Use minimal modules implementing inward-facing core contracts from docs/02-architecture.md. Deliver in vertical increments: scaffold/diagnostics first, then a validated change from artifacts to graph, a gate plus local execution proof, and archive. Files/schemas are versioned. Keep Git and runtime behind testable ports. Build fake adapters before external Codex smoke. Select TypeScript/Node after Phase 0 spike; update design/ADR if another stack wins.

No provider-specific state in core. Avoid partial writes: validate planned filesystem changes, stage changes in controlled worktree, use atomic writes/journal where appropriate, and leave original files on conflict. Test path traversal, stale refs and unsafe approvals. Default no network or privileged credentials.
