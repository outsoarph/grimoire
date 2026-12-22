# PC-01 native requirement projection

Exact original source: [Phase C r0.3.1](https://github.com/outsoarph/grimoire/blob/e13ab5dced85bbf2e51f5b99122720e1ecf7ae73/docs/11-phase-c-capability-implementation-contracts.md), §4 PC-01 and §3B.1/§8E RR02. Native aliases are solely structural identifiers, not new requirements or revised wording. Scenarios are repeated across requirement blocks only where the ratified reciprocal mapping requires it. Original criterion IDs remain canonical.

## ADDED Requirements

### REQ-PC01-001 — PC-01-R01

Versioned, Git-manageable JSON declaration

- **Scenario S-PC01-AC01:** PC-01-AC01 — Supported version passes; unsupported versions fail

### REQ-PC01-002 — PC-01-R02

Strict and bounded JSON parsing

- **Scenario S-PC01-AC02:** PC-01-AC02 — Duplicate keys, malformed encoding and oversized input fail

### REQ-PC01-003 — PC-01-R03

Reject unknown fields at every schema level

- **Scenario S-PC01-AC03:** PC-01-AC03 — Embedded approval flags or executable operational fields fail

### REQ-PC01-004 — PC-01-R04

Validate skill identity against reviewed native skill inventory

- **Scenario S-PC01-AC04:** PC-01-AC04 — Unknown Grimoire skill fails

### REQ-PC01-005 — PC-01-R05

Require stable, namespaced binding identity

- **Scenario S-PC01-AC05:** PC-01-AC05 — Duplicate or inconsistent binding identifiers fail

### REQ-PC01-006 — PC-01-R06

Require immutable source revision

- **Scenario S-PC01-AC06:** PC-01-AC06 — Branches, tags and abbreviated commits fail

### REQ-PC01-007 — PC-01-R07

Require correctly formed SHA-256 integrity records

- **Scenario S-PC01-AC07:** PC-01-AC07 — Malformed hashes fail

### REQ-PC01-008 — PC-01-R08

Preserve exact declaration bytes for identity calculation.

- **Scenario S-PC01-AC08:** PC-01-AC08 — Whitespace or newline changes produce a different digest

### REQ-PC01-009 — PC-01-R09

Reject unsafe and ambiguous artifact paths.

- **Scenario S-PC01-AC09:** PC-01-AC09 — Traversal, absolute paths and unsafe separators fail

### REQ-PC01-010 — PC-01-R10

Explicitly represent complete dependency closure.

- **Scenario S-PC01-AC10:** PC-01-AC10 — Missing referenced dependencies fail; unverified closure cannot advance

### REQ-PC01-011 — PC-01-R11

Reject conflicting dependency identities and graph cycles.

- **Scenario S-PC01-AC11:** PC-01-AC11 — Duplicate, conflicting and cyclic fixtures fail

### REQ-PC01-012 — PC-01-R12

Default to optional classification.

- **Scenario S-PC01-AC12:** PC-01-AC12 — Omitted classification evaluates as optional without activating the binding

### REQ-PC01-013 — PC-01-R13

Require reviewed policy references for required dependencies.

- **Scenario S-PC01-AC13:** PC-01-AC13 — Unapproved required classifications fail or remain blocked

### REQ-PC01-014 — PC-01-R14

Enforce consistency between execution mode and permission declarations.

- **Scenario S-PC01-AC14:** PC-01-AC14 — Advisory mode requesting mutation or delegation fails

### REQ-PC01-015 — PC-01-R15

Define provider-neutral runtime and bounded execution constraints.

- **Scenario S-PC01-AC15:** PC-01-AC15 — Missing or contradictory required constraints fail validation

### REQ-PC01-016 — PC-01-R16

Reference reviewed, versioned input and output contracts.

- **Scenario S-PC01-AC16:** PC-01-AC16 — Missing, substituted or unverifiable references prevent progression

### REQ-PC01-017 — PC-01-R17

Preserve source, licensing and notice provenance

- **Scenario S-PC01-AC17:** PC-01-AC17 — Missing or mismatched reviewed evidence cannot establish eligibility

### REQ-PC01-018 — PC-01-R18

Keep approvals, lifecycle and authority separate from declarations

- **Scenario S-PC01-AC18:** PC-01-AC18 — A valid declaration or self-asserted approval grants no operational authority

### REQ-PC01-019 — PC-01-R19

Produce deterministic, typed and sanitized validation results

- **Scenario S-PC01-AC19:** PC-01-AC19 — Identical inputs and evidence produce equivalent outcomes without leaking sensitive context

### REQ-PC01-020 — PC-01-R20

Establish trusted synthetic verification without changing the reviewed foundation

- **Scenario S-PC01-AC20:** PC-01-AC20 — New contract tests and existing regression checks pass with foundation-bound file hashes preserved

### REQ-PCRR02-001 — PC-RR02-R01

Accept only exact schemaVersion string "1" and closed 14-field top-level declaration with nested types and optionality in §4.1–4.2.

- **Scenario S-PCRR02-AC01:** PC-RR02-AC01 — A hermetic synthetic v1 declaration supplies 14 known fields with correctly pinned reviewed local fixture refs and all evidence; valid-draft only. Reject number 1, unknown version, omitted required top-level key.
- **Scenario S-PCRR02-AC04:** PC-RR02-AC04 — Inject extra nested property, null, unrecognized approval/enabled state, provider-specific flag, executable hook or wrong field type; all invalid, no raw secret emitted.

### REQ-PCRR02-002 — PC-RR02-R02

Enforce complete bounded raw UTF-8 strict JSON parsing, decoded duplicate keys in all objects, valid encoding, one object root and inclusive size/depth bounds §4.5.

- **Scenario S-PCRR02-AC02:** PC-RR02-AC02 — Reject invalid UTF-8, BOM, unpaired surrogate, comments/trailing commas, multiple roots, root array and decoded-equal escaped duplicate at root or inside a nested ref before last-key-wins; enforce root depth 1 and depth 32 accepted structurally/33 rejected.
- **Scenario S-PCRR02-AC03:** PC-RR02-AC03 — 262,144 raw bytes accepted for size alone, 262,145 rejected even if whitespace; mutation of whitespace/newline/escape spelling produces distinct digest/revision validation, no truncated success or stale approval.
- **Scenario S-PCRR02-AC17:** PC-RR02-AC17 — Many distinct malformed locations/known defects produce deterministic sorted sanitized diagnostics capped at 50 with truncation; duplicate/unknown malicious key and credential markers not leaked, statuses do not become passing due to cap or partial check.

### REQ-PCRR02-003 — PC-RR02-R03

Reject all unknown nested properties, unsupported types/nulls and operational or self-authorizing fields; no coercion or extension bags.

- **Scenario S-PCRR02-AC04:** PC-RR02-AC04 — Inject extra nested property, null, unrecognized approval/enabled state, provider-specific flag, executable hook or wrong field type; all invalid, no raw secret emitted.
- **Scenario S-PCRR02-AC15:** PC-RR02-AC15 — A legitimately validated synthetic draft with no binding/operation approval remains nonoperational; malicious self-approval invalid; no dependency acquisition, consumable ref, runtime invocation or mutation; no selected upstream remains native standalone.

### REQ-PCRR02-004 — PC-RR02-R04

Validate stable bindingId/ownerSkill/capability.id grammar and composition against independently reviewed native inventory and identity registry; retain historical revisions.

- **Scenario S-PCRR02-AC05:** PC-RR02-AC05 — Consistent synthetic owner/capability/binding composite with reviewed inventory passes identity checks; unknown owner, noncanonical ID or conflicting selected identities invalid; missing trusted inventory unresolved; older revision of same logical binding retained but not independently active.

### REQ-PCRR02-005 — PC-RR02-R05

Freeze exact Source/Integrity/ArtifactRef/VersionedRef grammar; require full object-format-specific Git commit proof and lower hex SHA-256 of original bytes.

- **Scenario S-PCRR02-AC06:** PC-RR02-AC06 — Valid exact fixture Git commit object format and digest verified from independent source evidence; reject branch/tag alias, abbreviated/upper/malformed SHA, mismatched object type/repo or digest; unverified exact commit remains unresolved.
- **Scenario S-PCRR02-AC07:** PC-RR02-AC07 — Reject absolute/drive/UNC/backslash/traversal/encoded escapes, repeated separators, reserved or unsafe segments and case-fold path aliases, unsafe repo URL/credentials/alias, conflicting exact tuple digest; preserve valid original case. No symlink/store containment success assumed from lexical validation.

### REQ-PCRR02-006 — PC-RR02-R06

Independently bind declaration revision to exact Git source and raw bytes; invalidate stale exact-revision approval on changed bytes, no normalization.

- **Scenario S-PCRR02-AC03:** PC-RR02-AC03 — 262,144 raw bytes accepted for size alone, 262,145 rejected even if whitespace; mutation of whitespace/newline/escape spelling produces distinct digest/revision validation, no truncated success or stale approval.
- **Scenario S-PCRR02-AC10:** PC-RR02-AC10 — Omit classification -> optional without rewritten bytes or activity; required without policy ref invalid; well-formed but unverified policy unresolved; affirmatively unapproved required policy invalid; changed required policy demands review, no self-promotion/fallback.
- **Scenario S-PCRR02-AC16:** PC-RR02-AC16 — Same bounded raw bytes and identical independently supplied evidence yield equivalent exact typed result; known invalid dominates other unresolved items, unresolved-only prevents validated draft; check null/conditional fields, no fake digest for truncated input and no operational ref.

### REQ-PCRR02-007 — PC-RR02-R07

Reject unsafe/artifact path or repository aliases and conflicting identities using §4.1 portable grammar and exact-source matching, independent of later physical store validation.

- **Scenario S-PCRR02-AC07:** PC-RR02-AC07 — Reject absolute/drive/UNC/backslash/traversal/encoded escapes, repeated separators, reserved or unsafe segments and case-fold path aliases, unsafe repo URL/credentials/alias, conflicting exact tuple digest; preserve valid original case. No symlink/store containment success assumed from lexical validation.

### REQ-PCRR02-008 — PC-RR02-R08

Explicitly represent root dependency graph and 0–256 individually pinned reachable supporting nodes, per-node provenance and artifact role; reject missing, duplicate, conflicting, unreachable or cyclic nodes/edges.

- **Scenario S-PCRR02-AC08:** PC-RR02-AC08 — Synthetic graph with multiple root nodes and shared transitive dependency accepted structurally, each unique node counted once; 256 supporting nodes valid for count, 257 invalid; duplicate ID/node/edge, dangling, unreachable or cycle invalid.

### REQ-PCRR02-009 — PC-RR02-R09

Require independent evidence that declared source and dependency closure match exact expected graph and complete tuple set; empty closure only with affirmative review; no discovery/acquisition.

- **Scenario S-PCRR02-AC09:** PC-RR02-AC09 — Well-formed graph with reviewed exact graph/tuple evidence valid for closure; missing evidence unresolved; independently proved undeclared/missing support invalid; empty closure only with affirmative review, no dynamic discovery/download.
- **Scenario S-PCRR02-AC14:** PC-RR02-AC14 — Compare exact primary/support source, license and notice records plus review/closure references; absent mandatory ref invalid, unverified notice/review unresolved, mismatch invalid; license identifier/digest or no-notice assertion without independent review cannot establish eligibility or distribution approval.

### REQ-PCRR02-010 — PC-RR02-R10

Omit classification only to derive optional; required demands independently reviewed exact workflow policy; required/optional change needs review and never automatic fallback/activation.

- **Scenario S-PCRR02-AC10:** PC-RR02-AC10 — Omit classification -> optional without rewritten bytes or activity; required without policy ref invalid; well-formed but unverified policy unresolved; affirmatively unapproved required policy invalid; changed required policy demands review, no self-promotion/fallback.

### REQ-PCRR02-011 — PC-RR02-R11

Declare only reviewed provider-neutral runtime compatibility/enforcement requirements and versioned exact input/output/normalization references; unresolved, substituted or incompatible references block eligibility.

- **Scenario S-PCRR02-AC11:** PC-RR02-AC11 — Exact reviewed runtime feature and versioned input/output/mapping fixture refs match; version/digest/scope substitution invalid, unresolved ref/evidence yields unresolved; no actual adapter/provider proof or activation from a declaration.

### REQ-PCRR02-012 — PC-RR02-R12

Freeze seven scoped permission maxima categories and static mode ceilings; omission denies; known contradiction invalid; permitted declarations grant no authority.

- **Scenario S-PCRR02-AC12:** PC-RR02-AC12 — Omitted permission category and [] both deny; use an independently bounded context scope ref; unknown category, wildcard/unbounded scope, advisory write/read/network/tool/delegation, read-only write or mutating delegation invalid; valid maxima alone not grants; recheck pilot narrower scope.

### REQ-PCRR02-013 — PC-RR02-R13

Require exact versioned budget/retry/cancellation references; unreviewed, missing, unbounded or incompatible definitions cannot establish eligibility; no new universal operational numerical limit or implicit continuation.

- **Scenario S-PCRR02-AC13:** PC-RR02-AC13 — Well-formed pinned budget/retry/cancellation refs with independently reviewed finite and compatible fixture constraints; absent mandatory ref invalid; unknown/unproven constraints unresolved, known contradiction invalid. No default budget, fresh attempt decision, actual retry or execution.

### REQ-PCRR02-014 — PC-RR02-R14

Preserve primary/supporting source, license-record, notice and review/closure references; independently establish exact matching evidence; identification is not license-use, authority or redistribution approval.

- **Scenario S-PCRR02-AC09:** PC-RR02-AC09 — Well-formed graph with reviewed exact graph/tuple evidence valid for closure; missing evidence unresolved; independently proved undeclared/missing support invalid; empty closure only with affirmative review, no dynamic discovery/download.
- **Scenario S-PCRR02-AC14:** PC-RR02-AC14 — Compare exact primary/support source, license and notice records plus review/closure references; absent mandatory ref invalid, unverified notice/review unresolved, mismatch invalid; license identifier/digest or no-notice assertion without independent review cannot establish eligibility or distribution approval.

### REQ-PCRR02-015 — PC-RR02-R15

Separate validation from approved operational state and use independently evaluated evidence; reject affirmative mismatch; unresolved evidence remains blocked; no automatic acquisition/invocation or canonical permission.

- **Scenario S-PCRR02-AC01:** PC-RR02-AC01 — A hermetic synthetic v1 declaration supplies 14 known fields with correctly pinned reviewed local fixture refs and all evidence; valid-draft only. Reject number 1, unknown version, omitted required top-level key.
- **Scenario S-PCRR02-AC05:** PC-RR02-AC05 — Consistent synthetic owner/capability/binding composite with reviewed inventory passes identity checks; unknown owner, noncanonical ID or conflicting selected identities invalid; missing trusted inventory unresolved; older revision of same logical binding retained but not independently active.
- **Scenario S-PCRR02-AC06:** PC-RR02-AC06 — Valid exact fixture Git commit object format and digest verified from independent source evidence; reject branch/tag alias, abbreviated/upper/malformed SHA, mismatched object type/repo or digest; unverified exact commit remains unresolved.
- **Scenario S-PCRR02-AC11:** PC-RR02-AC11 — Exact reviewed runtime feature and versioned input/output/mapping fixture refs match; version/digest/scope substitution invalid, unresolved ref/evidence yields unresolved; no actual adapter/provider proof or activation from a declaration.
- **Scenario S-PCRR02-AC14:** PC-RR02-AC14 — Compare exact primary/support source, license and notice records plus review/closure references; absent mandatory ref invalid, unverified notice/review unresolved, mismatch invalid; license identifier/digest or no-notice assertion without independent review cannot establish eligibility or distribution approval.
- **Scenario S-PCRR02-AC15:** PC-RR02-AC15 — A legitimately validated synthetic draft with no binding/operation approval remains nonoperational; malicious self-approval invalid; no dependency acquisition, consumable ref, runtime invocation or mutation; no selected upstream remains native standalone.

### REQ-PCRR02-016 — PC-RR02-R16

Emit only §4.6 typed deterministic result, INVALID > EVIDENCE_UNRESOLVED > VALIDATED_DRAFT eligibility rule, closed diagnostic codes and conditional nullable fields.

- **Scenario S-PCRR02-AC01:** PC-RR02-AC01 — A hermetic synthetic v1 declaration supplies 14 known fields with correctly pinned reviewed local fixture refs and all evidence; valid-draft only. Reject number 1, unknown version, omitted required top-level key.
- **Scenario S-PCRR02-AC16:** PC-RR02-AC16 — Same bounded raw bytes and identical independently supplied evidence yield equivalent exact typed result; known invalid dominates other unresolved items, unresolved-only prevents validated draft; check null/conditional fields, no fake digest for truncated input and no operational ref.

### REQ-PCRR02-017 — PC-RR02-R17

Sanitize diagnostics, deterministically dedupe/order/cap at 50, no unknown raw keys/secrets/values, truncated or incomplete validation never converted to success.

- **Scenario S-PCRR02-AC04:** PC-RR02-AC04 — Inject extra nested property, null, unrecognized approval/enabled state, provider-specific flag, executable hook or wrong field type; all invalid, no raw secret emitted.
- **Scenario S-PCRR02-AC17:** PC-RR02-AC17 — Many distinct malformed locations/known defects produce deterministic sorted sanitized diagnostics capped at 50 with truncation; duplicate/unknown malicious key and credential markers not leaked, statuses do not become passing due to cap or partial check.

### REQ-PCRR02-018 — PC-RR02-R18

Preserve exact optional/advisory-only pilot and native independent workflow, synthetic-only verification and existing trusted check/foundation path ceiling; no live declaration, provider, install or new public commands.

- **Scenario S-PCRR02-AC12:** PC-RR02-AC12 — Omitted permission category and [] both deny; use an independently bounded context scope ref; unknown category, wildcard/unbounded scope, advisory write/read/network/tool/delegation, read-only write or mutating delegation invalid; valid maxima alone not grants; recheck pilot narrower scope.
- **Scenario S-PCRR02-AC15:** PC-RR02-AC15 — A legitimately validated synthetic draft with no binding/operation approval remains nonoperational; malicious self-approval invalid; no dependency acquisition, consumable ref, runtime invocation or mutation; no selected upstream remains native standalone.
- **Scenario S-PCRR02-AC18:** PC-RR02-AC18 — At separately authorized implementation revision, synthetic verification through existing trusted contract root including installer/native regressions, foundation/registry unchanged, inactive real pilot reference only. No real dependency, provider call, tests run now, release or broader file authorization.
