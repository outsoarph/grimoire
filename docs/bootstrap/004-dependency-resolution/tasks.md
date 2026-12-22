# Generated task review view

Change: `chg-c6fdce84-8326-40f1-84a4-10ced1698ac5` · Revision 1

> Derived from tasks.json. This view is not approval or execution authority; readiness is derived from validated scope, policy, approved refs and prerequisite evidence.

## T001 — PC-02 — Local Dependency Store, Resolution and Integrity Verification

Implement exact ratified PC-02 and RR04 synthetic store/resolver/byte handoff contracts only after separately verified execution authorization; preserve native authority and declaration validation, history, 56 scenarios and assertion slots, 28 refinement witnesses and 60 reciprocal Phase B supporting rows. No actual grants, dependency acquisition, invocation, canonical mutation, distribution or release.

- Requirements: REQ-PC02-001, REQ-PC02-002, REQ-PC02-003, REQ-PC02-004, REQ-PC02-005, REQ-PC02-006, REQ-PC02-007, REQ-PC02-008, REQ-PC02-009, REQ-PC02-010, REQ-PC02-011, REQ-PC02-012, REQ-PC02-013, REQ-PC02-014, REQ-PC02-015, REQ-PC02-016, REQ-PC02-017, REQ-PC02-018, REQ-PC02-019, REQ-PC02-020, REQ-PC02-021, REQ-PC02-022, REQ-PC02-023, REQ-PC02-024, REQ-PC02-025, REQ-PC02-026, REQ-PC02-027, REQ-PC02-028, REQ-PCRR04-001, REQ-PCRR04-002, REQ-PCRR04-003, REQ-PCRR04-004, REQ-PCRR04-005, REQ-PCRR04-006, REQ-PCRR04-007, REQ-PCRR04-008, REQ-PCRR04-009, REQ-PCRR04-010, REQ-PCRR04-011, REQ-PCRR04-012, REQ-PCRR04-013, REQ-PCRR04-014, REQ-PCRR04-015, REQ-PCRR04-016, REQ-PCRR04-017, REQ-PCRR04-018, REQ-PCRR04-019, REQ-PCRR04-020, REQ-PCRR04-021, REQ-PCRR04-022, REQ-PCRR04-023, REQ-PCRR04-024, REQ-PCRR04-025, REQ-PCRR04-026, REQ-PCRR04-027, REQ-PCRR04-028
- Dependencies: None
- Risk: high
- Write scope: `packages/core/src/dependency-resolver.ts`, `packages/core/src/dependency-store.ts`, `schemas/dependency-resolution.schema.json`, `schemas/dependency-store-record.schema.json`, `tests/capabilities/dependency-resolver.test.ts`, `tests/capabilities/dependency-store.test.ts`, `schemas/README.md`, `tests/bootstrap/bootstrap-contract.test.ts`
- Checks: bootstrap-ci, contract, doc-review, golden, unit

