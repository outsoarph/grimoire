# Grimoire repository agent instructions (draft)

This repository defines and eventually implements Outsoar Grimoire. Read README.md, CONSTITUTION.md, docs/03-technical-specification.md and docs/04-command-registry.md before engineering changes. Consult relevant ADRs and workflow requirements. Distinguish proposed requirements from shipped behavior.

- Public CLI executables, skill names, and framework-owned invoked commands MUST start with `grim-`. Runtime adapters may invoke their native tools internally; never expose competing public command names.
- Interpret a user goal through approved artifacts. Inspect the actual repository and tests before proposing implementation details. Ask when ambiguity affects requirements or safety.
- In greenfield work, establish ratified constitution and requirements first. In brownfield work, map architecture and current behavior and mark unknowns, then draft deltas.
- Use Git-native canonical specs, versioned changes, stable requirement IDs and task dependency graphs. Never duplicate canonical definitions in work trackers.
- Follow Constitution G-01 through G-09. Use isolated branches/worktrees, test-first discipline when practical, minimal scope, and fresh verification evidence.
- No uncontrolled network operations, secrets in artifacts, production deployments, force-pushes, silent merges, or issue creation unless the user authorizes the relevant side effects. A draft spec is not implementation approval.
- If asked to implement, verify approval, pinned base, budget and scope; halt if stale or blocked. For ordinary draft planning, do not pretend approval exists.
- Never report a passing test, completed task, successful benchmark, installed framework, or remote change without evidence. Distinguish static audit, simulated smoke test, and real runtime execution.
- Prefer original interfaces and implementation. If adapting third-party code or text, review the exact pinned license and comply with attribution and notice obligations before use.
- Keep runtime/provider details behind adapters. Add contract and regression tests. Record ADRs for material decisions and maintain the command registry and artifact schemas together.
