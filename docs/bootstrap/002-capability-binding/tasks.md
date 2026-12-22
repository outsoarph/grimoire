# Generated task review view

Change: `chg-d87debd8-3f7e-4afb-9c91-298f7f009bec` · Revision 1

> Derived from tasks.json. This view is not approval or execution authority; readiness is derived from validated scope, policy, approved refs and prerequisite evidence.

## T001 — Capability Binding Declaration and Validation (PC-01)

Implement the exact ratified PC-01 and PC-RR02 declaration and draft validation contracts only after explicit authorization. Preserve every original acceptance outcome, the 52 canonical PC-01 assertion slots and RR02 clause and applicable Phase B supporting obligations in plan.md; no authority, activation, dependency acquisition or runtime invocation.

- Requirements: REQ-PC01-001, REQ-PC01-002, REQ-PC01-003, REQ-PC01-004, REQ-PC01-005, REQ-PC01-006, REQ-PC01-007, REQ-PC01-008, REQ-PC01-009, REQ-PC01-010, REQ-PC01-011, REQ-PC01-012, REQ-PC01-013, REQ-PC01-014, REQ-PC01-015, REQ-PC01-016, REQ-PC01-017, REQ-PC01-018, REQ-PC01-019, REQ-PC01-020, REQ-PCRR02-001, REQ-PCRR02-002, REQ-PCRR02-003, REQ-PCRR02-004, REQ-PCRR02-005, REQ-PCRR02-006, REQ-PCRR02-007, REQ-PCRR02-008, REQ-PCRR02-009, REQ-PCRR02-010, REQ-PCRR02-011, REQ-PCRR02-012, REQ-PCRR02-013, REQ-PCRR02-014, REQ-PCRR02-015, REQ-PCRR02-016, REQ-PCRR02-017, REQ-PCRR02-018
- Dependencies: None
- Risk: high
- Write scope: `packages/core/src/capability-binding.ts`, `schemas/capability-binding.schema.json`, `tests/capabilities/capability-binding.test.ts`, `schemas/README.md`, `tests/bootstrap/bootstrap-contract.test.ts`
- Checks: bootstrap-ci, contract, doc-review, golden, unit

