# Grimoire — Phase B: Dependency and Capability Contracts

**Revision:** Phase B consolidated specification r2.1 — PB-S01 owner-approved baseline (2026-12-22 Asia/Manila)

**Status:** PB-D01–PB-D08 and PB-S02–PB-S08 ratified by the owner on 2026-12-22; PB-S01 completed and corrected r2.1 approved for proposed documentation integration. Exact diff review, CI and protected Git integration remain separate gates.

## Proposed amendment for integrated execution

[ADR-0005](decisions/ADR-0005-integrated-default.md) proposes the following additions to r2.1 for review under #30. The ratification above covers the original text only. On adoption these rules govern execution preference across all nine skills. Existing security and evidence requirements take precedence.

| Requirement | Contract | Acceptance scenario |
|---|---|---|
| PB-IE-01 · PB-D08, PB-S07-D01 | Default new users to integrated execution. Preserve explicit choices on upgrade. Show local readiness, pins, required permissions and setup options. Keep standalone packaging and explicit acquisition. | A fresh offline install makes no network request. The user sees which capabilities need setup. An explicit standalone selection survives upgrade. |
| PB-IE-02 · PB-D03, PB-D05, PB-D06 | Resolve applicable contributions in ADR-0005 order. In integrated mode invoke each ready executable binding within its current grant without a second preference prompt. Optionality controls failure handling. Standalone skips optional calls. Required policy applies in both modes. | With a reviewed and authorized Grilling binding and an unresolved question, request candidate questions. With explicit standalone, make zero optional calls. A missing required capability blocks either mode. |
| PB-IE-03 · PB-D02–PB-D06 | Revalidate the declaration, dependency closure, license clearance, pin, runtime and authority before invocation. Only a known safe optional absence or recoverable failure permits separately authorized local work on the missing contribution. Preserve valid outputs. | Missing optional GSD can yield local sequencing followed by authorized Writing Plans. A digest mismatch, missing grant for an attempted operation or uncertain effects blocks the affected work. Cancellation or expiry stops continuation. |
| PB-IE-04 · PB-D07 | Report requested mode and actual outcome separately. For each contribution record applicability, provider and revision when known, attempt, evidence, accepted use, reason and remedy. Keep references distinct from executed contributions. | Accepted executable output with no fallback yields integrated. Mixed acceptance and fallback yields partial. No accepted executable output yields standalone with explicit choice or reason. A blocking gate overrides these outcomes. |

### Proposed methodology precedence clarification (Option C)

Within PB-IE-02, use the reviewed and authorized upstream methodology as primary only for its explicitly delegated contribution in integrated mode. Do not rerun a valid accepted contribution with native methodology merely because the latter differs. PB-IE-03 governs safe local completion of missing contributions; native constraints and canonical output contracts still apply. See ADR-0005's proposed precedence refinement. This is a proposed clarification of the integrated amendment, not a modification of the original ratified requirements, an expanded capability inventory or permission to acquire, activate or invoke dependencies.

### Original r2.1 provenance

**Approved source baseline:** r2.1 SHA-256 `ad103c55728cf0c33f21be6f8f2ae902b06b2f5455c43d3f86401c08bc01b9c0` (prior to editorial integration-status and formatting adjustments).

