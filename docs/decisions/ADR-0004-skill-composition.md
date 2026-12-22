# ADR-0004 — Composable skill capability bindings

**Proposed update.** [ADR-0005](ADR-0005-integrated-default.md) reviews the pinned sources and makes integrated execution the proposed default with standalone fallback.

[ADR-0006](ADR-0006-supervised-implementation.md) proposes supervised implementation separately from the original nine binding owners.
**Status:** Phase A scope ratified by the owner on 2026-12-22 for a dedicated review PR; integration remains subject to protected human review. The future binding contract is proposed and Phases B–D are explicitly deferred.
**Tracking issue:** [#28](https://github.com/outsoarph/grimoire/issues/28).
**Baseline:** `31178d8a967ba1f21b3bb8242dc421e21a8a3890`; T004 closed.
**Decision:** Extend the existing portable Grimoire skills through optional, reviewed upstream capability bindings rather than wholesale bundling, prompt copying, or exposing competing public command names.

## Rationale and scope

Preserve G-01 through G-09, the nine current skill identifiers, artifact contracts, deterministic core, existing installer and local-first release boundary. Upstream behavior may contribute draft candidates and evidence suggestions; it cannot determine canonical state, confer authorization, grant checks, or perform unapproved side effects. The original standalone method remains usable offline. The current revision documents candidate bindings only, and does not configure or implement any upstream invocation, package dependency, runtime, or new skill.

## Candidate binding map

| Public skill | Pinned upstream reference | Normalization and safety boundary |
|---|---|---|
| `grim-explore` | [Research and source-backed findings](https://github.com/mattpocock/skills/blob/349eb107553f051004ac8fb48323ba4e0e804193/skills/engineering/research/SKILL.md); [Select applicable repository standards](https://github.com/buildermethods/agent-os/blob/e892e61d322759165e7d9173e92c1010406c9f4d/commands/agent-os/inject-standards.md) | Accept evidence pointers, affected capabilities and candidate standards only. Do not write product files, spawn a background agent, install standards, or request network access as a consequence of delegation. |
| `grim-propose` | [Bounded change proposal](https://github.com/Fission-AI/OpenSpec/blob/3a369962f6b0345c59a553a38c7d1fe4ffe85aa0/skills/openspec-propose/SKILL.md) | Accept proposal content only; discard any additional design, spec or task drafts until their own steps. Never create a competing change identity or an OpenSpec store in the consumer repository. |
| `grim-specify` | [Capability specs and deltas](https://github.com/Fission-AI/OpenSpec/blob/3a369962f6b0345c59a553a38c7d1fe4ffe85aa0/schemas/spec-driven/schema.yaml); [Next-artifact workflow](https://github.com/Fission-AI/OpenSpec/blob/3a369962f6b0345c59a553a38c7d1fe4ffe85aa0/skills/openspec-continue-change/SKILL.md) | Accept behavioral requirement and scenario candidates only. Normalize to the Grimoire delta grammar, reconcile IDs with the complete catalog, and preserve the expected old requirement for modifications/removals. Do not create or sync an upstream spec store. |
| `grim-clarify` | [Focused requirements interrogation](https://github.com/mattpocock/skills/blob/349eb107553f051004ac8fb48323ba4e0e804193/skills/productivity/grilling/SKILL.md); [Ambiguity coverage and decision recording](https://github.com/github/spec-kit/blob/ef49c03881f773da55019f50bc41156a6334ec43/templates/commands/clarify.md) | Accept questions, why they matter and candidate changes to the decision log. Do not run upstream hooks, update unrelated artifacts, or convert unanswered questions into decisions. |
| `grim-design` | [Design artifact inputs and structure](https://github.com/Fission-AI/OpenSpec/blob/3a369962f6b0345c59a553a38c7d1fe4ffe85aa0/schemas/spec-driven/schema.yaml); [Architecture tradeoff evaluation](https://github.com/bmad-code-org/BMAD-METHOD/blob/466d3822ba28eeff215d08a52500b2aa4df06cf3/skills/method/bmad-agent-architect/SKILL.md) | Accept options, contracts, risks and migration evidence only. Do not import a foreign project state, let a persona decide material tradeoffs, or broaden product requirements. |
| `grim-plan` | [Phase order and verification checkpoints](https://github.com/open-gsd/gsd-core/blob/db7e1eeb4cd2fbd128792761b96345d8ed91af92/skills/gsd-plan-phase/SKILL.md); [Test-first implementation breakdown](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/writing-plans/SKILL.md) | Accept ordered planning candidates, checkpoints and verification links. Reject unregistered shell commands, execution hooks, unrelated write scopes and auto-execution handoffs. Keep plan output separate from authorization. |
| `grim-tasks` | [Vertical slices and dependency edges](https://github.com/mattpocock/skills/blob/349eb107553f051004ac8fb48323ba4e0e804193/skills/engineering/to-tickets/SKILL.md) | Accept candidate task descriptions and prerequisite edges only. Never publish tickets or alter a tracker during drafting, including from upstream defaults. Normalize accepted candidates to canonical tasks.json and validate the DAG. |
| `grim-verify` | [Fresh verification evidence](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/verification-before-completion/SKILL.md) | Accept evidence suggestions, not verification success. Only trusted, registered checks within explicit approval may run. Inspect results bound to the evaluated ref and scope; an upstream claim or receipt without trusted evidence is not a pass. |
| `grim-review` | [Context-bounded independent review](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/requesting-code-review/SKILL.md) | Accept structured findings, not approval. Only where an independently authorized reviewer and a compatible runtime already exist may delegation be requested; do not spawn a reviewer merely because the upstream instructions say to. Without independence, label the review as preliminary. |

The source paths are inspected candidate references (a command template or schema is not a callable skill). Native commands that create foreign state, publish issues, execute checks or dispatch agents cannot be called unchanged. Select and prove a narrower adapter capability before enabling it. References to future commands in the registry remain roadmap items; do not implement them as part of this amendment.

## Future binding contract (proposed, not implemented)

- A reviewed, versioned local binding declaration identifies the owning `grim-*` operation, upstream repository, immutable revision and exact artifact path, verified content digest, license/notice record, runtime capability and approved entrypoint, required/optional policy, allowed effects, input/output contract and budget. Do not equate a pinned link to an approved or available binding.
- Resolver checks exact version, digest, license review, policy, scope and runtime availability before invocation. No silent update, untrusted file discovery, implicit external fetch or self-installation. Use local/offline behavior by default. A changed pin or scope requires review.
- Adapter accepts only task-relevant and authorized inputs; executes only approved operations in a bounded workspace. Reject unexpected writes, network calls, external tracker effects, hidden hooks, recursive or uncontrolled delegation, and unauthorized check commands. No unreviewed upstream-specific state in the consumer repo.
- Normalize upstream outputs to the existing Grimoire artifact schema/grammar. Validate IDs, scenario and requirement traceability, write scopes, graph dependencies and check registry in deterministic core. Keep drafts unapproved; Git remains canonical, and approvals remain digest-bound human decisions.
- Record operation, binding/revision/digest, authorization context, start/end, status, effects, response validation and fallback/block reason without retaining sensitive/raw logs. Missing/failed/rejected required binding blocks; an optional one may use the original method only when policy permits and the fallback is disclosed. Invalid or partially applied effects must be reconciled before retry.

## Alternatives

1. Copy/rebrand upstream skills: rejected; maintenance duplication, incompatible assumptions and provenance risks.
2. Require installation of all seven frameworks: rejected; excessive dependencies, foreign state and loss of offline portability.
3. Keep original skills only: valid baseline and fallback, but cannot use reviewed upstream implementation directly. Recommended until a narrow binding can be tested.

## Implementation slices and acceptance gates

Only Slice A is ratified for this change. Slices B, C and D remain deferred and require separately scoped and ratified changes before any implementation.

| Slice | Scope | Acceptance |
|---|---|---|
| A | Refresh nine SKILL.md documents, README and proposed decision/contract references | Existing names, inputs and outputs retained; no dependency, runtime/CLI or permission changes; install and upgrade regression checks pass; user reviews exact diff. |
| B | Review one candidate binding, license/notice and exact capability; design resolver and schema | Review pins and content digest, allowed effects, host support, no silent fallback or external writes, explicit policy gates. |
| C | Implement one bounded adapter, using fake runtime and fixtures first | Missing/mismatched/unknown binding rejected; optional fallback recorded, required failure blocks, out-of-scope access denied; candidate output accepted only after core validation. |
| D | Run approved isolated real-runtime smoke and compare against standalone | Actual invocation and receipts observed at pinned revision, no unauthorized effects, valid canonical artifacts and unchanged human gate. Do not market upstream compatibility until demonstrated. |

Rollback: remove/deactivate the binding declaration, preserve a record, revert approved documentation changes via reviewed Git integration. The unchanged standalone methods remain available. No migration of task definitions or consumer state is required for Slice A. Later implementation requires separate change IDs, scoped plans, approval and tests. No completed T004 status is reopened, and no release/scheduling/dispatch/merge is authorized by this ADR.

## Subsequent decision — Phase B specification

Phase B's dependency and capability binding design contracts have been ratified by the owner. See the [Phase B specification](../10-phase-b-dependency-capability-contracts.md) and tracking issue [#30](https://github.com/outsoarph/grimoire/issues/30).

The original Phase A decisions and standalone Grimoire skill boundaries remain unchanged.

Phase B establishes specification contracts only. Phase C — resolver and adapter implementation — and Phase D — controlled runtime verification — remain deferred.

This specification does not authorize dependency acquisition, upstream invocation, implementation, distribution or release.


## Subsequent decision — Phase C specification

The owner approved Phase C specification r0.3.1 including PC-D01, PC-01–PC-07, PC-RR01–PC-RR06 and the PC-FR01–PC-FR03 corrections. See the [Phase C capability implementation contracts](../11-phase-c-capability-implementation-contracts.md) and tracking [#32](https://github.com/outsoarph/grimoire/issues/32). The preceding Phase A/B sections record their historical decisions; Phase B remains unchanged.

Phase C defines reusable capability infrastructure and one optional, advisory-only, context-only synthetic pilot for the existing grim-clarify skill. The native method remains independent of upstream availability. The exact 41-file implementation planning ceiling and ordered slices PC-01 → PC-03 → PC-02 → PC-04 → PC-05 → PC-06 → PC-07 are preserved; this separate three-file documentation scope neither extends that ceiling nor grants write authority. PC-01 [#33](https://github.com/outsoarph/grimoire/issues/33) remains execution-blocked pending protected documentation integration, separately reviewed native task graph and explicit execution authorization. PC-02–PC-07 remain pending.

This decision establishes specification contracts only. No dependency acquisition or installation, implementation, actual invocation, canonical mutation, distribution, release or merge is authorized. Phase D remains deferred. Existing protected checks and runtime-smoke/release gates remain unchanged.
