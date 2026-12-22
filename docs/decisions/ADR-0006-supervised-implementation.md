# ADR-0006 — Supervised implementation skill

Proposed for review with [#39](https://github.com/outsoarph/grimoire/issues/39). Extend the nine skills in [ADR-0004](ADR-0004-skill-composition.md)
with a standalone engineering procedure. The existing installer distributes its
[SKILL.md](../../skills/grim-implement/SKILL.md). No change to canonical schemas, Phase C binding inventory or runtime.
The host must enforce effects before work begins. Without a trusted journal,
resume is unavailable. `grim-cast` retains
mission preparation and isolation. Independent verification remains separate.

Design references from #39 informed the original skill instructions. No upstream
code, prompts, hooks or executable bindings are distributed.

- OpenSpec apply-change — artifact context and progress
- Superpowers executing-plans — plan inspection and blocker handling
- Spec Kit implement — prerequisite ordering
- Matt Pocock tdd — vertical behavior slices


## Relationship to [ADR-0005](ADR-0005-integrated-default.md)

The integrated default is a proposed preference for nine operations. This tenth
skill adds no executable bindings. Its three task selectors are independent of
provider preferences. Preserve the user's selection. Reference material alone
never counts as integrated execution.

For a future separately reviewed extension, request advisory contributions in
this order. OpenSpec identifies remaining work, Spec Kit suggests ordering,
Superpowers flags plan conflicts and TDD suggests behavior tests when relevant.
Grimoire validates each suggestion against the approved graph. Providers may
neither edit files nor authorize checks. Apply PB-IE-01 through PB-IE-04 before
rollout, including automatic use of ready authorized bindings in integrated mode,
preservation of valid partial results and separate permission for local fallback.
Report partial only when accepted executable contributions coexist with fallback.
Phase C's synthetic pilot remains unchanged.

The proposed Option C precedence refinement in ADR-0005 applies to these future
advisory contributions only within their separately reviewed and authorized
scope. It does not revise the native task selection, enforcement, registered
checks, journal, evidence or independent verification contracts. The current
template continues to prohibit upstream invocation; no new binding is declared.