Acceptance:
- PC-02-AC01: Dependency from another project is not selected (automated)
- PC-02-AC02: Initialization and native skill installation create no dependency store (automated)
- PC-02-AC03: Equal bytes from different source identities cannot substitute (automated)
- PC-02-AC04: Stale or substituted declaration is rejected (automated)
- PC-02-AC05: Missing, revoked, expired or stale authority blocks resolution (automated)
- PC-02-AC06: Caller-supplied revision or digest overrides are rejected (automated)
- PC-02-AC07: Matching global dependency is ignored; local resolution makes no network request (automated)
- PC-02-AC08: Unapproved staging cannot establish availability (automated)
- PC-02-AC09: Missing or undeclared supporting artifact prevents activation. (automated)
- PC-02-AC10: Interrupted staging or verification produces no partial activation. (automated)
- PC-02-AC11: Conflicting transaction, unsafe lock or interrupted publication blocks activation. (automated)
- PC-02-AC12: Root replacement or traversal outside the store is rejected. (automated)
- PC-02-AC13: Symbolic links, hard-linked artifacts and nonregular files fail. (automated)
- PC-02-AC14: Oversized artifacts or closures fail safely. (automated)
- PC-02-AC15: Modified bytes or newline changes cause integrity failure. (automated)
- PC-02-AC16: Previously cached verification cannot bypass changed state. (automated)
- PC-02-AC17: Successful resolution produces a reference without exposing an arbitrary path (automated)
- PC-02-AC18: Modified or revoked dependency after resolution cannot be consumed (automated)
- PC-02-AC19: Synthetic failure conditions produce the corresponding typed results (automated)
- PC-02-AC20: All unsuccessful outcomes return a null artifact reference. (automated)
- PC-02-AC21: Previously verified missing artifact blocks pending classification. (automated)
- PC-02-AC22: Authorized optional ordinary absence may permit fallback; required or unsafe failure blocks. (automated)
- PC-02-AC23: Failed physical quarantine does not permit reuse (automated)
- PC-02-AC24: Uncertain incident persistence or unsupported filesystem guarantees prevent resolution (automated)
- PC-02-AC25: Failed upgrade leaves previous revisions and records intact. (automated)
- PC-02-AC26: New versions are ignored until reviewed; revoked rollback target is rejected. (automated)
- PC-02-AC27: Every tested attempt records identity, verification outcome, reason and disposition. (automated)
- PC-02-AC28: Existing registered checks pass without upstream acquisition, runtime execution or foundation-bound modifications. (automated)
- PC-RR04-AC01: Same pinned artifact in another project remains unavailable. (automated)
- PC-RR04-AC02: Native init/install leaves no dependency store. (automated)
- PC-RR04-AC03: Identical bytes with different repository/revision/path remain distinct. (automated)
- PC-RR04-AC04: Substituted or stale declaration blocks. (automated)
- PC-RR04-AC05: Missing, expired, revoked or changed authority blocks; no ref. (automated)
- PC-RR04-AC06: Caller override/extra fields rejected. (automated)
- PC-RR04-AC07: Offline verified resolution succeeds; unrelated global match ignored; zero network requests. (automated)
- PC-RR04-AC08: Unapproved staging/forged lock not eligible. (automated)
- PC-RR04-AC09: Missing/extra supporting node prevents activation. (automated)
- PC-RR04-AC10: Interrupt at each phase; no partial activation. (automated)
- PC-RR04-AC11: Conflicting transaction, expired lease with uncertain owner or uncertain commit blocks. (automated)
- PC-RR04-AC12: Root replacement/traversal rejected. (automated)
- PC-RR04-AC13: Synthetic links/nonregular files fail, including substituted open handle. (automated)
- PC-RR04-AC14: Boundary sizes accepted where otherwise valid; oversized/growth/truncation cannot authorize. (automated)
- PC-RR04-AC15: Modify byte/newline; integrity failure and logical deny. (automated)
- PC-RR04-AC16: Cached verification after modified bytes or head change fails. (automated)
- PC-RR04-AC17: Success ref contains no path; forged ref and expired evidence unusable. (automated)
- PC-RR04-AC18: Changed bytes, head or revoked grant blocks; concurrent replay denied; no bundle after uncertain claim. (automated)
- PC-RR04-AC19: Exercise each status and conflicting faults; safe disposition and no hidden status. (automated)
- PC-RR04-AC20: Inject audit failure and every unsuccessful status; no usable ref. (automated)
- PC-RR04-AC21: Remove previously verified support; blocked rather than fallback. (automated)
- PC-RR04-AC22: Optional eligible ordinary miss contrasted with required, unsafe, uncertain and previously verified loss. (automated)
- PC-RR04-AC23: Physical quarantine failure cannot permit reuse. (automated)
- PC-RR04-AC24: Inject deny persistence failure and unsafe lock; project blocked until verified recovery. (automated)
- PC-RR04-AC25: Interrupted upgrade leaves prior bytes/history intact; no implicit selection. (automated)
- PC-RR04-AC26: New version ignored; revoked/quarantined rollback denied. (automated)
- PC-RR04-AC27: Check evidence links, cap diagnostics, no secrets/raw paths; audit outage blocks. (automated)
- PC-RR04-AC28: Resolved data without invocation grant not consumed; no actual acquisition/runtime/foundation edits. (automated)