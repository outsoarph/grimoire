# 08 — Reference framework audit and adoption decisions

**Status:** Consolidated evidence from the static audit performed 2026-12-19. No execution score exists for these frameworks from that audit. The full repository/tree metadata and pinned source evidence are in references/benchmark/repository-audit.json.

## Source mapping

| Upstream repository | What source audit established | Pattern to adapt in Grimoire | Do not assume |
|---|---|---|---|
| Fission-AI/OpenSpec | Change schema, per-capability deltas, archive/verification, living specs | Current baseline vs proposed deltas; archive and spec validation | Running OpenSpec automatically supplies a hosted queue or governance model |
| github/spec-kit | Constitution and task templates, convergence, Codex integration/workflow dispatch | Ratifiable policy, step/gate interfaces, convergence and extensibility | All features must use heavyweight phases |
| obra/superpowers | Explicit TDD, fresh subagents, verification evidence and isolated worktrees | Test-first guidance, independent review, scope and fresh verification | Skill prose enforces safety without sandbox/CI |
| open-gsd/gsd-core | Current GSD successor, phase plans/state, fresh context and autonomous workflow | Persisted context pointers, dependency waves, resume/recovery, constrained autonomy | Runtime cost, speed or long-duration success guaranteed |
| bmad-code-org/BMAD-METHOD | Product/role workflows, tickets, autonomous build skill; separate loop project described | Adaptive workflow depth, specialist roles and handoffs | All roles always needed or v0.1 needs full orchestrator |
| mattpocock/skills | Vertical issue slices, native GitHub deps, tracker choices, task graph, integration branch and worktrees | Thin work items, dependency edges, triage and frontend-to-backend demonstrable slices | GitHub issue must store the canonical spec; Grimoire keeps it in Git |
| buildermethods/agent-os | Discover/inject standards and spec shaping | Reusable organizational and repo-specific standards, targeted context | Every command has Codex-native integration |

## Pinned source references

- OpenSpec: [workflow schema](https://github.com/Fission-AI/OpenSpec/blob/3a369962f6b0345c59a553a38c7d1fe4ffe85aa0/schemas/spec-driven/schema.yaml), [archive skill](https://github.com/Fission-AI/OpenSpec/blob/3a369962f6b0345c59a553a38c7d1fe4ffe85aa0/skills/openspec-archive-change/SKILL.md)
- Spec Kit: [Codex integration](https://github.com/github/spec-kit/blob/ef49c03881f773da55019f50bc41156a6334ec43/docs/integrations/codex.md), [constitution template](https://github.com/github/spec-kit/blob/ef49c03881f773da55019f50bc41156a6334ec43/templates/constitution-template.md), [convergence](https://github.com/github/spec-kit/blob/ef49c03881f773da55019f50bc41156a6334ec43/templates/commands/converge.md)
- Superpowers: [TDD](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/test-driven-development/SKILL.md), [verification](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/verification-before-completion/SKILL.md)
- GSD Core: [autonomous workflow](https://github.com/open-gsd/gsd-core/blob/db7e1eeb4cd2fbd128792761b96345d8ed91af92/skills/gsd-autonomous/SKILL.md), [context engineering](https://github.com/open-gsd/gsd-core/blob/db7e1eeb4cd2fbd128792761b96345d8ed91af92/docs/explanation/context-engineering.md)
- BMAD: [autonomous build](https://github.com/bmad-code-org/BMAD-METHOD/blob/466d3822ba28eeff215d08a52500b2aa4df06cf3/skills/method/bmad-build-auto/SKILL.md), [ticket template](https://github.com/bmad-code-org/BMAD-METHOD/blob/466d3822ba28eeff215d08a52500b2aa4df06cf3/skills/method/bmad-agent-po/assets/ticket-template.md)
- Matt Pocock: [GitHub tracker](https://github.com/mattpocock/skills/blob/349eb107553f051004ac8fb48323ba4e0e804193/skills/engineering/setup-matt-pocock-skills/issue-tracker-github.md), [task graph](https://github.com/mattpocock/skills/blob/349eb107553f051004ac8fb48323ba4e0e804193/skills/engineering/implement-spec/SKILL.md), [vertical tasks](https://github.com/mattpocock/skills/blob/349eb107553f051004ac8fb48323ba4e0e804193/skills/engineering/to-tickets/SKILL.md)
- Agent OS: [discover standards](https://github.com/buildermethods/agent-os/blob/e892e61d322759165e7d9173e92c1010406c9f4d/commands/agent-os/discover-standards.md), [inject standards](https://github.com/buildermethods/agent-os/blob/e892e61d322759165e7d9173e92c1010406c9f4d/commands/agent-os/inject-standards.md)

The original GSD repository was archived and its README directs readers to Open GSD Core. Use the active project for future evaluation. GSD Core was inspected at the default next branch pinned commit.

## Proposed capability composition

[ADR-0004](decisions/ADR-0004-skill-composition.md) maps the nine existing Grimoire skills to exact pinned upstream paths and describes a future reviewed invocation boundary. These references remain static evidence, not installed or licensed dependencies. No new runtime benchmark or compatibility claim is made.

## Licensing and provenance

Study and independently implement patterns; do not blindly merge repositories or mechanically rename upstream skills. If actual source, templates, or documentation are adapted, verify the exact license and notices at the pinned commit, confirm compatibility with intended commercial distribution, preserve attribution/license notices and record provenance. A readme badge or GitHub metadata is not full license review. Grimoire has selected Apache-2.0. This reference audit does not certify upstream license compatibility. Review each actual dependency or reused asset before incorporation.

## Benchmark caveat

The initial audit did not execute the compared frameworks because of environment constraints. The synthetic Python benchmark harness was validated: baseline 3/3 existing and 4/10 new checks; a temporary reference implementation 3/3 and 10/10. A mock CLI smoke checked receipt flow, not real Codex. Neither reference result is a framework score. The design mapping above uses documented/inspected capability fit; full performance comparison remains pending.
