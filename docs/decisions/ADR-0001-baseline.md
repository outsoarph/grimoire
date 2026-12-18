# Architecture decision register — initial baseline

All decisions are proposed and require owner review. The GitHub organization, build-in-public direction and grim-* prefix are owner-stated; other architecture decisions remain recommendations. Each may become its own ADR after ratification.

| ID | Proposed decision | Alternatives and rationale | Revisit trigger |
|---|---|---|---|
| ADR-001 | Git owns canonical specs and definitions; tracker owns work status | Issue-only truth is less portable and can drift from code; duplicating full specs leads to conflicts | Evidence of unmet cross-repo requirements |
| ADR-002 | Living capability specs + isolated change deltas and archive | Feature-only snapshots don't clearly represent current behavior; full spec copy per feature is noisy | Delta grammar or conflict handling fails golden tests |
| ADR-003 | Canonical tasks.json with generated tasks.md review view | Markdown-only task parsing ambiguous; dual edited graphs unsafe | Users need another format; preserve one canonical format |
| ADR-004 | Separate public grim-<verb> entries and matching skill identifiers | Single umbrella command simpler distribution but violates requested naming convention; wrappers can share same core | Owner changes convention |
| ADR-005 | Deterministic core plus skill/runtimes/providers behind ports; Codex first | Prompt-only brittle; embedding every vendor framework introduces overlap/dependency risk | Contract overhead exceeds usefulness; keep APIs small |
| ADR-006 | TypeScript/Node candidate CLI, subject to technology spike | Python also suitable; Node TS ecosystem, static type/JSON contracts and executable packaging attractive | Spike establishes dependency, distribution or platform blocker |
| ADR-007 | Single-worker/local-first MVP, GitHub integration next, durable orchestration later | Building controller first expensive; no queue correctness before core contracts | Real user demand and passing core/integration gates |
| ADR-008 | Approval digest + reviewed base/commit; team authority enforced by protected provider | Label-only or local record insufficient; avoids stale scope | Verified workflow friction; adjust without weakening policy |
| ADR-009 | Human acceptance and protected merge; archive prepared with final integration | Auto-merge/deploy increases impact; separate later archive can drift | Explicit governance redesign and evidence |
| ADR-010 | Themed vocabulary as optional aliases, plain API and original assets | Franchise-specific internals reduce portability and may introduce creative/IP dependencies | Product brand review |
| ADR-011 | No mandatory framework database or SaaS backend until orchestrator | Git and local state sufficient for deterministic core; later leases need transaction store | Multi-worker crash/idempotency requirements |
| ADR-012 | Original implementation and provenance audit before upstream reuse | Forking several overlapping frameworks raises integration, maintenance and license obligations | Specific reusable dependency proves value and license compatibility |
| ADR-013 | GitHub and Codex are first adapters, not foundational dependencies | Hard-coding providers blocks GitLab/local/other runtime adoption | Alternative provider requirement validates interface |
| ADR-014 | Build in public under outsoarph/grimoire (public repository confirmed); redact private context | A public development record invites feedback and review; public source does not itself select a license or authorize disclosure | Revisit publication boundary if new data classes or distribution models arise |

## Open owner decisions

- Review actual third-party dependencies and attribution before incorporating any external source. Apache-2.0 and the sanitized initial publication have been approved by the owner on 2026-12-19.
- Confirm initial target platforms and node/python decision after spike.
- Choose risk/approval roles and budget limits per project. Do not set real spending or deployment limits based on guesses.
- Confirm branding terminology and scope. API remains plain engineering language by default.
- Select pilot repository and exact Codex runtime/permission model; whether to integrate GitHub in v0.2 or defer.
- Approve v0.1 scope prior to implementation. Do not assume these ADRs are already accepted.