Acceptance:
- PC-01-AC01: Supported version passes; unsupported versions fail (automated)
- PC-01-AC02: Duplicate keys, malformed encoding and oversized input fail (automated)
- PC-01-AC03: Embedded approval flags or executable operational fields fail (automated)
- PC-01-AC04: Unknown Grimoire skill fails (automated)
- PC-01-AC05: Duplicate or inconsistent binding identifiers fail (automated)
- PC-01-AC06: Branches, tags and abbreviated commits fail (automated)
- PC-01-AC07: Malformed hashes fail (automated)
- PC-01-AC08: Whitespace or newline changes produce a different digest (automated)
- PC-01-AC09: Traversal, absolute paths and unsafe separators fail (automated)
- PC-01-AC10: Missing referenced dependencies fail; unverified closure cannot advance (automated)
- PC-01-AC11: Duplicate, conflicting and cyclic fixtures fail (automated)
- PC-01-AC12: Omitted classification evaluates as optional without activating the binding (automated)
- PC-01-AC13: Unapproved required classifications fail or remain blocked (automated)
- PC-01-AC14: Advisory mode requesting mutation or delegation fails (automated)
- PC-01-AC15: Missing or contradictory required constraints fail validation (automated)
- PC-01-AC16: Missing, substituted or unverifiable references prevent progression (automated)
- PC-01-AC17: Missing or mismatched reviewed evidence cannot establish eligibility (automated)
- PC-01-AC18: A valid declaration or self-asserted approval grants no operational authority (automated)
- PC-01-AC19: Identical inputs and evidence produce equivalent outcomes without leaking sensitive context (automated)
- PC-01-AC20: New contract tests and existing regression checks pass with foundation-bound file hashes preserved (automated)
- PC-RR02-AC01: A hermetic synthetic v1 declaration supplies 14 known fields with correctly pinned reviewed local fixture refs and all evidence; valid-draft only. Reject number 1, unknown version, omitted required top-level key. (automated)
- PC-RR02-AC02: Reject invalid UTF-8, BOM, unpaired surrogate, comments/trailing commas, multiple roots, root array and decoded-equal escaped duplicate at root or inside a nested ref before last-key-wins; enforce root depth 1 and depth 32 accepted structurally/33 rejected. (automated)
- PC-RR02-AC03: 262,144 raw bytes accepted for size alone, 262,145 rejected even if whitespace; mutation of whitespace/newline/escape spelling produces distinct digest/revision validation, no truncated success or stale approval. (automated)
- PC-RR02-AC04: Inject extra nested property, null, unrecognized approval/enabled state, provider-specific flag, executable hook or wrong field type; all invalid, no raw secret emitted. (automated)
- PC-RR02-AC05: Consistent synthetic owner/capability/binding composite with reviewed inventory passes identity checks; unknown owner, noncanonical ID or conflicting selected identities invalid; missing trusted inventory unresolved; older revision of same logical binding retained but not independently active. (automated)
- PC-RR02-AC06: Valid exact fixture Git commit object format and digest verified from independent source evidence; reject branch/tag alias, abbreviated/upper/malformed SHA, mismatched object type/repo or digest; unverified exact commit remains unresolved. (automated)
- PC-RR02-AC07: Reject absolute/drive/UNC/backslash/traversal/encoded escapes, repeated separators, reserved or unsafe segments and case-fold path aliases, unsafe repo URL/credentials/alias, conflicting exact tuple digest; preserve valid original case. No symlink/store containment success assumed from lexical validation. (automated)
- PC-RR02-AC08: Synthetic graph with multiple root nodes and shared transitive dependency accepted structurally, each unique node counted once; 256 supporting nodes valid for count, 257 invalid; duplicate ID/node/edge, dangling, unreachable or cycle invalid. (automated)
- PC-RR02-AC09: Well-formed graph with reviewed exact graph/tuple evidence valid for closure; missing evidence unresolved; independently proved undeclared/missing support invalid; empty closure only with affirmative review, no dynamic discovery/download. (automated)
- PC-RR02-AC10: Omit classification -> optional without rewritten bytes or activity; required without policy ref invalid; well-formed but unverified policy unresolved; affirmatively unapproved required policy invalid; changed required policy demands review, no self-promotion/fallback. (automated)
- PC-RR02-AC11: Exact reviewed runtime feature and versioned input/output/mapping fixture refs match; version/digest/scope substitution invalid, unresolved ref/evidence yields unresolved; no actual adapter/provider proof or activation from a declaration. (automated)
- PC-RR02-AC12: Omitted permission category and [] both deny; use an independently bounded context scope ref; unknown category, wildcard/unbounded scope, advisory write/read/network/tool/delegation, read-only write or mutating delegation invalid; valid maxima alone not grants; recheck pilot narrower scope. (automated)
- PC-RR02-AC13: Well-formed pinned budget/retry/cancellation refs with independently reviewed finite and compatible fixture constraints; absent mandatory ref invalid; unknown/unproven constraints unresolved, known contradiction invalid. No default budget, fresh attempt decision, actual retry or execution. (automated)
- PC-RR02-AC14: Compare exact primary/support source, license and notice records plus review/closure references; absent mandatory ref invalid, unverified notice/review unresolved, mismatch invalid; license identifier/digest or no-notice assertion without independent review cannot establish eligibility or distribution approval. (automated)
- PC-RR02-AC15: A legitimately validated synthetic draft with no binding/operation approval remains nonoperational; malicious self-approval invalid; no dependency acquisition, consumable ref, runtime invocation or mutation; no selected upstream remains native standalone. (automated)
- PC-RR02-AC16: Same bounded raw bytes and identical independently supplied evidence yield equivalent exact typed result; known invalid dominates other unresolved items, unresolved-only prevents validated draft; check null/conditional fields, no fake digest for truncated input and no operational ref. (automated)
- PC-RR02-AC17: Many distinct malformed locations/known defects produce deterministic sorted sanitized diagnostics capped at 50 with truncation; duplicate/unknown malicious key and credential markers not leaked, statuses do not become passing due to cap or partial check. (automated)
- PC-RR02-AC18: At separately authorized implementation revision, synthetic verification through existing trusted contract root including installer/native regressions, foundation/registry unchanged, inactive real pilot reference only. No real dependency, provider call, tests run now, release or broader file authorization. (automated)