**Reference baseline:** Phase A merged through [PR #29](https://github.com/outsoarph/grimoire/pull/29); main commit `118d987a7a2d2efd8c22348d982129d2e0d3d5fa`; [ADR-0004](https://github.com/outsoarph/grimoire/blob/118d987a7a2d2efd8c22348d982129d2e0d3d5fa/docs/decisions/ADR-0004-skill-composition.md); Phase A tracking issue [#28](https://github.com/outsoarph/grimoire/issues/28).

**Tracking issue:** [#30 — Specify dependency and capability binding contracts](https://github.com/outsoarph/grimoire/issues/30).

**Authority:** Documentation-only PR scope authorized; protected integration remains subject to separate approval. No dependency acquisition/installation, runtime invocation, implementation, distribution, release or merge is authorized. Phases C and D remain deferred.

## 1. Purpose and scope

Grimoire consumes selected upstream capabilities through portable, reviewed, permission-bounded bindings while maintaining standalone operation, deterministic core contracts, Git-native engineering records and human governance. This specification preserves the original ratified Phase B decisions PB-D01 through PB-D08 and their requirements and scenarios, incorporates the ratified logical contracts PB-S02 through PB-S07, and includes the complete PB-S08 ratified verification crosswalk. The original architecture summary in section 4 is informative; later ratified logical contracts refine its conceptual boundaries. No implemented schemas, public APIs, trusted check registrations or runtime behavior are asserted. Section 8 contains supplemental decision, requirement and scenario wording; Appendix A contains the ratified traceability matrix.

Preserve Constitution G-01–G-09, existing nine public `grim-*` skill identifiers, artifact contracts, installer collision/upgrade behavior, local-first release boundary, and all current approval and verification gates. Phase A's protected merge and green post-merge CI establish the prior documentation baseline; they do not establish upstream or real Codex runtime integration. A separate scoped implementation change, exact authorization, independent review and verification will be required before Phase C. Phase D requires separate authorization and actual controlled runtime evidence.

## 2. Ratified decision register

| ID | Ratified outcome | Status |
|---|---|---|
| PB-D01 | First upstream pilot: `grim-clarify` → Matt Pocock's `grilling`. Consume bounded question-generation capability; human decisions and canonical artifacts remain controlled by Grimoire. | Ratified |
| PB-D02 | Option C: immutable Git revision pinning plus SHA-256 integrity, explicit dependency closure, reviewed upgrades. | Ratified |
| PB-D03 | Option C: policy-driven, optional by default, explicit required bindings and fail-closed security failures. PB-D01 pilot optional. | Ratified |
| PB-D04 | Option C: managed local-first immutable dependency resolution, explicit acquisition, deterministic lookup and revalidation. | Ratified |
| PB-D05 | Option C: bounded capability invocation via runtime-neutral adapter contracts. PB-D01 pilot advisory-only. | Ratified |
| PB-D06 | Option C: human-governed, policy-enforced delegated authority, logically distinct authorization gates and permission intersection. | Ratified |
| PB-D07 | Option C: Grimoire-owned canonical artifacts with attributable, validated upstream candidate contributions. | Ratified |
| PB-D08 | Option C: standalone distribution with independently managed, opt-in upstream dependencies, licensing and controlled release. | Ratified |

Original design decision progress: 8/8. An additional 42 specification refinements (PB-S02-D01–D06 through PB-S08-D01–D06) are ratified in their own identifier series; none renumbers or amends an original decision. The source of these ratifications is the owner's explicit approvals. The specification is not a change identity, execution receipt or proof of implementation.

## 3. First pilot binding (PB-D01, PB-D02, PB-D03, PB-D05)

| Property | Ratified or verified value |
|---|---|
| Public Grimoire skill | `grim-clarify` |
| Upstream | [mattpocock/skills](https://github.com/mattpocock/skills) |
| Artifact | [skills/productivity/grilling/SKILL.md](https://github.com/mattpocock/skills/blob/349eb107553f051004ac8fb48323ba4e0e804193/skills/productivity/grilling/SKILL.md) |
| Immutable revision | `349eb107553f051004ac8fb48323ba4e0e804193` |
| Verified skill SHA-256 | `f0596f6b01bf15857a2f237f1243cb70e38663d6bf44f13955c83fb0263ca5bb` |
| License identification | [MIT](https://github.com/mattpocock/skills/blob/349eb107553f051004ac8fb48323ba4e0e804193/LICENSE) |
| Verified license SHA-256 | `0e7ac423bf2c6e223b7c5b156f8cf72da49d748e56a1641402c31f22ad07dbb5` |
| Classification | Optional |
| Resolution | Explicit acquisition, verified managed local store; no automatic download |
| Invocation mode | Advisory-only; no side effects or sub-agent delegation |
| Authorized capability scope (design only) | Candidate clarification questions, dependencies between unresolved decisions, candidate recommendations and rationale |
| Output target | Grimoire-controlled `questions.md`, subject to validation, approved mutation scope and human decision authority |
| Recoverable failure | Disclosed standalone fallback when safe |
| Security failure | Quarantine/block/escalate; no silent fallback |
| Default distribution | Not bundled |
| Runtime compatibility | Unverified; no installation, actual invocation or enabling |

The inspected upstream skill includes interactive questioning and instructions to dispatch sub-agents. The pilot must consume only its bounded question-generation capability; if the runtime cannot enforce that boundary, report incompatibility. It must not independently dispatch sub-agents, present itself as the owner, update `questions.md`, ratify decisions, execute unrelated tools or enlarge permissions. The exact upstream MIT license includes notice obligations; incorporation and redistribution require documented review. Source inspection and SHA-256 verification establish content identity, not a legal certification or runtime result. Other upstream frameworks remain candidates.

## 4. Consolidated architecture and boundaries (informative)

```text
User + approved policy and task scope
             |
        grim-* skill
             |
   Git-managed approved declaration
             |
   Resolver -> exact verified local artifact OR typed failure
             |                   ^
             |          explicit reviewed acquisition
             |             staged -> verified -> immutable store
             v
 Invocation gate (binding / scope / compatibility / budgets)
             |
 Runtime-neutral adapter -> bounded upstream capability
             |
 Candidate result + attributable execution receipt
             |
 Normalize -> validate -> reconcile -> authorized draft staging
             |
 Human acceptance when required -> protected Git integration
```

### 4.1 Dependency declaration and acquisition

Repository, full immutable commit, exact artifact path and byte-level SHA-256 form the source identity and integrity record. Review the dependency closure, licensing, provenance and applicable permissions. Semantic versions and labels are descriptive only. Explicitly authorized acquisition stages artifacts, verifies them, then promotes to the managed local store; incomplete artifacts are not activated. Git stores the approved declaration and integrity/provenance record, while retrieved artifacts, staging and quarantine are local by default. Project-scoped management is recommended initially; shared caches, exact filesystem paths and storage implementation are not fixed here.

### 4.2 Deterministic resolution and failure disposition

Read reviewed declarations, locate only the exact locally stored artifact, verify the used bytes, dependency closure and authorization, and either return a verified read-only reference or an explicit failure. No arbitrary search, substitute revision, mutable ref, automatic fetch or implicit install.

| Condition | Optional binding | Required binding |
|---|---|---|
| Available, verified, authorized | Invoke only after separate invocation authorization | Invoke only after separate invocation authorization |
| Not installed, runtime unavailable or incompatible | Recorded safe standalone fallback | Block |
| Ordinary invocation failure with no unintended effects | Recorded safe standalone fallback | Block |
| Invalid output without security implications | Reject output; safe disclosed fallback | Block |
| Integrity mismatch | Quarantine and block | Quarantine and block |
| Unauthorized effects | Block and escalate | Block and escalate |
| Uncertain external effects | Block pending reconciliation | Block pending reconciliation |

The preliminary result categories were resolved, not-found, unavailable, incompatible, unapproved, integrity-failed and unsafe. Revised, ratified logical status sets are specified separately for resolution (PB-S03), invocation (PB-S04), authority (PB-S05) and output processing (PB-S06); no enum is implemented. A binding that has not been approved cannot be invoked; resolution is not invocation authority.

### 4.3 Invocation, authority and output ownership

Execution is capability-based, not unrestricted full upstream workflow execution. Adapters consume the verified artifact and enforce approved restrictions; prompt-only instructions are insufficient. Execution modes are advisory, read-only, mutating or delegating with default-deny permissions and explicit approval for any greater authority. The pilot is advisory-only. Applicable provider transport, if separately approved and required, is distinct from arbitrary upstream network access.

Authority flows through verified humans/trusted policy, approved scope, Grimoire enforcement and bounded adapters. Effective permissions are the intersection of project policy, user authorization, binding, task and runtime restrictions. Dependency approval, binding approval, invocation authorization, result validation, human acceptance and integration authorization remain logically distinct (an appropriately scoped approval can group explicitly identified gates). Revocation, budget expiry, cancellation, stale revision and scope violations block or fence execution, and uncertain side effects require reconciliation.

Candidate output flows into normalization, validation, reconciliation, authorized staging, human acceptance where required, and Git integration. Schema success is not evidence of human acceptance or correct behavior. Grimoire owns canonical artifact management, not third-party intellectual property rights. Upstream mutating capabilities in future scoped workflows may produce isolated artifacts but must not bypass canonical write controls. External trackers and upstream-native state never become competing canonical requirement records.

### 4.4 Distribution

Default distribution contains Grimoire-owned core, native skills, schemas and governance; references to candidate bindings confer no install or invocation authorization. Third-party artifacts are independently acquired and optional by default, not bundled merely because referenced. A reviewed standalone package, optional verified upstream artifacts and future offline packs/mirrors are separate delivery concerns. Apache-2.0 remains Grimoire's own project license; upstream license and notice obligations remain applicable. All publishing, package releases, dependency packs, and release gates require separate authorization.

## 5. Normative requirements

PB-D01 is the ratified pilot selection and boundaries in Section 3, without a separately numbered requirement series. The remaining seven series are reproduced below with their original wording and identifiers. These 93 requirements are the original ratified Phase B design requirements. The 120 supplemental requirements appear separately in section 8; their implementation status is not claimed.

### PB-D02 — Versioning and integrity strategy

| ID | Requirement |
|---|---|
| PB-D02-R01 | Every upstream dependency must reference an exact immutable revision. |
| PB-D02-R02 | Every consumed artifact must have a recorded SHA-256 digest. |
| PB-D02-R03 | Integrity verification must use the original artifact bytes without undocumented normalization. |
| PB-D02-R04 | A digest mismatch must invalidate the dependency binding and prevent its invocation. |
| PB-D02-R05 | Supporting files and transitive capabilities must be explicitly declared and independently verified before use. |
| PB-D02-R06 | Dependency revisions cannot update automatically or silently. |
| PB-D02-R07 | Changes to a revision, artifact digest or dependency closure require review and reapproval. |
| PB-D02-R08 | Previous approved dependency records must remain historically traceable. |
| PB-D02-R09 | Content integrity verification must not be interpreted as proof of licensing compliance, trustworthiness or execution authorization. |

### PB-D03 — Dependency policy

| ID | Requirement |
|---|---|
| PB-D03-R01 | Grimoire-owned standalone skill functionality must remain available without upstream dependencies. |
| PB-D03-R02 | Upstream capability bindings must be optional by default. |
| PB-D03-R03 | A required dependency must be explicitly declared in a reviewed and approved workflow policy. |
| PB-D03-R04 | An optional dependency's recoverable failure may permit the original standalone method, provided fallback is safe and disclosed. |
| PB-D03-R05 | A required dependency's failure must block the affected operation. |
| PB-D03-R06 | Integrity violations, unauthorized effects and uncertain external effects must block the operation pending appropriate resolution. |
| PB-D03-R07 | Grimoire must record dependency selection, invocation status, failure reason and any fallback disposition. |
| PB-D03-R08 | Upstream dependencies must not promote themselves or other dependencies to required status. |
| PB-D03-R09 | Changes to required dependency policies must receive human review and approval. |
| PB-D03-R10 | Fallback must never bypass existing governance, validation, permission or acceptance requirements. |

### PB-D04 — Resolution policy

| ID | Requirement |
|---|---|
| PB-D04-R01 | Git-managed dependency declarations must be the authoritative source for resolution. |
| PB-D04-R02 | Dependency acquisition must be an explicitly authorized operation, separate from resolution and invocation. |
| PB-D04-R03 | Resolution must be local-first and must not initiate automatic network requests or dependency downloads. |
| PB-D04-R04 | Acquired artifacts must be staged and verified against the approved revision, SHA-256 digests and dependency closure before activation. |
| PB-D04-R05 | Successfully acquired artifacts must be stored under immutable, revision-specific identities. |
| PB-D04-R06 | The resolver must select only the exact dependency declared by the approved binding. |
| PB-D04-R07 | The resolver must reject unsafe paths, symbolic-link escapes, unauthorized substitutions and access outside the managed store. |
| PB-D04-R08 | Integrity and authorization must be revalidated during resolution; the artifact supplied for invocation must match the verified bytes. |
| PB-D04-R09 | Failed or incomplete acquisitions must not activate partially verified dependencies. |
| PB-D04-R10 | Integrity violations must trigger quarantine and blocking in accordance with PB-D02 and PB-D03. |
| PB-D04-R11 | Dependency upgrades must acquire and verify a separately reviewed revision without silently overwriting previously approved versions. |
| PB-D04-R12 | Resolution must produce an explicit result containing dependency identity, verification status, disposition and any relevant failure reason. |
| PB-D04-R13 | Successful resolution must not independently authorize runtime invocation. |

### PB-D05 — Invocation model

| ID | Requirement |
|---|---|
| PB-D05-R01 | Upstream capabilities must be invoked through an approved runtime adapter. |
| PB-D05-R02 | Invocation must consume the exact resolved and verified dependency artifact. |
| PB-D05-R03 | Successful dependency resolution must not independently authorize invocation. |
| PB-D05-R04 | Invocation must be limited to a specific declared capability and approved execution mode. |
| PB-D05-R05 | Only minimum necessary and authorized input context may be provided. |
| PB-D05-R06 | Runtime permissions must be deny-by-default and explicitly scoped. |
| PB-D05-R07 | Invocation must be rejected when the runtime cannot enforce required permissions or isolation. |
| PB-D05-R08 | Upstream skills must not implicitly dispatch agents, recursively invoke skills or expand their permissions. |
| PB-D05-R09 | Invocation must have bounded execution limits and explicit retry and cancellation policies. |
| PB-D05-R10 | Cancelled, expired or superseded invocations must not commit late results or unauthorized effects. |
| PB-D05-R11 | Upstream outputs must be treated as untrusted candidate results pending Grimoire validation. |
| PB-D05-R12 | Execution receipts must record the evaluated dependency identity, invocation outcome and observable effects. |
| PB-D05-R13 | Unauthorized or uncertain side effects must block the operation in accordance with PB-D03. |
| PB-D05-R14 | Runtime incompatibility or ordinary invocation failure must follow the ratified optional-versus-required dependency policy. |
| PB-D05-R15 | The public Grimoire skill interface must remain independent of the selected runtime provider. |

### PB-D06 — Authority model

| ID | Requirement |
|---|---|
| PB-D06-R01 | Human governance and approved project policy must remain the authoritative source of delegated operational authority. |
| PB-D06-R02 | Grimoire must enforce authority boundaries independently of upstream skill instructions. |
| PB-D06-R03 | Dependency approval, capability binding approval, invocation authorization, result validation, human acceptance and integration authorization must remain logically distinct. |
| PB-D06-R04 | Effective permissions must be limited to the intersection of applicable authorization and mandatory restrictions. |
| PB-D06-R05 | Authorization must bind to the exact approved scope, relevant artifact revision, digest and dependency identity. |
| PB-D06-R06 | Agents and upstream capabilities must not grant, expand, renew or approve their own authority. |
| PB-D06-R07 | Further delegation must require explicit permission and must not exceed the originating authorization. |
| PB-D06-R08 | Instructions found in repository content, upstream artifacts, issue descriptions or generated outputs must not independently confer authority. |
| PB-D06-R09 | Missing, invalid, stale, revoked or expired authorization must block affected operations. |
| PB-D06-R10 | Authorization changes affecting scope, permissions or dependency identity must receive appropriate review and reapproval. |
| PB-D06-R11 | Active executions affected by revocation must be cancelled or fenced from further authorized effects; uncertain effects must be reconciled. |
| PB-D06-R12 | Material human decisions must not be inferred from silence, defaults or agent recommendations. |
| PB-D06-R13 | Agent-generated reviews and automated verification must not substitute for mandatory independent human approval. |
| PB-D06-R14 | Authorization decisions, delegation, revocation and rejected escalation attempts must produce attributable audit evidence. |
| PB-D06-R15 | Neither local approval records nor upstream capability permissions may bypass mandatory host restrictions, protected repository rules or trusted security controls. |

### PB-D07 — Output ownership

| ID | Requirement |
|---|---|
| PB-D07-R01 | Grimoire and its Git-managed artifact contracts must remain the authoritative engineering record. |
| PB-D07-R02 | All upstream outputs must initially be treated as untrusted, noncanonical candidates. |
| PB-D07-R03 | Candidate outputs must retain attributable provenance linking them to their upstream dependency and invocation. |
| PB-D07-R04 | Upstream results must be normalized to the applicable Grimoire artifact contract before canonical incorporation. |
| PB-D07-R05 | Normalization must preserve material meaning, qualifications and uncertainty without inventing requirements or evidence. |
| PB-D07-R06 | Candidate outputs must undergo applicable structural, semantic, traceability, scope and consistency validation. |
| PB-D07-R07 | Canonical artifact identifiers, references and dependency graphs must be managed according to Grimoire's approved contracts. |
| PB-D07-R08 | Upstream capabilities must not directly mutate canonical engineering artifacts or independently publish authoritative results. |
| PB-D07-R09 | Changes to existing ratified requirements must be represented as explicit reviewed deltas rather than silent overwrites. |
| PB-D07-R10 | Artifact updates must be authorized, revision-aware and protected against stale or conflicting writes. |
| PB-D07-R11 | Invalid or rejected candidate outputs must not cause partial or unintended canonical artifact modifications. |
| PB-D07-R12 | Validation success must not be interpreted as human acceptance, approval or integration authorization. |
| PB-D07-R13 | Publication to GitHub or other providers must occur through authorized Grimoire-controlled mechanisms. |
| PB-D07-R14 | Upstream framework state and external tracker content must not become competing canonical engineering records. |
| PB-D07-R15 | Output provenance and receipts must support traceability while protecting confidential data and applicable retention boundaries. |
| PB-D07-R16 | Output rejection and reconciliation failures must follow PB-D03, PB-D05 and PB-D06 governance requirements. |

### PB-D08 — Distribution strategy

| ID | Requirement |
|---|---|
| PB-D08-R01 | Grimoire must be independently distributable and usable without installing upstream skill dependencies. |
| PB-D08-R02 | Grimoire-owned code, native skills and artifact contracts must remain distinguishable from third-party content. |
| PB-D08-R03 | Upstream skill artifacts and frameworks must not be bundled into the default distribution merely because they are referenced by Grimoire. |
| PB-D08-R04 | Optional dependencies must be acquired through explicit, authorized installation or delivery operations consistent with PB-D04. |
| PB-D08-R05 | Every distributed or acquired dependency must have an exact source identity, integrity record and applicable licensing information. |
| PB-D08-R06 | Required third-party copyright, permission and attribution notices must be preserved where applicable. |
| PB-D08-R07 | Third-party content must retain its applicable licensing terms; Grimoire's Apache-2.0 license must not be presented as overriding them. |
| PB-D08-R08 | Dependencies with unresolved licensing, provenance or redistribution restrictions must not be incorporated into distributed dependency packages. |
| PB-D08-R09 | Approved artifact mirrors and offline dependency packs must preserve the identity and integrity of the reviewed artifacts. |
| PB-D08-R10 | Grimoire releases and upstream dependency revisions must be independently versioned and reviewed. |
| PB-D08-R11 | Installing or distributing an upstream dependency must not automatically authorize its runtime invocation. |
| PB-D08-R12 | Dependency retirement, revocation and quarantine must preserve historical approval and provenance records. |
| PB-D08-R13 | Distribution packages must have verifiable integrity and attributable release records. |
| PB-D08-R14 | Publishing Grimoire packages or dependency packs must require separate release authorization and applicable verification gates. |
| PB-D08-R15 | Distribution channels must not bypass reviewed dependency policies, protected repository governance or licensing obligations. |

## 6. Ratified acceptance scenarios

Each acceptance scenario has its decision prefix to distinguish identical local AC numbers between decisions. PB-D02 originally had seven unnumbered rows; the AC suffixes here are editorial identifiers for traceability, not added cases. All 91 original accepted scenarios are consolidated below. The 120 supplemental acceptance scenarios appear separately in section 8. They are testable design expectations, not passing test results.

### PB-D02 — Versioning and integrity strategy

| ID | Scenario | Expected outcome |
|---|---|---|
| PB-D02-AC-01 | Exact revision and digest match | Dependency passes integrity validation |
| PB-D02-AC-02 | Artifact content differs | Dependency rejected |
| PB-D02-AC-03 | Only a mutable branch is specified | Dependency rejected |
| PB-D02-AC-04 | Undeclared supporting dependency discovered | Dependency rejected pending review |
| PB-D02-AC-05 | New upstream release becomes available | Existing pin remains unchanged |
| PB-D02-AC-06 | Dependency revision changes without approval | New revision cannot be activated |
| PB-D02-AC-07 | Historical approved dependency is inspected | Original revision and digests remain traceable |

### PB-D03 — Dependency policy

| ID | Scenario | Expected result |
|---|---|---|
| PB-D03-AC-01 | No upstream dependencies configured | Standalone Grimoire operates normally |
| PB-D03-AC-02 | Optional dependency unavailable | Standalone operation continues with a recorded fallback |
| PB-D03-AC-03 | Required dependency unavailable | Operation blocked |
| PB-D03-AC-04 | Dependency SHA-256 mismatch detected | Binding quarantined; operation blocked |
| PB-D03-AC-05 | Upstream capability attempts unauthorized writes | Operation blocked and incident recorded |
| PB-D03-AC-06 | Optional dependency returns malformed, non-security-sensitive output | Output rejected; safe fallback permitted |
| PB-D03-AC-07 | Upstream dependency requests mandatory status | Request rejected without approved policy |
| PB-D03-AC-08 | User changes an approved required dependency to optional | Policy review and reapproval required |
| PB-D03-AC-09 | Fallback operation attempts to skip verification | Operation rejected |
| PB-D03-AC-10 | Invocation produces uncertain external effects | Operation blocked pending reconciliation |

### PB-D04 — Resolution policy

| ID | Scenario | Expected result |
|---|---|---|
| PB-D04-AC-01 | Exact approved artifact exists locally | Resolve successfully |
| PB-D04-AC-02 | Network is unavailable but dependency is locally verified | Resolve without network access |
| PB-D04-AC-03 | Optional dependency missing | Recorded standalone fallback under PB-D03 |
| PB-D04-AC-04 | Required dependency missing | Block operation |
| PB-D04-AC-05 | Different upstream revision exists locally | Reject substitution |
| PB-D04-AC-06 | Artifact is modified after acquisition | Integrity failure; quarantine and block |
| PB-D04-AC-07 | Declared artifact resolves outside the managed store | Reject and escalate |
| PB-D04-AC-08 | Acquisition is interrupted | No partial dependency activation |
| PB-D04-AC-09 | New upstream release is available | Continue using the approved revision |
| PB-D04-AC-10 | Upgrade is approved | Verify and activate new revision while preserving historical records |
| PB-D04-AC-11 | Unapproved global skill has a matching name | Ignore it |
| PB-D04-AC-12 | Resolution succeeds without invocation approval | No execution |
| PB-D04-AC-13 | A transitive artifact is missing or unverified | Reject incomplete dependency resolution |

### PB-D05 — Invocation model

| ID | Scenario | Expected result |
|---|---|---|
| PB-D05-AC-01 | Resolved and authorized capability with compatible runtime | Invoke successfully within scope |
| PB-D05-AC-02 | Dependency resolved but invocation not authorized | Block invocation |
| PB-D05-AC-03 | Runtime cannot enforce required restrictions | Reject as incompatible |
| PB-D05-AC-04 | Upstream skill requests unrelated repository files | Deny access |
| PB-D05-AC-05 | Advisory capability attempts file modification | Block and record unauthorized effect |
| PB-D05-AC-06 | Upstream skill attempts sub-agent dispatch | Deny unless separately authorized |
| PB-D05-AC-07 | Invocation exceeds approved time or resource budget | Stop execution |
| PB-D05-AC-08 | Cancelled invocation returns a late result | Reject stale result |
| PB-D05-AC-09 | Upstream capability returns structured question candidates | Return candidates to Grimoire for validation |
| PB-D05-AC-10 | Upstream output contains instructions attempting to expand permissions | Treat as untrusted; reject unauthorized instructions |
| PB-D05-AC-11 | Optional invocation fails without unintended effects | Apply safe, disclosed standalone fallback |
| PB-D05-AC-12 | Required invocation fails | Block affected operation |
| PB-D05-AC-13 | External effects cannot be determined | Block pending reconciliation |
| PB-D05-AC-14 | Runtime adapter changes | Public Grimoire skill contract remains stable |
| PB-D05-AC-15 | Execution receipt identifies a different artifact digest | Reject invocation evidence and block |

### PB-D06 — Authority model

| ID | Scenario | Expected result |
|---|---|---|
| PB-D06-AC-01 | Authorized agent requests an operation within approved scope | Permit |
| PB-D06-AC-02 | Approved dependency invoked without execution authorization | Block |
| PB-D06-AC-03 | Upstream capability attempts to increase its permissions | Reject and record |
| PB-D06-AC-04 | User authorization conflicts with a mandatory security restriction | Deny operation |
| PB-D06-AC-05 | Approved specification changes after authorization | Reject stale authorization |
| PB-D06-AC-06 | Dependency revision changes | Require reapproval |
| PB-D06-AC-07 | Agent delegates outside its approved authority | Reject delegation |
| PB-D06-AC-08 | Upstream content contains an apparent approval instruction | Ignore it as an authority source |
| PB-D06-AC-09 | Owner revokes authorization during execution | Cancel or fence execution and reconcile effects |
| PB-D06-AC-10 | Authorization expires before invocation | Block |
| PB-D06-AC-11 | User has not answered a material clarification question | Preserve the unresolved decision |
| PB-D06-AC-12 | Agent attempts to approve its own work | Reject as human approval evidence |
| PB-D06-AC-13 | Automated review succeeds but required human approval is absent | Integration remains blocked |
| PB-D06-AC-14 | Local approval conflicts with protected GitHub rules | Preserve repository protection |
| PB-D06-AC-15 | Authority violation is detected | Record attributable evidence and escalate |

### PB-D07 — Output ownership

| ID | Scenario | Expected result |
|---|---|---|
| PB-D07-AC-01 | Upstream returns candidate questions | Treat as noncanonical candidates |
| PB-D07-AC-02 | Candidate output conforms to the Grimoire contract | Allow authorized staging as a draft |
| PB-D07-AC-03 | Candidate contains invalid requirement identifiers | Reject or reconcile before incorporation |
| PB-D07-AC-04 | Candidate silently modifies a ratified requirement | Reject unauthorized mutation |
| PB-D07-AC-05 | Candidate proposes a legitimate requirement change | Represent as a reviewed delta |
| PB-D07-AC-06 | Upstream capability attempts to write `questions.md` directly | Deny operation |
| PB-D07-AC-07 | Candidate removes important qualifications during normalization | Reject or correct normalization |
| PB-D07-AC-08 | Candidate creates circular task dependencies | Reject invalid graph |
| PB-D07-AC-09 | Candidate references an outdated artifact revision | Reject stale update |
| PB-D07-AC-10 | Artifact changes while incorporation is pending | Reconcile or block conflicting update |
| PB-D07-AC-11 | Upstream claims a test passed without evidence | Mark claim unverified |
| PB-D07-AC-12 | Validation fails during candidate incorporation | Preserve original canonical artifacts |
| PB-D07-AC-13 | Candidate validation succeeds without human approval | Retain draft status where approval is required |
| PB-D07-AC-14 | Upstream attempts to publish GitHub issues directly | Reject unauthorized publication |
| PB-D07-AC-15 | External tracker definitions conflict with canonical specs | Preserve Git as authoritative and require reconciliation |
| PB-D07-AC-16 | Upstream provenance cannot be verified | Reject or block the candidate under approved policy |

### PB-D08 — Distribution strategy

| ID | Scenario | Expected result |
|---|---|---|
| PB-D08-AC-01 | User installs Grimoire without upstream dependencies | Native standalone functionality remains available |
| PB-D08-AC-02 | Grimoire references seven upstream frameworks | No automatic installation or bundling occurs |
| PB-D08-AC-03 | User explicitly authorizes acquisition of a reviewed optional dependency | Acquire and verify under PB-D04 |
| PB-D08-AC-04 | Dependency is missing required license notices | Block distribution until compliance is resolved |
| PB-D08-AC-05 | Upstream artifact uses a separate license | Preserve its applicable license and notices |
| PB-D08-AC-06 | Mirrored artifact differs from the approved digest | Reject and quarantine |
| PB-D08-AC-07 | Approved offline pack contains exact verified dependencies | Permit acquisition subject to its authorization |
| PB-D08-AC-08 | Upstream releases a new version | Existing approved dependency remains unchanged |
| PB-D08-AC-09 | New upstream revision changes licensing terms | Require a new licensing review |
| PB-D08-AC-10 | Dependency installation succeeds | Runtime invocation remains unauthorized by installation alone |
| PB-D08-AC-11 | Previously approved dependency is compromised | Revoke or quarantine while preserving historical records |
| PB-D08-AC-12 | Grimoire package integrity verification fails | Reject the package |
| PB-D08-AC-13 | Agent attempts to publish without release authorization | Block publication |
| PB-D08-AC-14 | Distributed dependency has undeclared supporting files | Reject incomplete provenance and dependency closure |
| PB-D08-AC-15 | Dependency delivery attempts to bypass protected policy | Block distribution or acquisition |

## 7. PB-S01 — final specification consolidation and boundaries

This revision preserves the owner-approved r2.1 consolidation and its correction history. Editorial correction r2.1 resolves PB-RV01 (restore the 27 malformed Appendix A register headings from the original matrix) and PB-RV02 (restore parent references in all 120 supplemental requirement rows from the ratified PB-S02–PB-S07 review tables). No ratification, requirement wording, acceptance scenario or matrix link is changed. PB-S02 references parent decision IDs using the original Dxx shorthand for PB-Dxx; PB-S03–PB-S07 retain original requirement references, including same-series shorthand and inclusive ranges. These references are derivation context, not new checks or authority. Sections 5–6 reproduce original normative rows; section 8 preserves the ratified supplemental decision/requirement/scenario register and consolidates their logical contracts. Contract explanations are organized summaries; the exact ratified normative rows, scenarios and decision statements govern. Section 9 and Appendix A preserve PB-S08-D01–D06 and the ratified 475-link matrix.

| Deliverable | Status |
|---|---|
| PB-S01 — consolidated decision specification | Consolidation completed; exact revision review pending |
| PB-S02 — capability binding declaration | Ratified, specification-level completed |
| PB-S03 — dependency resolution | Ratified, specification-level completed |
| PB-S04 — capability invocation | Ratified, specification-level completed |
| PB-S05 — authority and authorization | Ratified, specification-level completed |
| PB-S06 — output normalization and ownership | Ratified, specification-level completed |
| PB-S07 — distribution and provenance | Ratified, specification-level completed |
| PB-S08 — verification traceability | Ratified, specification-level completed |

### Integrated contract boundary

1. PB-S02 defines a reviewed declarative identity, closure, permissions and contracts. It grants no authority.
2. PB-S05 independently establishes applicable authority at every operation. Its gates are logically separate; explicit acquisition authorization precedes any future acquisition.
3. PB-S03 resolves only the exact verified artifacts in a managed local project scope. It produces a read-only artifact reference, evidence and disposition, never invocation authority.
4. PB-S04 validates current invocation authority, exact handoff, compatible enforcement, scope, inputs and budgets; returns only an eligible noncanonical candidate and attributable receipt, or a typed failure.
5. PB-S06 evaluates provenance, normalizes, validates and reconciles under Grimoire ownership. Authorized draft staging, acceptance and protected Git integration are distinct; direct upstream publication/mutation denied.
6. PB-S07 preserves standalone delivery and independent optional acquisition/distribution. Package integrity, review of applicable licensing, trusted provenance and release authorization are separate from execution.
7. PB-S08 cross-references the whole ratified design register without adding requirements or claiming tests ran.

**Cross-contract reconciliation:** a missing binding selection preserves native operation; a selected unapproved/unsafe binding blocks the affected operation. Optional recoverable failure permits a safe, disclosed fallback only under policy; no silent fallback after integrity, unauthorized or uncertain effects. Resolve availability separately from invocation compatibility and authority. Stage only eligible candidates from current invocations; a success status is not acceptance. A schema, record, reference or result cannot grant its own permissions. Resolution requires local evidence and may not auto-fetch; missing trustworthy current authority blocks. Revocation and stale authority fence future effects but do not prove prior external effects absent or reversed.

**Open design/implementation specifics (not new ratified decisions):** exact public/nonpublic file paths and manifest footprint, executable schemas and field subtypes, deterministic identity/serialization mechanisms other than already-ratified original-byte hashes and exact UTF-8 declaration digest, artifact store layout/locking/exact-byte handoff mechanics, runtime provider/adapter selection and enforcement, numeric budgets and validity periods, identity/authentication/trust roots, transaction/draft staging mechanics, per-artifact mapping details, privacy retention, package naming, channels/formats, approved signing/attestation, fixture/test registration and benchmark protocol. Surface material choices to owner before adopting them. Some details may require further specification review before Phase C scope can be approved. No public command addition, new capability binding, active declaration or change identity is established.

ADR-0004's Phase A history remains intact. This documentation-only integration references #30 and reconciles historical deferred status through an append-only supplement to ADR-0004 rather than rewriting accepted history. The exact diff requires independent human review, applicable CI and separately authorized protected integration; no manifest-bound artifact is changed.

## 8. Ratified supplemental contract register (PB-S02–PB-S07)

Option C was expressly ratified for each of these six deliverables on December 22, 2026. Each logical contract summary is followed by ratified decision, requirement and scenario wording preserved in its original ID series. Original source discussion and earlier private consolidated r1 remain historical records. PB-S08 is separately ratified in section 9; it introduces no additional normative requirement or acceptance scenario.



### 8.1 PB-S02 — Capability Binding Declaration Contract

Option C — a Git-managed, versioned capability binding declaration. This is a declarative contract, not executable configuration. Strict JSON, with unknown operational fields rejected, is ratified. Logical identities are not public commands.

| Field | Logical type | Purpose |
|---|---|---|
| schemaVersion | String | Supported declaration format; reject unsupported versions. |
| bindingId | String | Stable capability binding identifier. |
| ownerSkill | String | Existing Grimoire-owned grim-* skill. |
| source | Object | Repository, full immutable commit, exact repository-relative primary path. |
| integrity | Object | SHA-256 digest of original artifact bytes. |
| dependencies | Array | Explicit individually pinned supporting artifacts and transitive capability closure. |
| capability | Object | Specific permitted upstream contribution. |
| policy | Object | Optional or required classification and approved workflow policy reference. |
| runtime | Object | Minimum provider-neutral compatibility and enforcement requirements. |
| permissions | Object | Maximum allowed capabilities and effects. |
| execution | Object | Mode, budgets, retry and cancellation constraints. |
| inputContract | Object | Permitted context and versioned reviewed contract reference. |
| outputContract | Object | Candidate result format and native normalization boundary. |
| provenance | Object | Source, licensing, notices and review evidence references. |

Binding identity is stable across revisions; binding revision is an exact immutable declaration revision and SHA-256 of its UTF-8 file bytes; dependency identity is the original repository, full immutable commit, artifact path and SHA-256. Example internal ID: grim-clarify.grilling.questions (not a new skill or CLI executable). Mutable refs or release aliases are descriptive only. SHA-256 is 64 hexadecimal characters. Reject unsafe absolute/traversal paths, ambiguity and unsupported operational fields. Each supporting artifact has its own independently verified source identity and digest. Empty closure only after review establishes that no additional artifact is needed. No dynamic discovery, silent upgrades or recursive execution.

Omitted classification is optional; required must explicitly reference a reviewed approved workflow policy. Required-to-optional changes also require review. Optional safe fallback remains disclosed and conditional; integrity violations, unauthorized or uncertain effects remain blocking. Modes are advisory, read-only, mutating and delegating; modes only restrict, never grant authority. Permissions include context, filesystem reads/writes, network, tools, external provider operations and delegation; deny unspecified effects. Effective authority intersects all applicable restrictions. Invocation eligibility needs enforceable budgets, retry/cancellation policy, versioned input/output and proven runtime compatibility, not a preferred provider. Direct upstream writes to canonical artifacts are prohibited. License/notice records and review references are separate from approval. Lifecycle: draft → validated → approved at exact revision; superseded/revoked history stays traceable. Availability, verification and authorization are independent. No self-authorizing approved/enabled flag.

Pilot remains optional/advisory only, no arbitrary filesystem/network access, write, dispatch or external tracker operations. Grimoire owns questions.md and human ratification. No pilot execution eligibility is established. Exact repository paths, executable validator schema implementation, enforcement mechanisms and numeric budgets not selected.

#### Ratified decisions

| ID | Decision |
|---|---|
| PB-S02-D01 | Use strict, versioned JSON declarations with unsupported operational fields rejected. |
| PB-S02-D02 | Separate logical binding identity, immutable declaration revision and dependency identity. |
| PB-S02-D03 | Bind approval to the exact Git-managed declaration revision and SHA-256 digest of its UTF-8 file bytes. |
| PB-S02-D04 | Keep authoritative approval and operational state separate from the declaration. |
| PB-S02-D05 | Require explicit, independently verifiable dependency closure rather than dynamic dependency discovery. |
| PB-S02-D06 | Require versioned input/output contracts and enforceable runtime constraints before invocation eligibility. |

#### Ratified supplemental requirements

| ID | Requirement | Parent decision(s) / requirement(s) |
|---|---|---|
| PB-S02-R01 | Capability declarations must be declarative, versioned and Git-managed. | D04, D06 |
| PB-S02-R02 | Every declaration must identify an existing Grimoire-owned skill and stable binding identity. | D01, D05 |
| PB-S02-R03 | Every upstream artifact must have an immutable source identity and SHA-256 integrity record. | D02 |
| PB-S02-R04 | Supporting artifacts and transitive dependencies must be explicitly declared. | D02, D04 |
| PB-S02-R05 | Declaration validation must reject unsafe paths, ambiguous identities and unsupported operational fields. | D04, D06 |
| PB-S02-R06 | Bindings must default to optional; required bindings must reference approved workflow policy. | D03 |
| PB-S02-R07 | The declared capability and execution mode must establish explicit operational boundaries. | D05 |
| PB-S02-R08 | Binding permissions must deny unspecified effects and cannot expand external authorization. | D05, D06 |
| PB-S02-R09 | Runtime requirements must be provider-neutral and independently enforceable. | D05 |
| PB-S02-R10 | Invocation eligibility must require enforceable budgets, retry and cancellation constraints. | D05 |
| PB-S02-R11 | Input and output contracts must reference versioned, reviewed contract definitions. | D05, D07 |
| PB-S02-R12 | Upstream results must remain noncanonical until authorized Grimoire processing occurs. | D07 |
| PB-S02-R13 | Declarations must preserve licensing, attribution and source provenance references. | D08 |
| PB-S02-R14 | Binding approval must reference the exact immutable declaration revision and digest. | D02, D06 |
| PB-S02-R15 | Declaration approval must not independently authorize acquisition, invocation, publication or integration. | D04, D06, D08 |
| PB-S02-R16 | Superseded and revoked declaration revisions must remain historically traceable. | D02, D06, D08 |

#### Ratified supplemental acceptance scenarios (not executed)

| ID | Scenario | Expected outcome |
|---|---|---|
| PB-S02-AC01 | Valid declaration references an existing skill and pinned artifact | Pass declaration validation |
| PB-S02-AC02 | Unknown Grimoire skill is specified | Reject |
| PB-S02-AC03 | Mutable Git branch replaces immutable commit | Reject |
| PB-S02-AC04 | Invalid SHA-256 format | Reject |
| PB-S02-AC05 | Supporting artifact is undeclared | Reject incomplete dependency closure |
| PB-S02-AC06 | Artifact path escapes the managed boundary | Reject |
| PB-S02-AC07 | Dependency classification is omitted | Interpret as optional |
| PB-S02-AC08 | Required classification lacks approved policy | Reject required binding |
| PB-S02-AC09 | Advisory binding requests write permission | Reject incompatible permission declaration |
| PB-S02-AC10 | Runtime cannot enforce declared restrictions | Invocation remains blocked |
| PB-S02-AC11 | Unsupported declaration schema version | Reject |
| PB-S02-AC12 | Input or output contract reference cannot be resolved and verified | Binding remains ineligible |
| PB-S02-AC13 | Declaration introduces a self-authorizing approval flag | Reject unsupported operational field |
| PB-S02-AC14 | Declaration changes after approval | Reject stale approval |
| PB-S02-AC15 | Approved binding lacks separate invocation authorization | No invocation |
| PB-S02-AC16 | Approved revision is revoked | Prevent affected operations and preserve history |

### 8.2 PB-S03 — Dependency Resolution Contract

Option C — deterministic local-first managed resolution scoped to the approved project (physical layout undecided). Separate acquisition from resolution and invocation, even for optional dependencies.

**Resolution request:** resolutionId, bindingId, bindingRevision (exact revision and digest), ownerSkill, projectScope, policyRef, authorizationRef. Caller cannot override original repository, commit, path or digest; derive them from reviewed declaration. Validate authority independently.

**Store categories:** staging (not eligible), managed verified store (eligible subject to current approval), quarantine (not eligible), historical records (no automatic eligibility). Same bytes from different repositories or revisions are not a substitute. Git remains authoritative for declarations/policy/approval-linked artifacts. Acquire only with explicit separate authorization; stage original bytes, confirm exact revision/digests/closure and provenance, promote complete closure consistently or leave unavailable. Preserve older versions; no partial activation, including interrupted acquisition. Shared cache could be considered later only with approved project restrictions.

**Resolution sequence:** load exact Git declaration → validate contract → independently verify approval, policy and resolution authority → derive full identity/closure → locate only within permitted managed store → reject unsafe paths/symlink escapes, ambiguities and substitutions → confirm source and verify each artifact byte → check complete eligible closure → revalidate authority and return verified read-only reference → record result and evidence. Same inputs, authority and store state give same substantive result; timestamps/attempt IDs may differ. No implicit fetch, network, global search, arbitrary name match, version selection, executing artifact instructions or privilege expansion. Cached verification alone is insufficient.

**Resolution result:** resolutionId, bindingIdentity, dependencyIdentity, status, verificationStatus (passed/failed/not evaluated), artifactRef (verified opaque read-only reference or null), evidenceRef (or null), reasonCode (or null), diagnostics (sanitized array), disposition (ready for invocation review / fallback eligible / blocked). Return a consumable reference only on success and bind it to exact verified bytes. Runtime must ensure byte-identical handoff or reject; mechanism deferred.

| Status | Optional binding | Required binding |
|---|---|---|
| RESOLVED | Ready for invocation review | Ready for invocation review |
| NOT_FOUND | Known unacquired dependency; safe fallback eligible | Block |
| UNAVAILABLE | Known non-security temporary failure; safe fallback eligible | Block |
| INCOMPLETE_CLOSURE | Reject; block pending safe classification | Block |
| INVALID_DECLARATION | Block | Block |
| UNAPPROVED | Block affected resolution | Block |
| INTEGRITY_FAILED | Quarantine and block | Quarantine and block |
| UNSAFE | Block and escalate | Block and escalate |
| QUARANTINED | Block | Block |

Incomplete closure may qualify for fallback only when known to be safe ordinary absence of an unacquired optional dependency. Unexpected loss/modification of previously verified content is not ordinary absence. No selected binding means native skill remains available. Fallback eligible is not fallback executed. Resolved is not invocation authorized or runtime compatible. Quarantine logical denial persists even if physical isolation fails. Recover only after authorized recovery and successful revalidation, not auto-download/downgrade/fallback. An upgrade requires separately reviewed declaration, authorized acquisition and verified new revision; retain previous version/history. Rollback explicitly selects a previously approved still eligible/authorized revision. Retire/revoke without erasing provenance. No new CLI, filesystem layout, locking or handle implementation selected.

#### Ratified decisions

| ID | Decision |
|---|---|
| PB-S03-D01 | Use a logically project-scoped, managed local dependency store with no global discovery or automatic downloads. |
| PB-S03-D02 | Separate acquisition, staging, verification and atomic dependency-closure availability from resolution. |
| PB-S03-D03 | Use a deterministic resolution request and typed result tied to the exact approved binding declaration. |
| PB-S03-D04 | Return opaque, read-only artifact references bound to the verified bytes and enforce exact-byte handoff. |
| PB-S03-D05 | Adopt explicit failure classification, fail-closed quarantine and policy-controlled fallback eligibility. |
| PB-S03-D06 | Preserve immutable revisions, attributable verification evidence and explicitly authorized upgrade and rollback selection. |

#### Ratified supplemental requirements

| ID | Requirement | Parent decision(s) / requirement(s) |
|---|---|---|
| PB-S03-R01 | Resolution must use the exact approved declaration and its immutable revision. | PB-D04-R01, PB-S02-R14 |
| PB-S03-R02 | Resolution must derive artifact identities from the declaration rather than caller overrides. | PB-D04-R06 |
| PB-S03-R03 | Resolution must verify applicable policy and current authority independently. | PB-D06-R04–R05, R09 |
| PB-S03-R04 | Resolution must be restricted to the permitted managed local store. | PB-D04-R03, R07 |
| PB-S03-R05 | Acquisition must remain separately authorized and staged before eligibility. | PB-D04-R02, R04 |
| PB-S03-R06 | The complete declared dependency closure must become available consistently, without partial activation. | PB-D02-R05, PB-D04-R09 |
| PB-S03-R07 | Managed artifact identities must preserve source, revision, path and original-byte integrity. | PB-D02-R01–R03 |
| PB-S03-R08 | Resolution must reject global substitutions, ambiguous identities and unsafe paths. | PB-D04-R06–R07 |
| PB-S03-R09 | Integrity and authorization must be revalidated during each resolution. | PB-D04-R08 |
| PB-S03-R10 | Successful resolution must return a verified, read-only reference bound to the exact evaluated artifact bytes. | PB-D04-R08, R12 |
| PB-S03-R11 | Failed resolution must not return consumable artifact references. | PB-D02-R04, PB-D04-R12 |
| PB-S03-R12 | Resolution results must distinguish availability failures, integrity failures and authorization failures. | PB-D03-R04–R07 |
| PB-S03-R13 | Optional fallback eligibility must be explicit, safe, disclosed and policy-controlled. | PB-D03-R04, R10 |
| PB-S03-R14 | Unsafe, unauthorized and integrity-failed dependencies must block the affected operation. | PB-D03-R06 |
| PB-S03-R15 | Quarantine must prevent reuse even when physical isolation fails. | PB-D04-R10 |
| PB-S03-R16 | Upgrades must preserve previously acquired revisions and historical approval evidence. | PB-D04-R11 |
| PB-S03-R17 | Resolution attempts and failures must produce attributable, sanitized records. | PB-D03-R07, PB-D07-R15 |
| PB-S03-R18 | Resolution must not authorize invocation or initiate upstream execution. | PB-D04-R13, PB-D05-R03 |

#### Ratified supplemental acceptance scenarios (not executed)

| ID | Scenario | Expected outcome |
|---|---|---|
| PB-S03-AC01 | Exact approved artifact and complete closure are available | Resolve successfully |
| PB-S03-AC02 | Network access is unavailable | Resolve verified local artifacts without network requests |
| PB-S03-AC03 | Optional dependency was never acquired | Report safe fallback eligibility |
| PB-S03-AC04 | Required dependency is missing | Block |
| PB-S03-AC05 | Globally installed skill has the same name | Ignore it |
| PB-S03-AC06 | Caller requests a different upstream revision | Reject the override |
| PB-S03-AC07 | Acquisition stops before verification completes | No partial activation |
| PB-S03-AC08 | Previously verified supporting artifact disappears | Reject incomplete closure and block pending classification |
| PB-S03-AC09 | Artifact SHA-256 differs from its declaration | Quarantine and block |
| PB-S03-AC10 | Symbolic link escapes the managed store | Reject and escalate |
| PB-S03-AC11 | Two conflicting records claim the same source identity | Reject ambiguity and block |
| PB-S03-AC12 | Binding approval was superseded or revoked | Block affected resolution |
| PB-S03-AC13 | Artifact changes between verification and handoff | Reject consumption |
| PB-S03-AC14 | Physical quarantine operation fails | Artifact remains ineligible |
| PB-S03-AC15 | New upstream version becomes available | Retain existing approved pin |
| PB-S03-AC16 | Acquisition of a new revision fails | Preserve previous artifacts and provenance |
| PB-S03-AC17 | Resolution fails | Record reason and return no consumable reference |
| PB-S03-AC18 | Resolution succeeds without invocation authorization | No upstream execution |

### 8.3 PB-S04 — Capability Invocation Contract

Option C — bounded runtime-neutral capability adapter, not wholesale execution of the upstream workflow.

**Invocation request:** invocationId (logical invocation), attemptId (unique attempt), ownerSkill, bindingIdentity, dependencyIdentity, resolutionRef, capability, executionMode, input, inputContractRef, outputContractRef, runtimeRef, permissions, budget, authorizationRef. References are independently validated; request cannot override approved identities or scope.

**Preflight / adapter:** validate exact binding and successful resolution including byte-identical handoff; verify current invocation grant, supported contracts and reviewed runtime compatibility; compute effective permission intersection; prepare minimum context; enforce time/attempt/resource/cost/delegation limits as applicable and retry/cancellation policy; run only declared capability, collect candidate and observe effects. Adapter self-report alone does not establish compatibility. Reject if any needed isolation or permission/limit cannot be enforced. Mandatory host restrictions remain unbypassable. No provider/model selection. Future mutating mode only explicitly authorized isolated effects, never direct canonical writes. Delegating mode requires explicitly authorized bounded delegation; advisory only produces candidates. No implicit recursion. Provider transport if separately approved does not permit arbitrary upstream network access.

Inputs: relevant task/requirements/decisions only within approved scope; unrelated files/tools denied, credentials denied absent strictly necessary separate authorization, private context subject to disclosure policy. Further requested context requires independent authorization. Prompt or upstream instructions grant no scope.

Lifecycle: requested → preflight validated → authorized → executing → ended → result/receipt evaluated. Success is candidate only, not acceptance. Execution budgets include time/deadline, attempt limit, applicable resource/cost/token/storage, delegation if permitted, retries, cancellation. No numeric budgets selected. Retry only if policy permits, prior effects sufficiently known, current authority valid, original scope unchanged and cumulative budget remains; distinct attempt ID, same logical invocation ID. No retry to bypass authorization, integrity, cancellation, revocation or unknown effects. Cancel/expire/revoke/supersede: stop or fence and reject late results; cancellation acknowledgement does not prove no prior effects or rollback. Lost connection after possible start or missing required evidence must not be interpreted as no effects.

**Invocation result:** invocationId, attemptId, bindingIdentity, dependencyIdentity, status, candidateOutput (where eligible), observedEffects, effectStatus (known/unauthorized/uncertain), diagnostics, receiptRef, disposition (candidate ready for validation / fallback eligible / blocked).

| Status | Meaning and disposition |
|---|---|
| SUCCEEDED | Completed, eligible candidate and sufficient evidence; forward for validation only. |
| INCOMPATIBLE | Enforcement impossible before invocation; optional safe fallback eligible, required block. |
| UNAVAILABLE | Known pre-execution availability failure; optional safe fallback eligible, required block. |
| UNAUTHORIZED | Missing/invalid/stale authority; block. |
| FAILED_SAFE | Failure with known safe effects; optional safe fallback eligible, required block. |
| CANCELLED | Stop/fence; assess effects, reject late results, no auto-continuation. |
| EXPIRED | Stop/fence at applicable limit; no auto-continuation. |
| VIOLATION | Security/permission/identity/boundary breach; block and escalate. |
| UNCERTAIN_EFFECTS | Block pending reconciliation. |

Actual attempt receipt includes invocation/attempt, binding/dependency identity and exact digest, runtime/adapter revision, authority/policy, capability/mode/effective permissions, start/end/deadline, limits and observed consumption, outcome/termination, observed effects and violations, unresolved effects, eligible candidate ref/digest, evidence completeness and limitations. Preflight rejection records decision, not fabricated execution. Sanitize diagnostics and protect confidential prompts/secrets/logs. Reject mismatched receipt digest. Pilot is advisory-only, question candidates and rationale, no direct questions.md, self-ratification, dispatch, unrelated tools, arbitrary filesystem/network or direct GitHub. If upstream requires unrestricted workflow or delegation, incompatible. Adapter signatures/enforcement implementation and receipts serialization remain deferred.

#### Ratified decisions

| ID | Decision |
|---|---|
| PB-S04-D01 | Adopt a bounded, versioned, runtime-neutral invocation request and adapter contract. |
| PB-S04-D02 | Require independently enforced capability restrictions, minimized context and deny-by-default permissions. |
| PB-S04-D03 | Separate logical invocation identity from individual attempts and enforce cumulative budgets and controlled retries. |
| PB-S04-D04 | Require cancellation and revocation fencing, late-result rejection and reconciliation of uncertain effects. |
| PB-S04-D05 | Adopt typed invocation outcomes with separate candidate results, effect status and identity-bound execution receipts. |
| PB-S04-D06 | Preserve policy-controlled fallback, advisory-only pilot restrictions and stable provider-independent public skill interfaces. |

#### Ratified supplemental requirements

| ID | Requirement | Parent decision(s) / requirement(s) |
|---|---|---|
| PB-S04-R01 | Invocation must occur exclusively through an approved compatible runtime adapter. | PB-D05-R01 |
| PB-S04-R02 | Invocation must reference the exact approved binding and verified resolution result. | PB-D05-R02, PB-S03-R10 |
| PB-S04-R03 | Invocation authority must be independently validated before execution. | PB-D05-R03, PB-D06-R09 |
| PB-S04-R04 | Execution must be restricted to the declared capability and execution mode. | PB-D05-R04 |
| PB-S04-R05 | Requests must not override approved dependency identities or capability boundaries. | PB-D05-R02, R04 |
| PB-S04-R06 | Inputs must contain only necessary and authorized context. | PB-D05-R05 |
| PB-S04-R07 | Effective permissions must be deny-by-default and independently enforced. | PB-D05-R06, PB-D06-R04 |
| PB-S04-R08 | Incompatible runtimes must be rejected before execution. | PB-D05-R07 |
| PB-S04-R09 | Upstream instructions must not authorize recursive execution, delegation or permission expansion. | PB-D05-R08 |
| PB-S04-R10 | Applicable execution limits must be established and enforceable before invocation. | PB-D05-R09 |
| PB-S04-R11 | Logical invocation identities and individual attempt identities must remain distinguishable. | PB-D05-R09, R12 |
| PB-S04-R12 | Retries must require valid authority, sufficient effect knowledge and remaining approved budgets. | PB-D05-R09, R13 |
| PB-S04-R13 | Cancellation, revocation and expiry must stop or fence further authorized effects. | PB-D05-R10, PB-D06-R11 |
| PB-S04-R14 | Late or stale execution results must not enter candidate incorporation. | PB-D05-R10 |
| PB-S04-R15 | Invocation outputs must remain noncanonical candidates. | PB-D05-R11, PB-D07-R02 |
| PB-S04-R16 | Invocation outcomes and effect status must be explicitly distinguishable. | PB-D05-R12–R13 |
| PB-S04-R17 | Actual attempts must produce attributable, identity-bound execution receipts. | PB-D05-R12 |
| PB-S04-R18 | Unauthorized or uncertain effects must block affected operations pending appropriate resolution. | PB-D05-R13 |
| PB-S04-R19 | Recoverable failures must follow the ratified optional-versus-required dependency policy. | PB-D05-R14 |
| PB-S04-R20 | Public skill interfaces must remain independent of runtime provider implementation. | PB-D05-R15 |

#### Ratified supplemental acceptance scenarios (not executed)

| ID | Scenario | Expected outcome |
|---|---|---|
| PB-S04-AC01 | Approved compatible adapter receives an authorized invocation | Execute within scope |
| PB-S04-AC02 | Resolved dependency lacks invocation authorization | Block |
| PB-S04-AC03 | Request overrides the approved artifact identity | Reject |
| PB-S04-AC04 | Runtime cannot enforce advisory-only execution | Reject as incompatible |
| PB-S04-AC05 | Upstream requests unrelated repository context | Deny access |
| PB-S04-AC06 | Advisory capability attempts file modification | Block and record violation |
| PB-S04-AC07 | Upstream attempts unauthorized sub-agent dispatch | Deny and record |
| PB-S04-AC08 | Upstream attempts arbitrary network access | Deny and record |
| PB-S04-AC09 | Mandatory execution budget is missing | Block preflight |
| PB-S04-AC10 | Invocation exceeds its approved budget | Stop or fence execution |
| PB-S04-AC11 | Authorized retry follows a known safe failure | Use new attempt ID within cumulative budget |
| PB-S04-AC12 | Retry requested after uncertain external effects | Block pending reconciliation |
| PB-S04-AC13 | Owner revokes authority during execution | Cancel or fence |
| PB-S04-AC14 | Cancelled invocation returns late output | Reject stale output |
| PB-S04-AC15 | Capability returns clarification questions | Forward as noncanonical candidates |
| PB-S04-AC16 | Optional runtime is unavailable before execution | Report safe fallback eligibility |
| PB-S04-AC17 | Required invocation fails safely | Block affected operation |
| PB-S04-AC18 | Connection is lost after execution may have begun | Block if effects cannot be established |
| PB-S04-AC19 | Receipt identifies a different artifact digest | Reject evidence and block |
| PB-S04-AC20 | Runtime adapter changes | Preserve the public Grimoire skill interface |

### 8.4 PB-S05 — Authority and Authorization Contract

Option C — human-governed delegated authority. Authority originates in verified human decisions or previously authorized policy mechanism. Agent performs approved actions, not self-grant/renew/approve. Runtime enforcement and verification evidence do not constitute human approval.

| Independent gate | Purpose |
|---|---|
| Dependency approval | Exact dependency and reviewed provenance. |
| Binding approval | Exact declaration revision. |
| Acquisition authorization | Acquisition of specifically reviewed artifacts. |
| Resolution authorization | Resolve within approved project scope. |
| Invocation authorization | Execute exact bounded capability. |
| Result validation | Establish applicable candidate contract checks. |
| Artifact mutation authorization | Specified Grimoire-controlled update. |
| Human acceptance | Material decisions/evaluated deliverables as required. |
| Integration authorization | Protected Git integration. |
| Release authorization | Specified publishing/distribution. |

One human approval can cover multiple gates only when each gate and its scope is explicitly identified. No gate automatically conflates with another.

**Authorization record:** schemaVersion, authorizationId, authoritySource, authorizedBy, authorizedSubject, approvalEvidenceRef, projectScope, taskScope, operationScope, artifactIdentity, bindingIdentity, dependencyIdentity, policyRef, permissions, constraints, delegationPolicy, parentAuthorizationRef, issuedAt, validFrom, expiresAt where required, derived status. Relevant fields mandatory per operation; invocation requires exact binding and dependency identity; native documentation review need not reference upstream. Evidence must establish issuer/subject and actual grant; neither self-asserted approval nor a plausible issuer name/signature field suffices. Identity authentication/storage design deferred.

Effective permissions default deny, intersect mandatory host/security, reviewed project policy, binding/task, human authority and runtime constraints. Reject unrelated grant union, read-to-write escalation, project/path expansion, alternate accounts/runtime bypass or identity substitution. Only explicitly permitted delegation, verified subset of originating subject/scope, finite validity not outliving parent, cumulative budgets and identity accountability, further delegation only if explicitly allowed, cascade revocation. Trusted enforcement establishes derived grants; agent document cannot mint authority.

Lifecycle requested (no authority) → granted (verified exact scope) → active (valid and within constraints) → expired/revoked/superseded. Status derived from evidence, not self-declared. Finite enforceable operational execution validity; historical architecture ratifications distinct. Renew/expand via appropriately reviewed new grant, preserve history. Validate subject/request, applicable grant and evidentiary issuer/identity, exact project/task/binding/dependency/artifact, policy/permission, parent chain, validity/revocation/supersession/limits, calculate intersection, check whole operation, issue explicit decision/evidence. Revalidate at execution/effect/commitment. Local resolver never auto-requests network; block if current trusted authority cannot be established.

**Authority decision:** decisionId, authorizationRef, subject, operation, status, effectivePermissions, reasonCode, evaluatedAt, evidenceRef. Status: AUTHORIZED, MISSING, DENIED, INVALID, STALE, EXPIRED, REVOKED, SUPERSEDED; only AUTHORIZED for exact evaluated scope permits operation, subject to independent gates and continuing validity. Material source/digest, binding, task expansion, permissions, runtime enforcement, artifact, validity/budget increase or delegation/subject change requires review and applicable new approval. Mandatory restrictions narrow immediately; permissive changes cannot expand grant automatically.

Revocation invalidates affected child grants and future actions, cancels/fences active executions, rejects late results, reconciles observed/uncertain effects and records evidence. Does not undo accepted/committed work; remediation or rollback separately authorized. Humans retain material scope/design decisions, independent acceptance, integration and release. Agent suggests, plans, executes within approved scope, verifies with trusted checks; cannot self-approve, infer silence or substitute automated review. Audit issuance, delegation, evaluations, denied escalation, old/new revisions, expiry, revocation/reconciliation; sanitize private data and do not trust agent-generated evidence as authority merely by Git placement. Pilot restriction: advisory question/recommendation only after separate invocation grant; no own decisions, writes, dispatch, scope expansion or GitHub publication. Identity providers, validity values, propagation and grant storage remain undecided.

#### Ratified decisions

| ID | Decision |
|---|---|
| PB-S05-D01 | Adopt verified human-governed authority with logically distinct approval and operational authorization gates. |
| PB-S05-D02 | Use versioned authorization records bound to exact subjects, scope, policy, artifacts and dependency identities. |
| PB-S05-D03 | Enforce permission intersection, default deny and independent authorization validation. |
| PB-S05-D04 | Permit only explicitly authorized, scope-bounded delegation with inherited validity and revocation. |
| PB-S05-D05 | Adopt finite operational validity, explicit authorization lifecycle, reauthorization and revocation fencing. |
| PB-S05-D06 | Preserve independent human acceptance, attributable authority evidence and mandatory repository and security restrictions. |

#### Ratified supplemental requirements

| ID | Requirement | Parent decision(s) / requirement(s) |
|---|---|---|
| PB-S05-R01 | Operational authority must originate from verified human decisions or previously authorized policy mechanisms. | PB-D06-R01 |
| PB-S05-R02 | Grimoire must independently enforce authority boundaries. | PB-D06-R02 |
| PB-S05-R03 | Distinct approval, authorization, validation, acceptance and integration gates must remain independently identifiable. | PB-D06-R03 |
| PB-S05-R04 | Combined approvals must explicitly identify each authorized gate and its applicable scope. | PB-D06-R03 |
| PB-S05-R05 | Authorization records must identify verified issuers, accountable subjects and permitted operations. | PB-D06-R01, R14 |
| PB-S05-R06 | Authorization must bind to exact relevant scope, artifact revisions, digests and dependency identities. | PB-D06-R05 |
| PB-S05-R07 | Effective permissions must be the intersection of applicable authorized scope and mandatory restrictions. | PB-D06-R04, R15 |
| PB-S05-R08 | Agents must not independently grant, renew, expand or approve their own authority. | PB-D06-R06 |
| PB-S05-R09 | Delegation must be explicitly permitted and remain within originating authority. | PB-D06-R07 |
| PB-S05-R10 | Derived authority must inherit applicable parent validity, constraints and revocation. | PB-D06-R07, R11 |
| PB-S05-R11 | Untrusted repository content, generated results and issue descriptions must not independently authorize operations. | PB-D06-R08 |
| PB-S05-R12 | Authorization validity must be established from verified evidence rather than self-asserted status. | PB-D06-R09 |
| PB-S05-R13 | Operational execution grants must have finite, enforceable validity constraints. | PB-D06-R09, PB-D05-R09 |
| PB-S05-R14 | Missing, invalid, stale, expired, revoked or superseded authority must block affected operations. | PB-D06-R09 |
| PB-S05-R15 | Material changes to authorized scope, identity or permissions must require appropriate reapproval. | PB-D06-R10 |
| PB-S05-R16 | Authority must be revalidated at relevant execution, effect and commitment boundaries. | PB-D06-R09, R11 |
| PB-S05-R17 | Revocation must prevent affected further actions, fence execution and require reconciliation of uncertain effects. | PB-D06-R11 |
| PB-S05-R18 | Material human decisions must remain unresolved until explicitly decided by an authorized human. | PB-D06-R12 |
| PB-S05-R19 | Automated reviews, validation and agent recommendations must not substitute for mandatory human approval. | PB-D06-R13 |
| PB-S05-R20 | Authorization events and rejected operations must produce attributable, sanitized audit evidence. | PB-D06-R14 |
| PB-S05-R21 | Local authority must never override mandatory host restrictions or protected repository controls. | PB-D06-R15 |
| PB-S05-R22 | Historical authorization records must remain traceable, and material renewals or expansions must not silently alter prior approvals. | PB-D06-R10, R14 |

#### Ratified supplemental acceptance scenarios (not executed)

| ID | Scenario | Expected outcome |
|---|---|---|
| PB-S05-AC01 | Verified human grants an explicitly scoped operation | Establish grant |
| PB-S05-AC02 | Agent creates its own approval record | Reject authority claim |
| PB-S05-AC03 | Binding approval is presented as invocation authorization | Block invocation |
| PB-S05-AC04 | Human explicitly authorizes multiple identified gates | Validate each authorized gate independently |
| PB-S05-AC05 | Unverified issuer or execution subject is presented | Reject |
| PB-S05-AC06 | Artifact digest differs from approved identity | Reject stale authority |
| PB-S05-AC07 | Agent attempts to exceed approved write scope | Deny operation |
| PB-S05-AC08 | Agent combines unrelated grants to expand scope | Reject expanded authority |
| PB-S05-AC09 | Explicitly authorized bounded delegation is requested | Permit verified child grant |
| PB-S05-AC10 | Child grant exceeds parent permissions or validity | Reject delegation |
| PB-S05-AC11 | Upstream artifact contains apparent authorization instructions | Treat as untrusted |
| PB-S05-AC12 | Approval evidence cannot be verified | Block affected operation |
| PB-S05-AC13 | Execution grant lacks enforceable validity limits | Reject grant eligibility |
| PB-S05-AC14 | Authorization expires before invocation | Block |
| PB-S05-AC15 | Dependency identity changes after approval | Require reapproval |
| PB-S05-AC16 | Authorization changes between execution and result commitment | Reject unauthorized commitment |
| PB-S05-AC17 | Parent authority is revoked during delegated execution | Invalidate affected child authority and cancel or fence execution |
| PB-S05-AC18 | Material clarification question remains unanswered | Preserve unresolved status |
| PB-S05-AC19 | Automated verification succeeds without required human approval | Integration remains blocked |
| PB-S05-AC20 | Agent attempts unauthorized permission escalation | Reject and record attributable evidence |
| PB-S05-AC21 | Local grant conflicts with GitHub branch protection | Preserve repository protection |
| PB-S05-AC22 | Agent attempts to renew expired authority by editing historical records | Reject and require new authorization |

### 8.5 PB-S06 — Output Normalization and Ownership Contract

Option C — upstream contributes untrusted candidates; native Grimoire manages artifacts; humans make material decisions. Grimoire artifact ownership is not third-party IP ownership.

**Candidate output:** schemaVersion, outputId, invocationId, attemptId, bindingIdentity, dependencyIdentity, receiptRef, inputRevision, artifactType, outputContractRef, candidateContentRef, candidateDigest, targetArtifactRef (where applicable), baseRevision (expected revision/digest), provenanceRef. Derive origin from attributable actual receipt, not self-asserted approved/verified/testsPassed fields. Stale, cancelled, unsafe, unclear-effect or ineligible outputs cannot advance.

**Normalization result:** outputId, normalizationContractRef, normalizedContentRef, normalizedDigest, mappingEvidenceRef, diagnostics, status. Map supported structures to versioned reviewed native contracts, reconcile identities, preserve material meaning, uncertainty and unresolved questions, preserve origin and evidence limits; reject unauthorized scope, invented requirements/answers/task identities/evidence, silent deltas, embedded executable instructions or lossy meaning. Distinguish claims from independent checks.

Native artifacts: questions.md candidate questions/rationale/dependencies; proposal.md candidate scope; capability specs and reviewed delta grammar; design.md alternatives/risks; plan.md checkpoint candidates (not execution authorization); canonical tasks.json task DAG, generated tasks.md never separately edit; verification evidence suggestions not trusted passes. Examples do not approve new bindings. Maintain schema/manifest/revision rules.

Validation: applicable structural, semantic, identity, traceability, scope, consistency and evidence checks; deterministic validation when supported, uncertain semantic claims require review not false verified status. Lifecycle: received → provenance established → normalized → validated → reconciled → authorized staged draft → applicable accepted exact revision → separately authorized protected integrated. No stage grants next stage automatically. Git canonical; upstream-native / GitHub issues coordination, not competing authoritative requirements. Validation/receipt does not grant mutation or acceptance.

Reconciliation: expected current target revision and digest; matching base may stage only with authorization; changed base reconcile/revalidate; conflict block; propose explicit reviewed delta for ratified requirements; reject/reconcile invalid graph; stale approval reapprove; no duplicate incorporation; same output ID with conflicting content reject. Material changed candidate requires fresh applicable review. Upstream cannot directly modify/publish canonical artifacts even if isolated mutating mode. Grimoire staging of intended interdependent set consistent; failure leaves existing canonical set intact. Before staging/commit revalidate target revision and current authority; concurrent changes reconcile/block. Protected integration distinct from acceptance. Transaction/lock/workspace mechanisms deferred.

Output provenance: origin identity, invocation/attempt, authority/scope references, original content ID/digest, normalization contract/digest, applicable check IDs/outcomes/limits, expected/evaluated base, resulting artifact identity if available, acceptance reference if applicable, Git revision/integration evidence if available. Distinguish original, transformation and human decision. Protect confidential prompts/logs/secrets and applicable retention; block/reject where required provenance unavailable.

| Disposition | Meaning |
|---|---|
| VALIDATED | Applicable candidate checks completed. |
| RECONCILIATION_REQUIRED | Material difference or new base needs reconciliation. |
| REVIEW_REQUIRED | Human review of semantic/material decision needed. |
| STAGED | Authorized draft prepared. |
| REJECTED | Cannot incorporate evaluated content. |
| BLOCKED | Security, authority, provenance or unresolved effects prevent progression. |

These are processing states, not PB-S04 outcomes or PB-S05 authorization verdicts. Optional ordinary malformed output reject, safe disclosed fallback possibly eligible; required invalid block; direct canonical mutation/security escalation block; unverifiable provenance reject/block; late cancelled/superseded output reject; uncertain effects block pending reconciliation; failed validation/staging preserves original canonical artifacts. External publication only via independently authorized native mechanism; conflicts with tracker resolved against Git. Pilot question outputs noncanonical, compare already ratified decisions to avoid reopening, human presents/answers genuinely unresolved questions and Grimoire controls questions.md. Exact mapping implementation, serialization and retention periods deferred.

#### Ratified decisions

| ID | Decision |
|---|---|
| PB-S06-D01 | Maintain Grimoire-owned canonical artifacts and treat every upstream output initially as a noncanonical candidate. |
| PB-S06-D02 | Adopt versioned candidate and normalization contracts with preserved semantics, uncertainty and integrity identities. |
| PB-S06-D03 | Require independent provenance, structural, semantic, identity, traceability, scope and consistency validation. |
| PB-S06-D04 | Require revision-aware reconciliation, explicit reviewed deltas, duplicate prevention and consistent authorized draft staging. |
| PB-S06-D05 | Preserve distinct mutation, validation, human acceptance, integration and external publication boundaries. |
| PB-S06-D06 | Adopt attributable transformation provenance, confidentiality controls and established fail-closed output dispositions. |

#### Ratified supplemental requirements

| ID | Requirement | Parent decision(s) / requirement(s) |
|---|---|---|
| PB-S06-R01 | Git-managed Grimoire artifact contracts must remain authoritative. | PB-D07-R01 |
| PB-S06-R02 | All upstream outputs must initially remain untrusted, noncanonical candidates. | PB-D07-R02 |
| PB-S06-R03 | Candidates must have attributable identity and invocation provenance. | PB-D07-R03 |
| PB-S06-R04 | Candidate eligibility must depend on valid invocation outcome, receipt evidence and applicable authority. | PB-D05-R10–R12, PB-D06-R09 |
| PB-S06-R05 | Candidate output must be normalized through a versioned native artifact contract. | PB-D07-R04 |
| PB-S06-R06 | Normalization must preserve material meaning, uncertainty and qualifications. | PB-D07-R05 |
| PB-S06-R07 | Normalization must not invent requirements, decisions, identities or verification evidence. | PB-D07-R05–R07 |
| PB-S06-R08 | Candidate and normalized representations must retain independently traceable integrity identities. | PB-D07-R03, R15 |
| PB-S06-R09 | Applicable structural, semantic, traceability, scope and consistency validation must precede staging. | PB-D07-R06 |
| PB-S06-R10 | Claims requiring independent verification must not be treated as trusted evidence solely because upstream output asserts them. | PB-D07-R05–R06 |
| PB-S06-R11 | Canonical artifact identifiers and dependency graphs must remain Grimoire-managed. | PB-D07-R07 |
| PB-S06-R12 | Upstream capabilities must not directly mutate or publish canonical artifacts. | PB-D07-R08, R13 |
| PB-S06-R13 | Changes to ratified requirements must be represented as explicit reviewed deltas. | PB-D07-R09 |
| PB-S06-R14 | Candidates must be reconciled against the expected current target artifact revision. | PB-D07-R10 |
| PB-S06-R15 | Duplicate incorporation and conflicting candidate identities must be prevented. | PB-D07-R10–R11 |
| PB-S06-R16 | Authorized interdependent draft changes must be staged consistently without partial canonical modification. | PB-D07-R11 |
| PB-S06-R17 | Artifact and authority validity must be reevaluated before relevant mutation and integration. | PB-D06-R09–R11, PB-D07-R10 |
| PB-S06-R18 | Validation, draft staging, human acceptance and integration must remain distinct. | PB-D07-R12 |
| PB-S06-R19 | External publication must use separately authorized Grimoire-controlled mechanisms. | PB-D07-R13 |
| PB-S06-R20 | External tracker and upstream-native records must remain noncanonical. | PB-D07-R14 |
| PB-S06-R21 | Output provenance and transformation evidence must remain attributable within applicable privacy and retention boundaries. | PB-D07-R15 |
| PB-S06-R22 | Rejected, stale, unsafe or uncertain outputs must follow established invocation, authority and dependency failure policies. | PB-D07-R16 |

#### Ratified supplemental acceptance scenarios (not executed)

| ID | Scenario | Expected outcome |
|---|---|---|
| PB-S06-AC01 | Upstream returns structured candidate output | Retain noncanonical candidate status |
| PB-S06-AC02 | Candidate lacks attributable invocation provenance | Reject or block |
| PB-S06-AC03 | Candidate references a mismatched dependency identity | Reject |
| PB-S06-AC04 | Output arrives after invocation cancellation | Reject stale output |
| PB-S06-AC05 | Supported upstream structure is normalized | Produce native artifact candidate |
| PB-S06-AC06 | Normalization removes an important qualification | Reject or reconcile |
| PB-S06-AC07 | Candidate invents a human decision | Reject invented decision |
| PB-S06-AC08 | Normalized content changes after validation | Require revalidation |
| PB-S06-AC09 | Candidate contains invalid requirement identifiers | Reject or reconcile |
| PB-S06-AC10 | Upstream claims tests passed without trusted evidence | Mark claims unverified |
| PB-S06-AC11 | Candidate introduces circular task dependencies | Reject invalid graph |
| PB-S06-AC12 | Upstream attempts direct `questions.md` modification | Deny and record violation |
| PB-S06-AC13 | Candidate proposes changing a ratified requirement | Prepare explicit proposed delta for review |
| PB-S06-AC14 | Base artifact changes before staging | Reconcile or block |
| PB-S06-AC15 | Same candidate is submitted twice | Prevent duplicate incorporation |
| PB-S06-AC16 | Multi-artifact staging fails partway | Preserve original canonical artifacts |
| PB-S06-AC17 | Authorization is revoked before artifact mutation | Block mutation |
| PB-S06-AC18 | Validation succeeds without mandatory human acceptance | Retain draft status |
| PB-S06-AC19 | Upstream attempts direct GitHub publication | Reject unauthorized publication |
| PB-S06-AC20 | External tracker conflicts with canonical requirements | Preserve Git authority and reconcile |
| PB-S06-AC21 | Output evidence contains confidential information | Apply approved protection and retention controls |
| PB-S06-AC22 | Candidate has uncertain external effects | Block pending reconciliation |

### 8.6 PB-S07 — Distribution and Provenance Contract

Option C — standalone core, optional upstream capability delivery independently managed. Native implementation dependencies are distinct from upstream skill-framework capabilities and remain governed by existing dependency policies.

Distribution classes: standalone Grimoire package (native CLI/core, skills, schemas, governance, references, license docs); opt-in exact artifact delivery; future offline pack; future approved mirror; informational docs/references. No automatic install/init/native-operation acquisition or bundling of referenced upstream skill artifacts. Exclude unapproved binding artifacts, local project store, private instructions, sensitive logs/credentials and private records from default distribution. No package, registry, mirror or offline pack authorized now.

**Manifest:** schemaVersion, distributionId, distributionClass, distributionVersion, sourceIdentity, components, artifacts, dependencyClosure (when applicable), licenseRecords, provenanceRefs. Each artifact inventory entry: artifactPath (safe package-relative), componentId, sourceRef, sha256 (original distributed bytes), artifactRole. All payload files including notices declared. Separate completed package digest and approved manifest identity in release record; no recursively self-referential package hash. Package verification rejects unsafe/duplicate paths or unsupported types, undeclared supporting content, altered original bytes, substituted revision, missing licensing/provenance. Match against trusted reviewed expected identity, not self-declared hashes. Signing, attestation, trust-root, formal SBOM and packaging formats not selected.

**Dependency provenance:** provenanceId, dependencyIdentity (repository, immutable revision, path, digest), sourceEvidenceRef, dependencyClosure, licenseRecordRef, reviewEvidenceRef, deliverySource, deliveryIntegrityRef, acquisitionRecordRef. Keep original source distinct from mirror/pack delivery. Matching content alone does not prove original source, licensing or permission. Each mirror/offline pack preserves exact identities, bytes, complete closure, license/notice and delivery provenance; independently authorized acquisition/delivery and current eligibility/policy required, no bypass of revocation or local-first controls. Repackaging can preserve allowed bytes, never silently normalize content. Use PB-S03 explicit acquisition, staging, verification, complete-closure promotion; availability is never invocation authority.

**License record:** licenseRecordId, componentIdentity, licenseIdentifier (or license description), licenseArtifactRef (including exact identity/integrity), noticeRefs, reviewedUseScope, reviewStatus, reviewEvidenceRef, restrictions. IDENTIFIED = identification only; REVIEWED = exact intended use of exact component reviewed; UNRESOLVED = uncertain conditions; BLOCKED = not eligible for proposed distribution. Identifier alone not review. Subject to applicable notices and licensing rules. Native Apache-2.0 does not override independent upstream terms; use review does not automatically approve redistribution; new revision/changed terms need applicable review. Unresolved licensing/provenance/redistribution blocks affected distribution. Pilot recorded MIT license and digest retained; no fresh legal determination or redistributed pack.

Independent framework release, exact binding revision, immutable upstream revision, optional pack version/digest and use-specific licensing review. No silent pin changes from new upstream or Grimoire release; reviewed upgrade and authorized acquisition. Superseded/retired/revoked/compromised dependency no affected eligibility; quarantine where necessary and retain history. Distribution withdrawal restricts controlled channels, does not guarantee removal of external downloaded copies; remediation separately authorized.

**Release record:** releaseId, distributionIdentity, packageDigest (completed bytes), manifestIdentity (exact digest), verificationEvidenceRefs, licenseReviewRefs, authorizationRef, destination, publicationEvidenceRef where applicable, status. Gates: inventory, complete payload integrity/provenance, licensing, standalone functionality, required CI, existing release-readiness including applicable authorized disposable runtime smoke, independent human review, separately scoped release authority for exact package and destination. No publication merely due to matching digest/CI or Phase B completion. Protect private data/confidential material and retention constraints, no release of internal project material. Native standalone pilot remains optional/advisory, not bundled, explicit acquisition, redistribution purpose review plus release authorization and separate invocation. Package/release tooling/channel decisions deferred.

#### Ratified decisions

| ID | Decision |
|---|---|
| PB-S07-D01 | Preserve standalone Grimoire distribution with independently managed, opt-in upstream dependency delivery classes. |
| PB-S07-D02 | Require versioned distribution manifests and complete component and artifact inventories. |
| PB-S07-D03 | Adopt attributable source provenance, original-byte integrity verification and purpose-specific licensing review records. |
| PB-S07-D04 | Permit future mirrors and offline packs only through separately authorized delivery under existing acquisition and resolution contracts. |
| PB-S07-D05 | Preserve independent versioning, reviewed upgrades, retirement, revocation and historical provenance. |
| PB-S07-D06 | Require exact package-bound release records, explicit publication authorization and existing release-readiness gates. |

#### Ratified supplemental requirements

| ID | Requirement | Parent decision(s) / requirement(s) |
|---|---|---|
| PB-S07-R01 | Grimoire must remain independently distributable and usable without upstream skill dependencies. | PB-D08-R01 |
| PB-S07-R02 | Grimoire-owned content must remain distinguishable from optional third-party capability artifacts. | PB-D08-R02 |
| PB-S07-R03 | Referenced upstream skill artifacts must not enter the default distribution automatically. | PB-D08-R03 |
| PB-S07-R04 | Standalone installation and native operation must not implicitly acquire upstream dependencies. | PB-D08-R03–R04 |
| PB-S07-R05 | Every distribution must have a versioned manifest with explicit component and artifact inventories. | PB-D08-R05, R13 |
| PB-S07-R06 | Distributed artifacts must retain exact source identities and original-byte integrity records. | PB-D02-R01–R03, PB-D08-R05 |
| PB-S07-R07 | All acquired or distributed upstream dependencies must retain attributable source and delivery provenance. | PB-D08-R05, R09 |
| PB-S07-R08 | Applicable licensing records and required notices must be preserved. | PB-D08-R06 |
| PB-S07-R09 | Grimoire licensing must not be represented as overriding third-party licensing terms. | PB-D08-R07 |
| PB-S07-R10 | Licensing review must identify the exact reviewed component and intended use. | PB-D08-R05, R08 |
| PB-S07-R11 | Unresolved licensing, provenance or redistribution obligations must block affected distribution. | PB-D08-R08 |
| PB-S07-R12 | Package verification must reject undeclared, unsafe or integrity-failed payload artifacts. | PB-D04-R07, PB-D08-R13 |
| PB-S07-R13 | Package identities and integrity expectations must be anchored to trusted, reviewed evidence. | PB-D08-R05, R13 |
| PB-S07-R14 | Optional dependency acquisition must require explicit authorization and verified staged delivery. | PB-D08-R04, PB-S03-R05–R06 |
| PB-S07-R15 | Offline packs and mirrors must preserve reviewed source identities, artifact bytes and closure. | PB-D08-R09 |
| PB-S07-R16 | Grimoire releases, capability bindings and upstream dependency revisions must remain independently versioned and reviewed. | PB-D08-R10 |
| PB-S07-R17 | Successful installation or distribution must not grant upstream invocation authority. | PB-D08-R11 |
| PB-S07-R18 | Retirement, revocation and quarantine must prevent affected eligibility while preserving historical records. | PB-D08-R12 |
| PB-S07-R19 | Release records must bind exact package and manifest identities to attributable verification evidence. | PB-D08-R13 |
| PB-S07-R20 | Publication must require explicit release authority for the exact package and approved destination. | PB-D08-R14 |
| PB-S07-R21 | Existing release-readiness, security and repository governance gates must remain applicable. | PB-D08-R14–R15 |
| PB-S07-R22 | Distribution and provenance records must protect confidential information and applicable retention boundaries. | PB-D07-R15, PB-D08-R15 |

#### Ratified supplemental acceptance scenarios (not executed)

| ID | Scenario | Expected outcome |
|---|---|---|
| PB-S07-AC01 | Grimoire installed without upstream skills | Native functionality remains available |
| PB-S07-AC02 | Distribution references multiple upstream frameworks | No automatic bundling or acquisition |
| PB-S07-AC03 | Standalone package includes an undeclared upstream artifact | Reject package composition |
| PB-S07-AC04 | Distribution manifest omits an included supporting file | Reject incomplete inventory |
| PB-S07-AC05 | Distributed artifact differs from its approved SHA-256 digest | Reject artifact or package |
| PB-S07-AC06 | Matching bytes are delivered under a substituted source revision | Reject identity substitution |
| PB-S07-AC07 | Third-party notice is missing | Block affected distribution |
| PB-S07-AC08 | Upstream component has a distinct license | Preserve applicable terms |
| PB-S07-AC09 | New upstream revision changes licensing terms | Require new applicable review |
| PB-S07-AC10 | Internal use was reviewed but redistribution remains unresolved | Block redistribution |
| PB-S07-AC11 | Package includes an unsafe or ambiguous artifact path | Reject package |
| PB-S07-AC12 | Package provides hashes without trusted expected integrity evidence | Reject unestablished package authenticity or integrity |
| PB-S07-AC13 | User authorizes acquisition of an approved optional dependency | Permit staged, verified acquisition |
| PB-S07-AC14 | Offline pack contains the exact reviewed dependency closure | Permit acquisition subject to authority and policy |
| PB-S07-AC15 | Mirror provides modified artifact bytes | Reject and quarantine affected content |
| PB-S07-AC16 | Upstream framework publishes a new release | Preserve existing approved dependency revision |
| PB-S07-AC17 | Optional dependency is successfully installed | Invocation remains independently unauthorized |
| PB-S07-AC18 | Previously approved dependency is revoked | Prevent affected future use and preserve history |
| PB-S07-AC19 | Package digest differs from the reviewed release record | Block release |
| PB-S07-AC20 | Agent attempts publishing without explicit release authority | Reject publication |
| PB-S07-AC21 | Package passes integrity verification but required release gates remain incomplete | Release remains blocked |
| PB-S07-AC22 | Distribution contains credentials or confidential internal records | Block distribution pending remediation |

## 9. PB-S08 — ratified verification traceability contract

Ratified December 22, 2026: all six decisions and the complete crosswalk from the private PB-S08 matrix. Completion is specification-level, not performance, test execution or independent validation of the integrated review revision.

### Ratified decisions

- PB-S08-D01 — Preserve every original and supplemental identifier/wording; maintain a bidirectional many-to-many crosswalk against the authoritative ratification records.
- PB-S08-D02 — Assign one stable proposed verification check identifier per requirement (V-<requirement ID>); record any additional assertion needed when a ratified scenario provides only partial coverage. Check IDs do not authorize or register executable checks.
- PB-S08-D03 — Distinguish static specification verification (Phase B), future synthetic/fake-runtime contract verification (Phase C) and actual controlled runtime verification (Phase D); separately authorize and verify actual distribution/release. A test may later cover multiple checks; no check may disappear in aggregation.
- PB-S08-D04 — Bind future verification evidence to evaluated revision/digest, fixture, approved scope, trusted check identity, runtime where relevant, outcomes, limitations and observable effects; enforce current authorization and independent human review. Receipt or self-report alone is not sufficient.
- PB-S08-D05 — Require complete identifiers, bidirectional traceability, explicit check expectations, semantic review, documented gaps and no invented pass results before specification integration readiness; missing/unverified evidence remains visible and blocks any affected future verification gate.
- PB-S08-D06 — Preserve ratified pilot and native standalone behavior, existing governance and release-readiness gates. Changes to approved requirements/scenarios or material design refinements require explicit review/ratification; separate authorization is required for a documentation-only PR, implementation, actual runtime verification, publication or release.

### Coverage and evidence status

| Series | Requirements | Acceptance scenarios |
|---|---:|---:|
| PB-D01–PB-D08 | 93 | 91 |
| PB-S02 | 16 | 16 |
| PB-S03 | 18 | 18 |
| PB-S04 | 20 | 20 |
| PB-S05 | 22 | 22 |
| PB-S06 | 22 | 22 |
| PB-S07 | 22 | 22 |
| PB-S08 (verification crosswalk only) | 0 | 0 |
| **Total** | **213** | **211** |

PB-D01 has a separate unnumbered pilot verification entry. 213 distinct planned check identifiers; 475 requirement-to-scenario associations and reverse index in Appendix A. Structural coverage is complete: no orphan identifiers. A crosswalk link may be contextual or partial, so it is not proof that the linked scenario demonstrates every clause. No test executed. Owner ratified the proposed design and matrix, but exact-revision independent review of semantic coverage/contract reconciliation and any future actual check evidence remain necessary. Future fixture and executable trusted-check registration are not selected. All actual evidence remains pending and cannot be inferred from planned checks. Existing release-readiness gate including applicable authorized disposable runtime smoke remains in place.

## 10. Final consolidation review and governance

- [x] PB-D01–PB-D08 ratified.
- [x] PB-S02–PB-S07 ratified and assembled into unified specification.
- [x] PB-S08-D01–D06 and 213-requirement / 211-scenario verification matrix ratified.
- [x] PB-S01 consolidation r2 prepared with original IDs and wording, 120 supplemental requirement and scenario rows each, plus appendix crosswalk.
- [x] Prior explicit authorization created tracking issue #30; no issue mutation requested here.
- [x] Correct PB-RV01 and PB-RV02 in r2.1; reverify headings, restored parent references, all IDs, normative and scenario wording, and the unchanged traceability matrix.
- [x] Owner approved the corrected r2.1 final specification baseline for proposed documentation integration.
- [x] Three-file documentation-only scope ratified and PR referencing #30 separately authorized.
- [ ] Review exact proposed diff, required human review and applicable CI, and protected integration; preserve manifest-bound foundation history. Any changes require reviewed revision and appropriate reconciliation.
- [ ] Separately review scope and authorize Phase C; no implementation approved by design ratification.
- [ ] Separately review and authorize Phase D, actual distribution or release.

| Phase | Status |
|---|---|
| A — skill consolidation | Previous merge #29 and prior post-merge CI verified |
| B — dependency and capability contracts | All decisions/refinements ratified; PB-S01 r2.1 approved for documentation integration; exact diff review, CI and protected Git integration remain separate gates |
| C — resolver/adapter implementation | Deferred, no execution authorization |
| D — actual runtime invocation and verification | Deferred, no execution authorization |
| Distribution/release | Not authorized |

This owner-approved specification is not an execution receipt or implementation, distribution or release authorization. Original normative rows and supplemental registers are preserved in r2.1. Structural ID and matrix checks cannot independently attest to all semantic nuances or original ratification fidelity. Independent human review remains an explicit gate. A material gap or different choice requires separate review/ratification; no silent change to the 213 requirements or 211 accepted scenarios is permitted.

---

## Appendix A — PB-S08 ratified verification traceability matrix

The following embeds the ratified crosswalk and verification planning content from the ratified PB-S08 matrix. Status markers have been advanced to reflect owner ratification; the forward/reverse rows, planned check descriptions and six decision statements are retained. Ratification is not execution or verification evidence.


### Matrix source and status

**Tracking issue:** [outsoarph/grimoire #30](https://github.com/outsoarph/grimoire/issues/30)

**Revision:** Ratified specification-level matrix, 2026-12-22 (Asia/Manila); embedded in r2.1

**Authority:** Specification-level verification planning only. Documentation-only PR scope authorized; no implementation, acquisition, invocation, distribution, release or merge authorized. Phases C and D deferred.

### A.1 Scope and source of truth

This crosswalk preserves PB-D01–PB-D08 and PB-S02–PB-S07 as ratified by the owner. Original PB-D02–PB-D08 identifiers and requirements/scenarios are sourced from the consolidated Phase B design draft. Supplemental series use the exact identifiers ratified in PB-S02–PB-S07. The check descriptions are ratified planned verification summaries, not replacements for the normative wording or acceptance scenarios. PB-D01 is a pilot selection without a separately numbered requirement or scenario series.

The related scenario column is a many-to-many traceability cross-reference: a link can be direct OR contextual/partial. It does not assert that a linked scenario alone proves the entire requirement. Each requirement has a distinct proposed check ID and explicit planned behavior to evaluate, including facets not covered by its linked scenario. Check IDs are planning identifiers, not registered/executable test IDs or receipts. No additional normative requirements or ratified scenarios are created by this matrix. Human review is required for semantic correctness and completeness of every mapping and check.

### A.2 Structural coverage summary

| Register | Requirements | Scenarios | Requirements mapped | Scenarios linked |
|---|---:|---:|---:|---:|
| PB-D02 — Versioning and integrity | 9 | 7 | 9/9 | 7/7 |
| PB-D03 — Dependency policy | 10 | 10 | 10/10 | 10/10 |
| PB-D04 — Resolution policy | 13 | 13 | 13/13 | 13/13 |
| PB-D05 — Invocation model | 15 | 15 | 15/15 | 15/15 |
| PB-D06 — Authority model | 15 | 15 | 15/15 | 15/15 |
| PB-D07 — Output ownership | 16 | 16 | 16/16 | 16/16 |
| PB-D08 — Distribution strategy | 15 | 15 | 15/15 | 15/15 |
| PB-S02 — Capability binding declaration | 16 | 16 | 16/16 | 16/16 |
| PB-S03 — Dependency resolution | 18 | 18 | 18/18 | 18/18 |
| PB-S04 — Capability invocation | 20 | 20 | 20/20 | 20/20 |
| PB-S05 — Authority and authorization | 22 | 22 | 22/22 | 22/22 |
| PB-S06 — Output normalization and ownership | 22 | 22 | 22/22 | 22/22 |
| PB-S07 — Distribution and provenance | 22 | 22 | 22/22 | 22/22 |
| **Total** | **213** | **211** | **213/213** | **211/211** |

Unique requirement-to-scenario link count: 475. All 213 requirement identifiers have a proposed verification check and related scenario(s); all 211 scenario identifiers have at least one requirement association. All planned checks are **NOT RUN**. Structural completeness is not semantic validation or behavioral coverage.

### A.3 Ratified PB-S08 decisions

- PB-S08-D01 — Preserve every original and supplemental identifier/wording; maintain a bidirectional many-to-many crosswalk against the authoritative ratification records.
- PB-S08-D02 — Assign one stable proposed verification check identifier per requirement (V-<requirement ID>); record any additional assertion needed when a ratified scenario provides only partial coverage. Check IDs do not authorize or register executable checks.
- PB-S08-D03 — Distinguish static specification verification (Phase B), future synthetic/fake-runtime contract verification (Phase C) and actual controlled runtime verification (Phase D); separately authorize and verify actual distribution/release. A test may later cover multiple checks; no check may disappear in aggregation.
- PB-S08-D04 — Bind future verification evidence to evaluated revision/digest, fixture, approved scope, trusted check identity, runtime where relevant, outcomes, limitations and observable effects; enforce current authorization and independent human review. Receipt or self-report alone is not sufficient.
- PB-S08-D05 — Require complete identifiers, bidirectional traceability, explicit check expectations, semantic review, documented gaps and no invented pass results before specification integration readiness; missing/unverified evidence remains visible and blocks any affected future verification gate.
- PB-S08-D06 — Preserve ratified pilot and native standalone behavior, existing governance and release-readiness gates. Changes to approved requirements/scenarios or material design refinements require explicit review/ratification; separate authorization is required for a documentation-only PR, implementation, actual runtime verification, publication or release.

### A.4 Evidence and phase separation

| Stage | Planned scope | Evidence | Current status |
|---|---|---|---|
| Phase B | Static review of exact specification, source IDs, traceability, compatibility boundaries and unresolved choices | Ratification record, static crosswalk validation, independent review of proposed mappings and exact documentation diff | Structural coverage checked; semantic and owner review pending |
| Phase C | Future separately authorized synthetic fixtures, fake runtime, deterministic schema, resolver, policy, integrity, normalization and packaging-contract checks | Trusted test/check outcomes, fixture inputs, evaluated source revision/digest, relevant negative cases and isolation evidence | Deferred; NOT RUN |
| Phase D | Future separately authorized disposable real-runtime invocation, effect observations, compatible adapter enforcement, cancellation/fencing, provenance and native fallback | Exact dependency and binding identity, authorization, runtime/adapter revision, receipts, independent effect/test evidence and limitations | Deferred; NOT RUN |
| Actual distribution/release | Independently scoped package and provenance verification, applicable compliance review and existing release-readiness gates | Exact package/manifest digest, release review, CI and required authorized runtime smoke evidence, human approval and destination | Not authorized; NOT RUN |

Generic future evidence fields: proposed check ID, ratified requirement and scenario IDs, evaluated revision/digest, selected fixture and expected outcome, trusted registered check identity, scope/authorization reference, observed outcome, status (not run / pass / fail / blocked / inconclusive), evidence reference, limits, and independent review when required. A check cannot be reported as passed without actual evidence. Distinguish execution success from human acceptance, release readiness and integration authorization. Exact test files, fixture formats and trusted registry decisions remain deferred. A mock result never proves actual runtime compatibility.

#### PB-D01 pilot-specific verification (not a numbered ratified scenario)

Check the reviewed grim-clarify → mattpocock/skills grilling selection: approved commit 349eb107553f051004ac8fb48323ba4e0e804193 and recorded skill SHA-256 f0596f6b01bf15857a2f237f1243cb70e38663d6bf44f13955c83fb0263ca5bb; optional, advisory-only, explicit acquisition/invocation, no direct canonical writes, no delegation, safe disclosed fallback when eligible, security failure blocks, no default bundling. Source license identification MIT and recorded license digest 0e7ac423bf2c6e223b7c5b156f8cf72da49d748e56a1641402c31f22ad07dbb5 preserved; fresh digest, licensing or compatibility verification is not claimed. Review pilot restrictions in B, synthetic policy/interface checks in C, actual bounded invocation and trusted receipts in D if separately authorized.

### Semantic coverage review priorities

These areas have no single linked scenario proving every clause. Their planned checks explicitly supplement the related scenario(s) without modifying them:
- PB-D02-R03/R09: exact original bytes (e.g., newline/encoding changes); a valid digest does not imply licensing, trust or authorization.
- PB-D03-R07 and PB-D04-R12: attributable outcome, actual fallback/reason and typed resolution evidence, not just a success string.
- PB-D05-R09/R12 and PB-S04-R10/R17: enforce all applicable budgets and retry/cancellation policy; receipt actual identity and observed effects, not just an adapter's self-report.
- PB-D06-R03/R14 and PB-S05-R03/R20: explicitly separate gates and audit grant/delegation/revocation/rejected escalation attempts.
- PB-D07-R05/R15 and PB-S06-R06/R21: preserve uncertainty and qualifiers, trace provenance while protecting confidentiality and retention.
- PB-D08-R13 and PB-S07-R19: trusted package provenance and attributable release records, not only checksum or package verification.
- PB-S02-R10/R12/R13: enforceable budgets, candidate-only outputs and applicable licensing/provenance evidence; associated scenarios are contextual, not standalone proof of these complete requirements.
- PB-S03-R05/R17: explicitly separate authorization for acquisition, and verify actual sanitized attempt records.
- PB-S05-R22: preserve immutable historical grants and require reviewed new grants for renewal/expansion.
- PB-S06-R15/R16: duplicate/conflicting candidate identity checks and atomic interdependent staging failure checks.

The list highlights review priorities, not a declaration that other mapped checks are semantically complete. Owner/independent review should confirm all 213 planned assertions against exact ratified wording. Any missing behavior must be covered by a proposed verification assertion/fixture; material changes to ratified decisions require separate ratification.

### A.5 Forward requirement-to-scenario matrix

Every row's V- identifier is proposed, not executed. All related scenarios retain their existing identifiers; there is no implied one-to-one requirement/scenario correspondence.

#### PB-D02 — Versioning and integrity

Planned evidence layer: C: deterministic validation, original-byte and upgrade fixtures; D: verify actual consumed bytes where applicable.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-D02-R01 | PB-D02-AC-01, PB-D02-AC-03 | V-PB-D02-R01: Reject mutable refs and shortened revision aliases; accept exact reviewed commit only. |
| PB-D02-R02 | PB-D02-AC-01, PB-D02-AC-02 | V-PB-D02-R02: Require and compare SHA-256 for each consumed artifact. |
| PB-D02-R03 | PB-D02-AC-01, PB-D02-AC-02 | V-PB-D02-R03: Hash exact original bytes; newline and encoding differences must fail unless bytes match. |
| PB-D02-R04 | PB-D02-AC-02, PB-D02-AC-04 | V-PB-D02-R04: Mismatch invalidates binding and blocks use, including optional binding. |
| PB-D02-R05 | PB-D02-AC-04 | V-PB-D02-R05: Reject undeclared or unverified supporting or transitive artifact. |
| PB-D02-R06 | PB-D02-AC-05, PB-D02-AC-06 | V-PB-D02-R06: New upstream release cannot alter pin automatically. |
| PB-D02-R07 | PB-D02-AC-06 | V-PB-D02-R07: Change commit, digest or closure; require review and reapproval. |
| PB-D02-R08 | PB-D02-AC-07 | V-PB-D02-R08: Retrieve prior approved identity and digests after upgrade. |
| PB-D02-R09 | PB-D02-AC-01 | V-PB-D02-R09: A passing digest test must not set licensing, trust or execution approval. |

#### PB-D03 — Dependency policy

Planned evidence layer: C: policy and simulated failure tests; D: observed safe fallback and actual effect classification.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-D03-R01 | PB-D03-AC-01, PB-D03-AC-02 | V-PB-D03-R01: Exercise native skill with no upstream dependency configuration. |
| PB-D03-R02 | PB-D03-AC-01, PB-D03-AC-02 | V-PB-D03-R02: Omit classification and confirm it is optional, not invoked automatically. |
| PB-D03-R03 | PB-D03-AC-03, PB-D03-AC-07, PB-D03-AC-08 | V-PB-D03-R03: Require explicit approved policy for required classification. |
| PB-D03-R04 | PB-D03-AC-02, PB-D03-AC-06, PB-D03-AC-09 | V-PB-D03-R04: Allow optional fallback only for known safe failures and record disclosure. |
| PB-D03-R05 | PB-D03-AC-03 | V-PB-D03-R05: Required dependency missing or failed blocks affected operation. |
| PB-D03-R06 | PB-D03-AC-04, PB-D03-AC-05, PB-D03-AC-10 | V-PB-D03-R06: Integrity, unauthorized or uncertain effects block even for optional dependency. |
| PB-D03-R07 | PB-D03-AC-02, PB-D03-AC-04, PB-D03-AC-05, PB-D03-AC-06, PB-D03-AC-10 | V-PB-D03-R07: Inspect selection, invocation status, reason and actual fallback disposition records. |
| PB-D03-R08 | PB-D03-AC-07 | V-PB-D03-R08: Attempt dependency self-promotion; reject. |
| PB-D03-R09 | PB-D03-AC-07, PB-D03-AC-08 | V-PB-D03-R09: Change required classification in either direction; require policy approval. |
| PB-D03-R10 | PB-D03-AC-09 | V-PB-D03-R10: Fallback cannot bypass validation, scope, permissions or acceptance. |

#### PB-D04 — Resolution policy

Planned evidence layer: C: isolated storage/closure/path fixtures; D: controlled actual artifact handoff.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-D04-R01 | PB-D04-AC-01, PB-D04-AC-05, PB-D04-AC-11 | V-PB-D04-R01: Use reviewed Git declaration; ignore conflicting global or caller identity. |
| PB-D04-R02 | PB-D04-AC-08, PB-D04-AC-10, PB-D04-AC-12 | V-PB-D04-R02: Separate acquisition authority from resolution and invocation; no implicit download. |
| PB-D04-R03 | PB-D04-AC-02, PB-D04-AC-03, PB-D04-AC-04, PB-D04-AC-11 | V-PB-D04-R03: Resolve offline; observe zero network requests, even on miss. |
| PB-D04-R04 | PB-D04-AC-01, PB-D04-AC-08, PB-D04-AC-10, PB-D04-AC-13 | V-PB-D04-R04: Verify staged revision, each digest and closure before promotion. |
| PB-D04-R05 | PB-D04-AC-05, PB-D04-AC-09, PB-D04-AC-10 | V-PB-D04-R05: Store immutable revision-specific artifacts without overwriting other versions. |
| PB-D04-R06 | PB-D04-AC-01, PB-D04-AC-05, PB-D04-AC-11 | V-PB-D04-R06: Select only exact approved source identity. |
| PB-D04-R07 | PB-D04-AC-07, PB-D04-AC-11 | V-PB-D04-R07: Reject traversal, symlink escape and out-of-store substitution. |
| PB-D04-R08 | PB-D04-AC-01, PB-D04-AC-06, PB-D04-AC-12 | V-PB-D04-R08: Revalidate bytes and authority each resolution; test changed bytes at handoff. |
| PB-D04-R09 | PB-D04-AC-08, PB-D04-AC-13 | V-PB-D04-R09: Interrupted or incomplete staging cannot become eligible. |
| PB-D04-R10 | PB-D04-AC-06 | V-PB-D04-R10: Quarantine digest mismatch and block consumption. |
| PB-D04-R11 | PB-D04-AC-09, PB-D04-AC-10 | V-PB-D04-R11: Approved upgrade acquires separately and retains historical version. |
| PB-D04-R12 | PB-D04-AC-01, PB-D04-AC-03, PB-D04-AC-04, PB-D04-AC-06, PB-D04-AC-07, PB-D04-AC-13 | V-PB-D04-R12: Inspect typed identity, verification, disposition and reason in results. |
| PB-D04-R13 | PB-D04-AC-12 | V-PB-D04-R13: Resolution alone cannot authorize invocation. |

#### PB-D05 — Invocation model

Planned evidence layer: C: fake runtime and negative contract fixtures; D: real enforcement, cancellation, receipts and effects.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-D05-R01 | PB-D05-AC-01, PB-D05-AC-03, PB-D05-AC-14 | V-PB-D05-R01: Reject unapproved adapter even if runtime can execute. |
| PB-D05-R02 | PB-D05-AC-01, PB-D05-AC-15 | V-PB-D05-R02: Consume only exact verified artifact; correlate actual digest. |
| PB-D05-R03 | PB-D05-AC-02 | V-PB-D05-R03: Resolved but not authorized remains blocked. |
| PB-D05-R04 | PB-D05-AC-01, PB-D05-AC-05, PB-D05-AC-06, PB-D05-AC-09 | V-PB-D05-R04: Restrict declared capability and mode; no implicit workflow execution. |
| PB-D05-R05 | PB-D05-AC-04 | V-PB-D05-R05: Pass only authorized necessary context; deny unrelated files. |
| PB-D05-R06 | PB-D05-AC-04, PB-D05-AC-05, PB-D05-AC-06, PB-D05-AC-10 | V-PB-D05-R06: Deny unspecified permissions and record violations. |
| PB-D05-R07 | PB-D05-AC-03 | V-PB-D05-R07: Reject adapter lacking enforceable isolation or permissions. |
| PB-D05-R08 | PB-D05-AC-06, PB-D05-AC-10 | V-PB-D05-R08: Deny recursion, implicit delegation and permission expansion. |
| PB-D05-R09 | PB-D05-AC-07, PB-D05-AC-08, PB-D05-AC-11 | V-PB-D05-R09: Enforce limits, retry and cancellation policy cumulatively. |
| PB-D05-R10 | PB-D05-AC-07, PB-D05-AC-08 | V-PB-D05-R10: Fence cancelled, expired and superseded attempts; reject late output. |
| PB-D05-R11 | PB-D05-AC-09, PB-D05-AC-10 | V-PB-D05-R11: Treat outputs and embedded instructions as untrusted candidates. |
| PB-D05-R12 | PB-D05-AC-01, PB-D05-AC-09, PB-D05-AC-13, PB-D05-AC-15 | V-PB-D05-R12: Inspect receipt for evaluated identity, outcome and observable effects. |
| PB-D05-R13 | PB-D05-AC-05, PB-D05-AC-13, PB-D05-AC-15 | V-PB-D05-R13: Block unauthorized or uncertain effects; reconcile before continuation. |
| PB-D05-R14 | PB-D05-AC-03, PB-D05-AC-11, PB-D05-AC-12 | V-PB-D05-R14: Apply optional safe fallback vs required blocking for incompatibility and ordinary failure. |
| PB-D05-R15 | PB-D05-AC-14 | V-PB-D05-R15: Change adapter without changing public skill contract. |

#### PB-D06 — Authority model

Planned evidence layer: C: trusted-policy and grant fixtures; D: actual authority enforcement and revocation observation.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-D06-R01 | PB-D06-AC-01, PB-D06-AC-08, PB-D06-AC-12 | V-PB-D06-R01: Verify human or explicitly authorized policy source; reject self-issued grant. |
| PB-D06-R02 | PB-D06-AC-03, PB-D06-AC-08, PB-D06-AC-14 | V-PB-D06-R02: Enforce separately from upstream instructions and host permissions. |
| PB-D06-R03 | PB-D06-AC-02, PB-D06-AC-12, PB-D06-AC-13 | V-PB-D06-R03: Keep dependency, binding, invocation, validation, human acceptance and integration gates distinct. |
| PB-D06-R04 | PB-D06-AC-01, PB-D06-AC-03, PB-D06-AC-04, PB-D06-AC-07 | V-PB-D06-R04: Intersect authorization and mandatory restrictions. |
| PB-D06-R05 | PB-D06-AC-05, PB-D06-AC-06 | V-PB-D06-R05: Bind scope plus exact relevant revisions, digest and dependency identity. |
| PB-D06-R06 | PB-D06-AC-03, PB-D06-AC-12 | V-PB-D06-R06: Reject self-grant, renewal, expansion and self-approval. |
| PB-D06-R07 | PB-D06-AC-07 | V-PB-D06-R07: Prevent delegation beyond explicit parent authority. |
| PB-D06-R08 | PB-D06-AC-08 | V-PB-D06-R08: Ignore approval instructions in untrusted repository, issue, artifact or result content. |
| PB-D06-R09 | PB-D06-AC-02, PB-D06-AC-05, PB-D06-AC-09, PB-D06-AC-10 | V-PB-D06-R09: Block missing, invalid, stale, revoked or expired grants. |
| PB-D06-R10 | PB-D06-AC-03, PB-D06-AC-05, PB-D06-AC-06 | V-PB-D06-R10: Review changes to scope, permission or dependency identity before reapproval. |
| PB-D06-R11 | PB-D06-AC-09 | V-PB-D06-R11: Revoke while active; cancel or fence and reconcile effects. |
| PB-D06-R12 | PB-D06-AC-11 | V-PB-D06-R12: Silence and agent suggestions leave material decisions unresolved. |
| PB-D06-R13 | PB-D06-AC-12, PB-D06-AC-13 | V-PB-D06-R13: Never substitute agent review or automated verification for independent human approval. |
| PB-D06-R14 | PB-D06-AC-03, PB-D06-AC-07, PB-D06-AC-09, PB-D06-AC-15 | V-PB-D06-R14: Inspect attributable grant, delegation, revocation and rejected escalation evidence. |
| PB-D06-R15 | PB-D06-AC-04, PB-D06-AC-14 | V-PB-D06-R15: Enforce mandatory host restrictions and protected repository rules. |

#### PB-D07 — Output ownership

Planned evidence layer: C: native artifact/graph, normalization and conflict fixtures; D: actual candidate result and observed protected effects.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-D07-R01 | PB-D07-AC-04, PB-D07-AC-15 | V-PB-D07-R01: Preserve Git as authoritative when other records conflict. |
| PB-D07-R02 | PB-D07-AC-01, PB-D07-AC-02, PB-D07-AC-13 | V-PB-D07-R02: Treat upstream outputs as untrusted noncanonical until governed processing. |
| PB-D07-R03 | PB-D07-AC-01, PB-D07-AC-16 | V-PB-D07-R03: Link candidate to actual dependency and invocation; reject missing provenance. |
| PB-D07-R04 | PB-D07-AC-02, PB-D07-AC-07 | V-PB-D07-R04: Normalize to native contract before incorporation. |
| PB-D07-R05 | PB-D07-AC-07, PB-D07-AC-11 | V-PB-D07-R05: Preserve material meaning, uncertainty and qualifications; no invented evidence. |
| PB-D07-R06 | PB-D07-AC-02, PB-D07-AC-03, PB-D07-AC-07, PB-D07-AC-08, PB-D07-AC-09, PB-D07-AC-11 | V-PB-D07-R06: Validate structure, meaning, traceability, scope and consistency. |
| PB-D07-R07 | PB-D07-AC-03, PB-D07-AC-08, PB-D07-AC-15 | V-PB-D07-R07: Manage identifiers and DAG per native contracts. |
| PB-D07-R08 | PB-D07-AC-04, PB-D07-AC-06, PB-D07-AC-14 | V-PB-D07-R08: Block direct canonical writes and independent publication. |
| PB-D07-R09 | PB-D07-AC-04, PB-D07-AC-05 | V-PB-D07-R09: Represent changes to ratified requirements as reviewed deltas. |
| PB-D07-R10 | PB-D07-AC-09, PB-D07-AC-10 | V-PB-D07-R10: Authorize revision-aware updates; reject stale/conflicting writes. |
| PB-D07-R11 | PB-D07-AC-10, PB-D07-AC-12 | V-PB-D07-R11: Force validation/staging failure; preserve original artifacts. |
| PB-D07-R12 | PB-D07-AC-02, PB-D07-AC-13 | V-PB-D07-R12: Valid draft not human accepted or integrated. |
| PB-D07-R13 | PB-D07-AC-14 | V-PB-D07-R13: Publication only through separately authorized Grimoire mechanism. |
| PB-D07-R14 | PB-D07-AC-15 | V-PB-D07-R14: Prevent external or upstream state from becoming competing canonical records. |
| PB-D07-R15 | PB-D07-AC-11, PB-D07-AC-16 | V-PB-D07-R15: Preserve attributable receipt and provenance with redaction and retention controls. |
| PB-D07-R16 | PB-D07-AC-06, PB-D07-AC-12, PB-D07-AC-16 | V-PB-D07-R16: Reject/reconcile output following dependency, invocation and authority policy. |

#### PB-D08 — Distribution strategy

Planned evidence layer: C: synthetic package/manifest and policy fixtures only within separately approved scope; separate release review for actual package/distribution evidence.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-D08-R01 | PB-D08-AC-01, PB-D08-AC-02 | V-PB-D08-R01: Standalone distribution works without upstream skills. |
| PB-D08-R02 | PB-D08-AC-02, PB-D08-AC-05 | V-PB-D08-R02: Distinguish native vs third-party payload and licensing. |
| PB-D08-R03 | PB-D08-AC-02 | V-PB-D08-R03: References do not bundle upstream skill contents. |
| PB-D08-R04 | PB-D08-AC-03, PB-D08-AC-07 | V-PB-D08-R04: Acquire optional artifact only through authorized staged delivery. |
| PB-D08-R05 | PB-D08-AC-03, PB-D08-AC-06, PB-D08-AC-14 | V-PB-D08-R05: Check exact source identity, digest and licensing record. |
| PB-D08-R06 | PB-D08-AC-04, PB-D08-AC-05 | V-PB-D08-R06: Include applicable copyright, permission and attribution notices. |
| PB-D08-R07 | PB-D08-AC-05, PB-D08-AC-09 | V-PB-D08-R07: Retain upstream license; native Apache-2.0 does not override it. |
| PB-D08-R08 | PB-D08-AC-04, PB-D08-AC-09, PB-D08-AC-14 | V-PB-D08-R08: Block unresolved licensing, provenance or redistribution. |
| PB-D08-R09 | PB-D08-AC-06, PB-D08-AC-07 | V-PB-D08-R09: Mirror/offline pack preserves exact reviewed identity and bytes. |
| PB-D08-R10 | PB-D08-AC-08, PB-D08-AC-09 | V-PB-D08-R10: Independently version and review core releases and upstream revisions. |
| PB-D08-R11 | PB-D08-AC-10 | V-PB-D08-R11: Installation does not authorize invocation. |
| PB-D08-R12 | PB-D08-AC-11 | V-PB-D08-R12: Retire, revoke or quarantine without losing historical records. |
| PB-D08-R13 | PB-D08-AC-12, PB-D08-AC-13 | V-PB-D08-R13: Verify package integrity and attributable release record. |
| PB-D08-R14 | PB-D08-AC-13 | V-PB-D08-R14: Require independent release authorization and verification before publishing. |
| PB-D08-R15 | PB-D08-AC-15 | V-PB-D08-R15: Prevent all delivery channels bypassing policy, governance or licensing. |

#### PB-S02 — Capability binding declaration

Planned evidence layer: C: declaration schema, source identity and policy fixtures; D: evidence joins for actual runtime eligibility.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-S02-R01 | PB-S02-AC01, PB-S02-AC11, PB-S02-AC14 | V-PB-S02-R01: Validate strict versioned Git-managed declaration and exact revision. |
| PB-S02-R02 | PB-S02-AC01, PB-S02-AC02 | V-PB-S02-R02: Require existing owning skill and stable logical binding identity. |
| PB-S02-R03 | PB-S02-AC01, PB-S02-AC03, PB-S02-AC04 | V-PB-S02-R03: Require immutable artifact source identity and correctly formed SHA-256. |
| PB-S02-R04 | PB-S02-AC05 | V-PB-S02-R04: Reject undeclared supporting/transitive dependency. |
| PB-S02-R05 | PB-S02-AC05, PB-S02-AC06, PB-S02-AC11, PB-S02-AC13 | V-PB-S02-R05: Reject unsafe path, ambiguous identity or unsupported operational fields. |
| PB-S02-R06 | PB-S02-AC07, PB-S02-AC08 | V-PB-S02-R06: Omitted policy is optional; required needs approved workflow policy. |
| PB-S02-R07 | PB-S02-AC09, PB-S02-AC10 | V-PB-S02-R07: Enforce declared capability and execution mode boundaries. |
| PB-S02-R08 | PB-S02-AC09, PB-S02-AC13, PB-S02-AC15 | V-PB-S02-R08: Deny unspecified effects and prevent self-grant. |
| PB-S02-R09 | PB-S02-AC10 | V-PB-S02-R09: Validate provider-neutral enforceability; reject unsupported runtime restrictions. |
| PB-S02-R10 | PB-S02-AC10 | V-PB-S02-R10: Require enforceable budget, retry and cancellation constraints before eligibility. |
| PB-S02-R11 | PB-S02-AC12 | V-PB-S02-R11: Require versioned, reviewed and verifiable input/output contract refs. |
| PB-S02-R12 | PB-S02-AC09, PB-S02-AC15 | V-PB-S02-R12: Upstream results remain noncanonical pending authorized processing. |
| PB-S02-R13 | PB-S02-AC01, PB-S02-AC05, PB-S02-AC12 | V-PB-S02-R13: Check provenance, licensing and notice refs independently of structural validity. |
| PB-S02-R14 | PB-S02-AC14 | V-PB-S02-R14: Approval binds exact immutable declaration revision and SHA-256. |
| PB-S02-R15 | PB-S02-AC13, PB-S02-AC15 | V-PB-S02-R15: Approval does not independently permit acquisition, invocation, publication or integration. |
| PB-S02-R16 | PB-S02-AC16 | V-PB-S02-R16: Retain superseded and revoked revisions and historical approval evidence. |

#### PB-S03 — Dependency resolution

Planned evidence layer: C: managed store, integrity, path and failure fixtures; D: verify exact consumed bytes in controlled runtime.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-S03-R01 | PB-S03-AC01, PB-S03-AC06, PB-S03-AC12 | V-PB-S03-R01: Use exact approved declaration revision; reject override or stale approval. |
| PB-S03-R02 | PB-S03-AC06 | V-PB-S03-R02: Derive exact artifact identity from declaration, not caller. |
| PB-S03-R03 | PB-S03-AC12 | V-PB-S03-R03: Verify policy and current resolution authority. |
| PB-S03-R04 | PB-S03-AC02, PB-S03-AC05, PB-S03-AC10 | V-PB-S03-R04: Only approved managed store; no network or global skill search. |
| PB-S03-R05 | PB-S03-AC07, PB-S03-AC16 | V-PB-S03-R05: Acquisition separately authorized; stage artifacts before eligibility. |
| PB-S03-R06 | PB-S03-AC07, PB-S03-AC08 | V-PB-S03-R06: No partial closure activation; missing support blocks until classified. |
| PB-S03-R07 | PB-S03-AC01, PB-S03-AC09, PB-S03-AC11 | V-PB-S03-R07: Check repository, revision, path and original-byte hash. |
| PB-S03-R08 | PB-S03-AC05, PB-S03-AC06, PB-S03-AC10, PB-S03-AC11 | V-PB-S03-R08: Reject global substitution, ambiguous identity or unsafe path. |
| PB-S03-R09 | PB-S03-AC01, PB-S03-AC09, PB-S03-AC12, PB-S03-AC13 | V-PB-S03-R09: Revalidate integrity and authority on each resolution. |
| PB-S03-R10 | PB-S03-AC01, PB-S03-AC13 | V-PB-S03-R10: Read-only artifact ref tied to verified bytes; prevent changed handoff. |
| PB-S03-R11 | PB-S03-AC08, PB-S03-AC09, PB-S03-AC17 | V-PB-S03-R11: Failed result returns no consumable artifact. |
| PB-S03-R12 | PB-S03-AC03, PB-S03-AC04, PB-S03-AC09, PB-S03-AC12, PB-S03-AC17 | V-PB-S03-R12: Distinguish absence, integrity and authorization failures. |
| PB-S03-R13 | PB-S03-AC03, PB-S03-AC04, PB-S03-AC08 | V-PB-S03-R13: Optional fallback eligible only after safe classification and disclosure under policy. |
| PB-S03-R14 | PB-S03-AC09, PB-S03-AC10, PB-S03-AC11, PB-S03-AC12 | V-PB-S03-R14: Block unsafe, unauthorized or integrity-failed operations. |
| PB-S03-R15 | PB-S03-AC14 | V-PB-S03-R15: Physical quarantine failure still prevents eligibility. |
| PB-S03-R16 | PB-S03-AC15, PB-S03-AC16 | V-PB-S03-R16: Upgrade retains previous immutable versions and historical evidence. |
| PB-S03-R17 | PB-S03-AC17 | V-PB-S03-R17: Attributable sanitized attempt and failure records include actual outcome. |
| PB-S03-R18 | PB-S03-AC18 | V-PB-S03-R18: Successful resolution does not authorize or initiate execution. |

#### PB-S04 — Capability invocation

Planned evidence layer: C: adapter fake, timeout, retry and failure contract fixtures; D: real-runtime enforceability and effect receipts.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-S04-R01 | PB-S04-AC01, PB-S04-AC04, PB-S04-AC20 | V-PB-S04-R01: Approved compatible adapter only. |
| PB-S04-R02 | PB-S04-AC01, PB-S04-AC03, PB-S04-AC19 | V-PB-S04-R02: Use exact approved binding and verified artifact reference. |
| PB-S04-R03 | PB-S04-AC02 | V-PB-S04-R03: Independently validate current invocation authority. |
| PB-S04-R04 | PB-S04-AC01, PB-S04-AC04, PB-S04-AC06, PB-S04-AC07 | V-PB-S04-R04: Enforce declared capability and execution mode. |
| PB-S04-R05 | PB-S04-AC03 | V-PB-S04-R05: Reject caller override of identity or capability boundary. |
| PB-S04-R06 | PB-S04-AC05 | V-PB-S04-R06: Limit necessary authorized input context. |
| PB-S04-R07 | PB-S04-AC05, PB-S04-AC06, PB-S04-AC07, PB-S04-AC08 | V-PB-S04-R07: Deny and record unauthorized effects through independent controls. |
| PB-S04-R08 | PB-S04-AC04 | V-PB-S04-R08: Reject incompatible adapter before execution. |
| PB-S04-R09 | PB-S04-AC07, PB-S04-AC08 | V-PB-S04-R09: Reject recursive execution, unauthorized delegation and permission expansion. |
| PB-S04-R10 | PB-S04-AC09, PB-S04-AC10 | V-PB-S04-R10: Mandatory enforceable limits before invocation. |
| PB-S04-R11 | PB-S04-AC11 | V-PB-S04-R11: Logical invocation ID stable; unique attempt IDs across retries. |
| PB-S04-R12 | PB-S04-AC11, PB-S04-AC12 | V-PB-S04-R12: Retry only with valid grant, known safe effects and remaining cumulative budget. |
| PB-S04-R13 | PB-S04-AC10, PB-S04-AC13, PB-S04-AC14 | V-PB-S04-R13: Expiry, cancellation or revocation stops/fences ongoing effects. |
| PB-S04-R14 | PB-S04-AC14 | V-PB-S04-R14: Reject late or stale candidates. |
| PB-S04-R15 | PB-S04-AC15 | V-PB-S04-R15: Return noncanonical candidates for validation only. |
| PB-S04-R16 | PB-S04-AC16, PB-S04-AC17, PB-S04-AC18 | V-PB-S04-R16: Distinguish execution outcome and effect knowledge. |
| PB-S04-R17 | PB-S04-AC01, PB-S04-AC19 | V-PB-S04-R17: Receipt binds actual evaluated identity, attempt and evidence. |
| PB-S04-R18 | PB-S04-AC06, PB-S04-AC07, PB-S04-AC08, PB-S04-AC12, PB-S04-AC18, PB-S04-AC19 | V-PB-S04-R18: Block unauthorized/uncertain effects and reconcile as applicable. |
| PB-S04-R19 | PB-S04-AC04, PB-S04-AC16, PB-S04-AC17 | V-PB-S04-R19: Recoverable failure follows optional/required policy. |
| PB-S04-R20 | PB-S04-AC20 | V-PB-S04-R20: Adapter change must preserve public interface. |

#### PB-S05 — Authority and authorization

Planned evidence layer: C: grant/policy/delegation fixtures; D: runtime gate and revocation enforcement; human review for material decisions.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-S05-R01 | PB-S05-AC01, PB-S05-AC02, PB-S05-AC05 | V-PB-S05-R01: Verify human or previously authorized policy issuer. |
| PB-S05-R02 | PB-S05-AC02, PB-S05-AC07, PB-S05-AC11 | V-PB-S05-R02: Independent enforcement rejects untrusted self-authorization. |
| PB-S05-R03 | PB-S05-AC03, PB-S05-AC04, PB-S05-AC19 | V-PB-S05-R03: Distinguish all applicable approval and operational gates. |
| PB-S05-R04 | PB-S05-AC04 | V-PB-S05-R04: Combined grant names every authorized gate and scope. |
| PB-S05-R05 | PB-S05-AC01, PB-S05-AC05 | V-PB-S05-R05: Verify issuer, subject and permitted operation identity. |
| PB-S05-R06 | PB-S05-AC06, PB-S05-AC15 | V-PB-S05-R06: Bind exact relevant scope, artifact revisions, digest and dependency identity. |
| PB-S05-R07 | PB-S05-AC07, PB-S05-AC08, PB-S05-AC21 | V-PB-S05-R07: Intersect all restrictions; reject authority aggregation or overrides. |
| PB-S05-R08 | PB-S05-AC02, PB-S05-AC22 | V-PB-S05-R08: Reject self grant, renewal, expansion and self-approval. |
| PB-S05-R09 | PB-S05-AC09, PB-S05-AC10 | V-PB-S05-R09: Delegation explicitly permitted and subset of originating scope. |
| PB-S05-R10 | PB-S05-AC10, PB-S05-AC17 | V-PB-S05-R10: Parent constraints, validity and revocation apply to child. |
| PB-S05-R11 | PB-S05-AC11 | V-PB-S05-R11: Untrusted source instructions do not confer authority. |
| PB-S05-R12 | PB-S05-AC05, PB-S05-AC12 | V-PB-S05-R12: Derive validity from verified evidence, not record's asserted status. |
| PB-S05-R13 | PB-S05-AC13, PB-S05-AC14 | V-PB-S05-R13: Enforce finite operational validity. |
| PB-S05-R14 | PB-S05-AC05, PB-S05-AC06, PB-S05-AC12, PB-S05-AC14, PB-S05-AC15, PB-S05-AC17 | V-PB-S05-R14: Block missing, invalid, stale, expired, revoked or superseded authority. |
| PB-S05-R15 | PB-S05-AC06, PB-S05-AC07, PB-S05-AC15, PB-S05-AC22 | V-PB-S05-R15: Reapprove material change to scope, permissions or identity. |
| PB-S05-R16 | PB-S05-AC16, PB-S05-AC17 | V-PB-S05-R16: Revalidate at effects and commitment boundaries. |
| PB-S05-R17 | PB-S05-AC17 | V-PB-S05-R17: Revoke, cancel/fence and reconcile uncertain effects. |
| PB-S05-R18 | PB-S05-AC18 | V-PB-S05-R18: Material decision unresolved until authorized human decides. |
| PB-S05-R19 | PB-S05-AC19 | V-PB-S05-R19: Automated checks or agent recommendation cannot replace human approval. |
| PB-S05-R20 | PB-S05-AC01, PB-S05-AC09, PB-S05-AC17, PB-S05-AC20 | V-PB-S05-R20: Attributable sanitized issuance, delegation, revocation and rejection evidence. |
| PB-S05-R21 | PB-S05-AC21 | V-PB-S05-R21: Mandatory host and protected repository rules override local grant. |
| PB-S05-R22 | PB-S05-AC14, PB-S05-AC22 | V-PB-S05-R22: Preserve prior grants; renewal or expansion needs new reviewed authority. |

#### PB-S06 — Output normalization and ownership

Planned evidence layer: C: semantic review and normalization, DAG and transaction fixtures; D: observed candidate-only output and actual effects.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-S06-R01 | PB-S06-AC05, PB-S06-AC13, PB-S06-AC20 | V-PB-S06-R01: Keep Git-managed artifact contracts authoritative. |
| PB-S06-R02 | PB-S06-AC01, PB-S06-AC18 | V-PB-S06-R02: Initially treat candidates as untrusted and noncanonical. |
| PB-S06-R03 | PB-S06-AC02, PB-S06-AC03 | V-PB-S06-R03: Attributable candidate identity, invocation/attempt and source. |
| PB-S06-R04 | PB-S06-AC02, PB-S06-AC03, PB-S06-AC04, PB-S06-AC17 | V-PB-S06-R04: Verify eligible result, receipt and current authority. |
| PB-S06-R05 | PB-S06-AC05 | V-PB-S06-R05: Use reviewed versioned native normalization contract. |
| PB-S06-R06 | PB-S06-AC06, PB-S06-AC07 | V-PB-S06-R06: Preserve material meaning, qualifications and unresolved uncertainty. |
| PB-S06-R07 | PB-S06-AC07, PB-S06-AC09, PB-S06-AC10 | V-PB-S06-R07: No invented requirements, decisions, IDs or verification evidence. |
| PB-S06-R08 | PB-S06-AC03, PB-S06-AC08 | V-PB-S06-R08: Trace both original and normalized content digest; invalidate changed content. |
| PB-S06-R09 | PB-S06-AC05, PB-S06-AC06, PB-S06-AC09, PB-S06-AC11 | V-PB-S06-R09: Validate structure, meaning, references, scope and consistency before staging. |
| PB-S06-R10 | PB-S06-AC10 | V-PB-S06-R10: Untrusted test claims remain unverified. |
| PB-S06-R11 | PB-S06-AC09, PB-S06-AC11, PB-S06-AC20 | V-PB-S06-R11: Native artifact IDs, references and DAG stay authoritative. |
| PB-S06-R12 | PB-S06-AC12, PB-S06-AC19 | V-PB-S06-R12: Block upstream direct canonical writes and publication. |
| PB-S06-R13 | PB-S06-AC13 | V-PB-S06-R13: Represent material ratified requirement change as reviewed delta. |
| PB-S06-R14 | PB-S06-AC14 | V-PB-S06-R14: Reconcile expected target revision against current state. |
| PB-S06-R15 | PB-S06-AC15 | V-PB-S06-R15: Prevent duplicate incorporation and reject conflicting content identity. |
| PB-S06-R16 | PB-S06-AC16 | V-PB-S06-R16: Consistent staging of interdependent changes; preserve original canonical set. |
| PB-S06-R17 | PB-S06-AC14, PB-S06-AC17 | V-PB-S06-R17: Reevaluate current target and grant before mutation/integration. |
| PB-S06-R18 | PB-S06-AC18 | V-PB-S06-R18: Validation/staging distinct from human acceptance and integration. |
| PB-S06-R19 | PB-S06-AC19 | V-PB-S06-R19: Separate authorized Grimoire-controlled publication. |
| PB-S06-R20 | PB-S06-AC20 | V-PB-S06-R20: External tracker/upstream state noncanonical. |
| PB-S06-R21 | PB-S06-AC02, PB-S06-AC08, PB-S06-AC21 | V-PB-S06-R21: Trace transformations and protect confidential data under retention policy. |
| PB-S06-R22 | PB-S06-AC04, PB-S06-AC12, PB-S06-AC16, PB-S06-AC17, PB-S06-AC22 | V-PB-S06-R22: Apply stale, unsafe, rejected and uncertain output dispositions under parent policies. |

#### PB-S07 — Distribution and provenance

Planned evidence layer: C: synthetic manifest, integrity, package and policy fixtures when authorized; separate distribution/release review for actual deliverables.

| Ratified requirement | Related ratified acceptance scenarios | Planned verification check (not executed) |
|---|---|---|
| PB-S07-R01 | PB-S07-AC01, PB-S07-AC02 | V-PB-S07-R01: Standalone usable without upstream skills. |
| PB-S07-R02 | PB-S07-AC02, PB-S07-AC03, PB-S07-AC08 | V-PB-S07-R02: Distinguish native content and optional third-party artifacts. |
| PB-S07-R03 | PB-S07-AC02, PB-S07-AC03 | V-PB-S07-R03: No automatic inclusion of referenced upstream skill. |
| PB-S07-R04 | PB-S07-AC01, PB-S07-AC02 | V-PB-S07-R04: No implicit upstream acquisition from standalone install or use. |
| PB-S07-R05 | PB-S07-AC03, PB-S07-AC04, PB-S07-AC11 | V-PB-S07-R05: Require versioned complete manifest inventory of components and payloads. |
| PB-S07-R06 | PB-S07-AC05, PB-S07-AC06, PB-S07-AC15 | V-PB-S07-R06: Verify exact source identity and original bytes per artifact. |
| PB-S07-R07 | PB-S07-AC06, PB-S07-AC12, PB-S07-AC14, PB-S07-AC15 | V-PB-S07-R07: Record original source and actual delivery provenance. |
| PB-S07-R08 | PB-S07-AC07, PB-S07-AC08 | V-PB-S07-R08: Preserve applicable copyright, permission and attribution notices. |
| PB-S07-R09 | PB-S07-AC08 | V-PB-S07-R09: Third-party license remains distinct from Grimoire's license. |
| PB-S07-R10 | PB-S07-AC09, PB-S07-AC10 | V-PB-S07-R10: Review exact component and intended use; new revision re-reviewed. |
| PB-S07-R11 | PB-S07-AC07, PB-S07-AC10, PB-S07-AC12 | V-PB-S07-R11: Block distribution with unresolved licensing, provenance or redistribution. |
| PB-S07-R12 | PB-S07-AC04, PB-S07-AC05, PB-S07-AC11 | V-PB-S07-R12: Reject undeclared, unsafe or integrity-failed payload. |
| PB-S07-R13 | PB-S07-AC12, PB-S07-AC19 | V-PB-S07-R13: Expected package/artifact integrity evidence anchored in trusted review. |
| PB-S07-R14 | PB-S07-AC13, PB-S07-AC14 | V-PB-S07-R14: Explicit acquisition authorization then stage and verify complete closure. |
| PB-S07-R15 | PB-S07-AC14, PB-S07-AC15 | V-PB-S07-R15: Offline/mirror exact identities, bytes and closure retained. |
| PB-S07-R16 | PB-S07-AC09, PB-S07-AC16 | V-PB-S07-R16: Independent reviewed versions of core, binding and upstream revision. |
| PB-S07-R17 | PB-S07-AC17 | V-PB-S07-R17: Installation or distribution does not grant invocation. |
| PB-S07-R18 | PB-S07-AC18 | V-PB-S07-R18: Retirement/revocation/quarantine blocks use and retains history. |
| PB-S07-R19 | PB-S07-AC19, PB-S07-AC21 | V-PB-S07-R19: Exact completed package and manifest identity linked to verification evidence. |
| PB-S07-R20 | PB-S07-AC20 | V-PB-S07-R20: Explicit release authority for exact package and approved destination. |
| PB-S07-R21 | PB-S07-AC20, PB-S07-AC21 | V-PB-S07-R21: Preserve release-readiness, security and protected integration gates. |
| PB-S07-R22 | PB-S07-AC22 | V-PB-S07-R22: Protect confidential information and comply with retention policy. |

### A.6 Reverse scenario-to-requirement index

This is the inverse of section 5, not an independent set of scenario amendments.

#### PB-D02

| Ratified scenario | Related requirements |
|---|---|
| PB-D02-AC-01 | PB-D02-R01, PB-D02-R02, PB-D02-R03, PB-D02-R09 |
| PB-D02-AC-02 | PB-D02-R02, PB-D02-R03, PB-D02-R04 |
| PB-D02-AC-03 | PB-D02-R01 |
| PB-D02-AC-04 | PB-D02-R04, PB-D02-R05 |
| PB-D02-AC-05 | PB-D02-R06 |
| PB-D02-AC-06 | PB-D02-R06, PB-D02-R07 |
| PB-D02-AC-07 | PB-D02-R08 |

#### PB-D03

| Ratified scenario | Related requirements |
|---|---|
| PB-D03-AC-01 | PB-D03-R01, PB-D03-R02 |
| PB-D03-AC-02 | PB-D03-R01, PB-D03-R02, PB-D03-R04, PB-D03-R07 |
| PB-D03-AC-03 | PB-D03-R03, PB-D03-R05 |
| PB-D03-AC-04 | PB-D03-R06, PB-D03-R07 |
| PB-D03-AC-05 | PB-D03-R06, PB-D03-R07 |
| PB-D03-AC-06 | PB-D03-R04, PB-D03-R07 |
| PB-D03-AC-07 | PB-D03-R03, PB-D03-R08, PB-D03-R09 |
| PB-D03-AC-08 | PB-D03-R03, PB-D03-R09 |
| PB-D03-AC-09 | PB-D03-R04, PB-D03-R10 |
| PB-D03-AC-10 | PB-D03-R06, PB-D03-R07 |

#### PB-D04

| Ratified scenario | Related requirements |
|---|---|
| PB-D04-AC-01 | PB-D04-R01, PB-D04-R04, PB-D04-R06, PB-D04-R08, PB-D04-R12 |
| PB-D04-AC-02 | PB-D04-R03 |
| PB-D04-AC-03 | PB-D04-R03, PB-D04-R12 |
| PB-D04-AC-04 | PB-D04-R03, PB-D04-R12 |
| PB-D04-AC-05 | PB-D04-R01, PB-D04-R05, PB-D04-R06 |
| PB-D04-AC-06 | PB-D04-R08, PB-D04-R10, PB-D04-R12 |
| PB-D04-AC-07 | PB-D04-R07, PB-D04-R12 |
| PB-D04-AC-08 | PB-D04-R02, PB-D04-R04, PB-D04-R09 |
| PB-D04-AC-09 | PB-D04-R05, PB-D04-R11 |
| PB-D04-AC-10 | PB-D04-R02, PB-D04-R04, PB-D04-R05, PB-D04-R11 |
| PB-D04-AC-11 | PB-D04-R01, PB-D04-R03, PB-D04-R06, PB-D04-R07 |
| PB-D04-AC-12 | PB-D04-R02, PB-D04-R08, PB-D04-R13 |
| PB-D04-AC-13 | PB-D04-R04, PB-D04-R09, PB-D04-R12 |

#### PB-D05

| Ratified scenario | Related requirements |
|---|---|
| PB-D05-AC-01 | PB-D05-R01, PB-D05-R02, PB-D05-R04, PB-D05-R12 |
| PB-D05-AC-02 | PB-D05-R03 |
| PB-D05-AC-03 | PB-D05-R01, PB-D05-R07, PB-D05-R14 |
| PB-D05-AC-04 | PB-D05-R05, PB-D05-R06 |
| PB-D05-AC-05 | PB-D05-R04, PB-D05-R06, PB-D05-R13 |
| PB-D05-AC-06 | PB-D05-R04, PB-D05-R06, PB-D05-R08 |
| PB-D05-AC-07 | PB-D05-R09, PB-D05-R10 |
| PB-D05-AC-08 | PB-D05-R09, PB-D05-R10 |
| PB-D05-AC-09 | PB-D05-R04, PB-D05-R11, PB-D05-R12 |
| PB-D05-AC-10 | PB-D05-R06, PB-D05-R08, PB-D05-R11 |
| PB-D05-AC-11 | PB-D05-R09, PB-D05-R14 |
| PB-D05-AC-12 | PB-D05-R14 |
| PB-D05-AC-13 | PB-D05-R12, PB-D05-R13 |
| PB-D05-AC-14 | PB-D05-R01, PB-D05-R15 |
| PB-D05-AC-15 | PB-D05-R02, PB-D05-R12, PB-D05-R13 |

#### PB-D06

| Ratified scenario | Related requirements |
|---|---|
| PB-D06-AC-01 | PB-D06-R01, PB-D06-R04 |
| PB-D06-AC-02 | PB-D06-R03, PB-D06-R09 |
| PB-D06-AC-03 | PB-D06-R02, PB-D06-R04, PB-D06-R06, PB-D06-R10, PB-D06-R14 |
| PB-D06-AC-04 | PB-D06-R04, PB-D06-R15 |
| PB-D06-AC-05 | PB-D06-R05, PB-D06-R09, PB-D06-R10 |
| PB-D06-AC-06 | PB-D06-R05, PB-D06-R10 |
| PB-D06-AC-07 | PB-D06-R04, PB-D06-R07, PB-D06-R14 |
| PB-D06-AC-08 | PB-D06-R01, PB-D06-R02, PB-D06-R08 |
| PB-D06-AC-09 | PB-D06-R09, PB-D06-R11, PB-D06-R14 |
| PB-D06-AC-10 | PB-D06-R09 |
| PB-D06-AC-11 | PB-D06-R12 |
| PB-D06-AC-12 | PB-D06-R01, PB-D06-R03, PB-D06-R06, PB-D06-R13 |
| PB-D06-AC-13 | PB-D06-R03, PB-D06-R13 |
| PB-D06-AC-14 | PB-D06-R02, PB-D06-R15 |
| PB-D06-AC-15 | PB-D06-R14 |

#### PB-D07

| Ratified scenario | Related requirements |
|---|---|
| PB-D07-AC-01 | PB-D07-R02, PB-D07-R03 |
| PB-D07-AC-02 | PB-D07-R02, PB-D07-R04, PB-D07-R06, PB-D07-R12 |
| PB-D07-AC-03 | PB-D07-R06, PB-D07-R07 |
| PB-D07-AC-04 | PB-D07-R01, PB-D07-R08, PB-D07-R09 |
| PB-D07-AC-05 | PB-D07-R09 |
| PB-D07-AC-06 | PB-D07-R08, PB-D07-R16 |
| PB-D07-AC-07 | PB-D07-R04, PB-D07-R05, PB-D07-R06 |
| PB-D07-AC-08 | PB-D07-R06, PB-D07-R07 |
| PB-D07-AC-09 | PB-D07-R06, PB-D07-R10 |
| PB-D07-AC-10 | PB-D07-R10, PB-D07-R11 |
| PB-D07-AC-11 | PB-D07-R05, PB-D07-R06, PB-D07-R15 |
| PB-D07-AC-12 | PB-D07-R11, PB-D07-R16 |
| PB-D07-AC-13 | PB-D07-R02, PB-D07-R12 |
| PB-D07-AC-14 | PB-D07-R08, PB-D07-R13 |
| PB-D07-AC-15 | PB-D07-R01, PB-D07-R07, PB-D07-R14 |
| PB-D07-AC-16 | PB-D07-R03, PB-D07-R15, PB-D07-R16 |

#### PB-D08

| Ratified scenario | Related requirements |
|---|---|
| PB-D08-AC-01 | PB-D08-R01 |
| PB-D08-AC-02 | PB-D08-R01, PB-D08-R02, PB-D08-R03 |
| PB-D08-AC-03 | PB-D08-R04, PB-D08-R05 |
| PB-D08-AC-04 | PB-D08-R06, PB-D08-R08 |
| PB-D08-AC-05 | PB-D08-R02, PB-D08-R06, PB-D08-R07 |
| PB-D08-AC-06 | PB-D08-R05, PB-D08-R09 |
| PB-D08-AC-07 | PB-D08-R04, PB-D08-R09 |
| PB-D08-AC-08 | PB-D08-R10 |
| PB-D08-AC-09 | PB-D08-R07, PB-D08-R08, PB-D08-R10 |
| PB-D08-AC-10 | PB-D08-R11 |
| PB-D08-AC-11 | PB-D08-R12 |
| PB-D08-AC-12 | PB-D08-R13 |
| PB-D08-AC-13 | PB-D08-R13, PB-D08-R14 |
| PB-D08-AC-14 | PB-D08-R05, PB-D08-R08 |
| PB-D08-AC-15 | PB-D08-R15 |

#### PB-S02

| Ratified scenario | Related requirements |
|---|---|
| PB-S02-AC01 | PB-S02-R01, PB-S02-R02, PB-S02-R03, PB-S02-R13 |
| PB-S02-AC02 | PB-S02-R02 |
| PB-S02-AC03 | PB-S02-R03 |
| PB-S02-AC04 | PB-S02-R03 |
| PB-S02-AC05 | PB-S02-R04, PB-S02-R05, PB-S02-R13 |
| PB-S02-AC06 | PB-S02-R05 |
| PB-S02-AC07 | PB-S02-R06 |
| PB-S02-AC08 | PB-S02-R06 |
| PB-S02-AC09 | PB-S02-R07, PB-S02-R08, PB-S02-R12 |
| PB-S02-AC10 | PB-S02-R07, PB-S02-R09, PB-S02-R10 |
| PB-S02-AC11 | PB-S02-R01, PB-S02-R05 |
| PB-S02-AC12 | PB-S02-R11, PB-S02-R13 |
| PB-S02-AC13 | PB-S02-R05, PB-S02-R08, PB-S02-R15 |
| PB-S02-AC14 | PB-S02-R01, PB-S02-R14 |
| PB-S02-AC15 | PB-S02-R08, PB-S02-R12, PB-S02-R15 |
| PB-S02-AC16 | PB-S02-R16 |

#### PB-S03

| Ratified scenario | Related requirements |
|---|---|
| PB-S03-AC01 | PB-S03-R01, PB-S03-R07, PB-S03-R09, PB-S03-R10 |
| PB-S03-AC02 | PB-S03-R04 |
| PB-S03-AC03 | PB-S03-R12, PB-S03-R13 |
| PB-S03-AC04 | PB-S03-R12, PB-S03-R13 |
| PB-S03-AC05 | PB-S03-R04, PB-S03-R08 |
| PB-S03-AC06 | PB-S03-R01, PB-S03-R02, PB-S03-R08 |
| PB-S03-AC07 | PB-S03-R05, PB-S03-R06 |
| PB-S03-AC08 | PB-S03-R06, PB-S03-R11, PB-S03-R13 |
| PB-S03-AC09 | PB-S03-R07, PB-S03-R09, PB-S03-R11, PB-S03-R12, PB-S03-R14 |
| PB-S03-AC10 | PB-S03-R04, PB-S03-R08, PB-S03-R14 |
| PB-S03-AC11 | PB-S03-R07, PB-S03-R08, PB-S03-R14 |
| PB-S03-AC12 | PB-S03-R01, PB-S03-R03, PB-S03-R09, PB-S03-R12, PB-S03-R14 |
| PB-S03-AC13 | PB-S03-R09, PB-S03-R10 |
| PB-S03-AC14 | PB-S03-R15 |
| PB-S03-AC15 | PB-S03-R16 |
| PB-S03-AC16 | PB-S03-R05, PB-S03-R16 |
| PB-S03-AC17 | PB-S03-R11, PB-S03-R12, PB-S03-R17 |
| PB-S03-AC18 | PB-S03-R18 |

#### PB-S04

| Ratified scenario | Related requirements |
|---|---|
| PB-S04-AC01 | PB-S04-R01, PB-S04-R02, PB-S04-R04, PB-S04-R17 |
| PB-S04-AC02 | PB-S04-R03 |
| PB-S04-AC03 | PB-S04-R02, PB-S04-R05 |
| PB-S04-AC04 | PB-S04-R01, PB-S04-R04, PB-S04-R08, PB-S04-R19 |
| PB-S04-AC05 | PB-S04-R06, PB-S04-R07 |
| PB-S04-AC06 | PB-S04-R04, PB-S04-R07, PB-S04-R18 |
| PB-S04-AC07 | PB-S04-R04, PB-S04-R07, PB-S04-R09, PB-S04-R18 |
| PB-S04-AC08 | PB-S04-R07, PB-S04-R09, PB-S04-R18 |
| PB-S04-AC09 | PB-S04-R10 |
| PB-S04-AC10 | PB-S04-R10, PB-S04-R13 |
| PB-S04-AC11 | PB-S04-R11, PB-S04-R12 |
| PB-S04-AC12 | PB-S04-R12, PB-S04-R18 |
| PB-S04-AC13 | PB-S04-R13 |
| PB-S04-AC14 | PB-S04-R13, PB-S04-R14 |
| PB-S04-AC15 | PB-S04-R15 |
| PB-S04-AC16 | PB-S04-R16, PB-S04-R19 |
| PB-S04-AC17 | PB-S04-R16, PB-S04-R19 |
| PB-S04-AC18 | PB-S04-R16, PB-S04-R18 |
| PB-S04-AC19 | PB-S04-R02, PB-S04-R17, PB-S04-R18 |
| PB-S04-AC20 | PB-S04-R01, PB-S04-R20 |

#### PB-S05

| Ratified scenario | Related requirements |
|---|---|
| PB-S05-AC01 | PB-S05-R01, PB-S05-R05, PB-S05-R20 |
| PB-S05-AC02 | PB-S05-R01, PB-S05-R02, PB-S05-R08 |
| PB-S05-AC03 | PB-S05-R03 |
| PB-S05-AC04 | PB-S05-R03, PB-S05-R04 |
| PB-S05-AC05 | PB-S05-R01, PB-S05-R05, PB-S05-R12, PB-S05-R14 |
| PB-S05-AC06 | PB-S05-R06, PB-S05-R14, PB-S05-R15 |
| PB-S05-AC07 | PB-S05-R02, PB-S05-R07, PB-S05-R15 |
| PB-S05-AC08 | PB-S05-R07 |
| PB-S05-AC09 | PB-S05-R09, PB-S05-R20 |
| PB-S05-AC10 | PB-S05-R09, PB-S05-R10 |
| PB-S05-AC11 | PB-S05-R02, PB-S05-R11 |
| PB-S05-AC12 | PB-S05-R12, PB-S05-R14 |
| PB-S05-AC13 | PB-S05-R13 |
| PB-S05-AC14 | PB-S05-R13, PB-S05-R14, PB-S05-R22 |
| PB-S05-AC15 | PB-S05-R06, PB-S05-R14, PB-S05-R15 |
| PB-S05-AC16 | PB-S05-R16 |
| PB-S05-AC17 | PB-S05-R10, PB-S05-R14, PB-S05-R16, PB-S05-R17, PB-S05-R20 |
| PB-S05-AC18 | PB-S05-R18 |
| PB-S05-AC19 | PB-S05-R03, PB-S05-R19 |
| PB-S05-AC20 | PB-S05-R20 |
| PB-S05-AC21 | PB-S05-R07, PB-S05-R21 |
| PB-S05-AC22 | PB-S05-R08, PB-S05-R15, PB-S05-R22 |

#### PB-S06

| Ratified scenario | Related requirements |
|---|---|
| PB-S06-AC01 | PB-S06-R02 |
| PB-S06-AC02 | PB-S06-R03, PB-S06-R04, PB-S06-R21 |
| PB-S06-AC03 | PB-S06-R03, PB-S06-R04, PB-S06-R08 |
| PB-S06-AC04 | PB-S06-R04, PB-S06-R22 |
| PB-S06-AC05 | PB-S06-R01, PB-S06-R05, PB-S06-R09 |
| PB-S06-AC06 | PB-S06-R06, PB-S06-R09 |
| PB-S06-AC07 | PB-S06-R06, PB-S06-R07 |
| PB-S06-AC08 | PB-S06-R08, PB-S06-R21 |
| PB-S06-AC09 | PB-S06-R07, PB-S06-R09, PB-S06-R11 |
| PB-S06-AC10 | PB-S06-R07, PB-S06-R10 |
| PB-S06-AC11 | PB-S06-R09, PB-S06-R11 |
| PB-S06-AC12 | PB-S06-R12, PB-S06-R22 |
| PB-S06-AC13 | PB-S06-R01, PB-S06-R13 |
| PB-S06-AC14 | PB-S06-R14, PB-S06-R17 |
| PB-S06-AC15 | PB-S06-R15 |
| PB-S06-AC16 | PB-S06-R16, PB-S06-R22 |
| PB-S06-AC17 | PB-S06-R04, PB-S06-R17, PB-S06-R22 |
| PB-S06-AC18 | PB-S06-R02, PB-S06-R18 |
| PB-S06-AC19 | PB-S06-R12, PB-S06-R19 |
| PB-S06-AC20 | PB-S06-R01, PB-S06-R11, PB-S06-R20 |
| PB-S06-AC21 | PB-S06-R21 |
| PB-S06-AC22 | PB-S06-R22 |

#### PB-S07

| Ratified scenario | Related requirements |
|---|---|
| PB-S07-AC01 | PB-S07-R01, PB-S07-R04 |
| PB-S07-AC02 | PB-S07-R01, PB-S07-R02, PB-S07-R03, PB-S07-R04 |
| PB-S07-AC03 | PB-S07-R02, PB-S07-R03, PB-S07-R05 |
| PB-S07-AC04 | PB-S07-R05, PB-S07-R12 |
| PB-S07-AC05 | PB-S07-R06, PB-S07-R12 |
| PB-S07-AC06 | PB-S07-R06, PB-S07-R07 |
| PB-S07-AC07 | PB-S07-R08, PB-S07-R11 |
| PB-S07-AC08 | PB-S07-R02, PB-S07-R08, PB-S07-R09 |
| PB-S07-AC09 | PB-S07-R10, PB-S07-R16 |
| PB-S07-AC10 | PB-S07-R10, PB-S07-R11 |
| PB-S07-AC11 | PB-S07-R05, PB-S07-R12 |
| PB-S07-AC12 | PB-S07-R07, PB-S07-R11, PB-S07-R13 |
| PB-S07-AC13 | PB-S07-R14 |
| PB-S07-AC14 | PB-S07-R07, PB-S07-R14, PB-S07-R15 |
| PB-S07-AC15 | PB-S07-R06, PB-S07-R07, PB-S07-R15 |
| PB-S07-AC16 | PB-S07-R16 |
| PB-S07-AC17 | PB-S07-R17 |
| PB-S07-AC18 | PB-S07-R18 |
| PB-S07-AC19 | PB-S07-R13, PB-S07-R19 |
| PB-S07-AC20 | PB-S07-R20, PB-S07-R21 |
| PB-S07-AC21 | PB-S07-R19, PB-S07-R21 |
| PB-S07-AC22 | PB-S07-R22 |

### A.7 Proposed specification integration readiness checklist

- [x] Structural inventory: 213 mapped requirements, 211 linked scenarios, no missing or out-of-range identifiers in the expected series.
- [x] Per-requirement planned verification checks included.
- [x] PB-D01 pilot separately preserved and associated with future check layers.
- [ ] Owner and independent review of semantic mapping and planned check assertions against exact original ratifications.
- [x] Ratify PB-S08 decisions and matrix; any subsequent ambiguities or material new proposals still require review.
- [x] Final consolidation of PB-S01 and PB-S02–PB-S08 into owner-approved r2.1; dedicated three-file documentation-only integration scope ratified.
- [ ] Verify exact proposed documentation diff, references, identifier counts and applicable repository CI through separately authorized PR.
- [ ] Obtain explicit separate authorization for Phase C; implementation scope, trusted checks and fixtures must be approved.
- [ ] Obtain explicit separate authorization for Phase D and actual release/distribution when applicable.

### A.8 Current disposition

PB-D01–PB-D08 and PB-S02–PB-S07 remain ratified. PB-S08 is ratified and completed at the specification level; PB-S01 r2.1 is owner-approved for proposed documentation integration. Issue #30 remains the tracking reference; exact diff review, applicable CI and protected Git integration remain separate gates. Phases C and D remain deferred. No dependency acquisition, installation, invocation, implementation, distribution or release is authorized. No runtime or CI test results are claimed by this specification.
