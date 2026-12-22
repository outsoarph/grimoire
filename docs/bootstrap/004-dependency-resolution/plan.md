# PC-02 implementation and verification plan

Planning only, all PC-02 implementation evidence NOT_RUN. [Phase C r0.3.1](https://github.com/outsoarph/grimoire/blob/e47ac32bcab638cc2600f07298c10f23072642ac/docs/11-phase-c-capability-implementation-contracts.md) sole normative design source. Parent #32, issue #43, predecessors #33 and #37 completed. T001 executes only after separately approved native integration and exact-ref execution authorization. No automatic dispatch.

| Checkpoint | Plan | Witness range (PC-02 and RR04) |
|---|---|---|
| CP01 identity and schema | Closed record/schema parity; exact RR02 raw declaration verification, complete tuple and graph, independent provenance/approval, domain-separated RR03 digest, limits/parser; reject extra and caller override. | 01–07, 14–15 |
| CP02 store and transactions | Synthetic protected coordination, root and file identity; stage complete closure, durable PREPARED/STAGED/VERIFIED/COMMITTED and atomic head; inject interruption at each transition, unsafe locks, unsupported semantics, root/type/alias escapes; no partial eligibility. | 08–16, 23–26 |
| CP03 resolution and classification | Revalidate current RR03 authority and protected boundary, exact graph, head, deny index and byte integrity; deterministic nine statuses and precedence, safe optional fallback only. | 04–07, 16–17, 19–24, 27 |
| CP04 handoff | Finite single-use opaque ref, atomic claim and final bounded original-byte bundle; independent fresh resolution and invocation gate at synthetic handoff, invalidation on changes/races/uncertainty, proof/no effect assertions. | 17–18, 20, 23–24, 27–28 |
| CP05 lifecycle and recovery | Explicit eligible rollback/upgrade, immutable prior head and history, incident durability and denial, no automatic recovery or selection; verify all dependent tuple associations. | 21–27 |
| CP06 integrated regression | Full local contract and native regression, all 56 scenarios, 56 canonical slots, 28 supplemental rows, 60 reciprocal Phase B links; no actual upstream operations, no outside-scope paths. | 01–28 |

Sequential test-first sub-checkpoints, not separate dispatches. Unsupported protected filesystem or coordinator guarantees, incomplete evidence or unsafe state block; stop on unexpected failures, retain immutable candidate and receipts, no corrections or recovery without separately authorized scope.

Native loadChange explicit inputs: CONSTITUTION.md; standards docs/02-architecture.md, docs/03-technical-specification.md, docs/10-phase-b-dependency-capability-contracts.md and docs/11-phase-c-capability-implementation-contracts.md; policies docs/06-security-governance.md, docs/bootstrap/001-foundation/check-contract.md and scripts/bootstrap/check-registry.ts; configs package.json and package-lock.json. Exact digest from native loader; no operational grant derived. tasks.md generated and excluded from normative binding.

Future registered checks unit, contract, bootstrap-ci, golden, doc-review. Verify existing foundation, targeted synthetic dependency tests and full regression without registry or toolchain changes; additive bootstrap test anchor. All 56 synthetic observable criteria projected as automated, with mandatory separate documentary and independent human review; neither automation nor schema validation is human approval. Runtime-smoke unavailable/not authorized. Exact eight product paths in tasks.json; no real grants, acquisition or effects. ER07/ER08 independently verified exact approval binding, isolated execution/FS readiness and explicit bounded authorization required. No downstream slice or Phase D authority.

## Exact documentary traceability (all NOT_RUN)

56 original assertion slots, 28 original scenario inverses, 28 original Phase B reciprocal supports, 28 RR04 forward and local inverse rows, 84 inverse refinement rows and 60 reciprocal Phase B supporting rows. Preserve each clause, additional negative and boundary witness, and other-package links as context; no authority for other packages. All actual runtime, provider and distribution routes remain deferred.

### Original assertion slots

| Requirement | Assertion slot | Original AC | Exact witness | Method/status |
| --- | --- | --- | --- | --- |
| PC-02-R01 | V-PC-02-R01/A01 | PC-02-AC01 | Resolve in project A and present identical artifact in project B; no cross-project lookup/substitution. | T — contract / store and resolver; NOT_RUN |
| PC-02-R01 | V-PC-02-R01/A02 | PC-02-AC01 | PC-RR04-AC01: Same pinned artifact in another project remains unavailable. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R02 | V-PC-02-R02/A01 | PC-02-AC02 | Native init/install and no-binding operation do not create dependency store or acquire artifacts. | T — contract / store and resolver; NOT_RUN |
| PC-02-R02 | V-PC-02-R02/A02 | PC-02-AC02 | PC-RR04-AC02: Native init/install leaves no dependency store. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R03 | V-PC-02-R03/A01 | PC-02-AC03 | Different repository/revision/path/digest tuples with equal bytes remain distinct identities. | T — contract / store and resolver; NOT_RUN |
| PC-02-R03 | V-PC-02-R03/A02 | PC-02-AC03 | PC-RR04-AC03: Identical bytes with different repository/revision/path remain distinct. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R04 | V-PC-02-R04/A01 | PC-02-AC04 | Stale/substituted declaration revision/digest fails before storage selection. | T — contract / store and resolver; NOT_RUN |
| PC-02-R04 | V-PC-02-R04/A02 | PC-02-AC04 | PC-RR04-AC04: Substituted or stale declaration blocks. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R05 | V-PC-02-R05/A01 | PC-02-AC05 | Missing, revoked, expired, stale or invalid current resolution authority blocks. | T — contract / store and resolver; NOT_RUN |
| PC-02-R05 | V-PC-02-R05/A02 | PC-02-AC05 | PC-RR04-AC05: Missing, expired, revoked or changed authority blocks; no ref. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R06 | V-PC-02-R06/A01 | PC-02-AC06 | Caller overrides of revision/path/digest cannot select content different from approved declaration. | T — contract / store and resolver; NOT_RUN |
| PC-02-R06 | V-PC-02-R06/A02 | PC-02-AC06 | PC-RR04-AC06: Caller override/extra fields rejected. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R07 | V-PC-02-R07/A01 | PC-02-AC07 | Place matching dependency outside managed store; ignore it; monitor resolution no download, external fetch or network. | T — contract / store and resolver; NOT_RUN |
| PC-02-R07 | V-PC-02-R07/A02 | PC-02-AC07 | PC-RR04-AC07: Offline verified resolution succeeds; unrelated global match ignored; zero network requests. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R08 | V-PC-02-R08/A01 | PC-02-AC08 | Stage synthetic bytes without required authorization; no eligible activation. | T — contract / store and resolver; NOT_RUN |
| PC-02-R08 | V-PC-02-R08/A02 | PC-02-AC08 | PC-RR04-AC08: Unapproved staging/forged lock not eligible. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R09 | V-PC-02-R09/A01 | PC-02-AC09 | Require entire declared supporting/transitive closure and each identity/digest; missing/extra/undeclared supporting artifacts prevent activation. | T — contract / store and resolver; NOT_RUN |
| PC-02-R09 | V-PC-02-R09/A02 | PC-02-AC09 | PC-RR04-AC09: Missing/extra supporting node prevents activation. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R10 | V-PC-02-R10/A01 | PC-02-AC10 | Inject interruption before/at publication of generation; no partial activation; prior valid generation remains. | T — contract / store and resolver; NOT_RUN |
| PC-02-R10 | V-PC-02-R10/A02 | PC-02-AC10 | PC-RR04-AC10: Interrupt at each phase; no partial activation. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R11 | V-PC-02-R11/A01 | PC-02-AC11 | Simulate conflicting lock/unsafe lock/interrupted transaction; no eligibility from uncertain concurrent state. | T — contract / store and resolver; NOT_RUN |
| PC-02-R11 | V-PC-02-R11/A02 | PC-02-AC11 | PC-RR04-AC11: Conflicting transaction, expired lease with uncertain owner or uncertain commit blocks. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R12 | V-PC-02-R12/A01 | PC-02-AC12 | Resolve project root and store containment, reject root replacement/traversal/outside path. | T — contract / store and resolver; NOT_RUN |
| PC-02-R12 | V-PC-02-R12/A02 | PC-02-AC12 | PC-RR04-AC12: Root replacement/traversal rejected. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R13 | V-PC-02-R13/A01 | PC-02-AC13 | Reject symlink, hard-linked alias and nonregular file; no unsafe consumption, account for unsupported platform fail-closed. | T — contract / store and resolver; NOT_RUN |
| PC-02-R13 | V-PC-02-R13/A02 | PC-02-AC13 | PC-RR04-AC13: Synthetic links/nonregular files fail, including substituted open handle. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R14 | V-PC-02-R14/A01 | PC-02-AC14 | Exercise artifact 4 MiB, complete closure 32 MiB, and 256-supporting-entry bounds at/over; reject oversized reads without partial success. | T — contract / store and resolver; NOT_RUN |
| PC-02-R14 | V-PC-02-R14/A02 | PC-02-AC14 | PC-RR04-AC14: Boundary sizes accepted where otherwise valid; oversized/growth/truncation cannot authorize. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R15 | V-PC-02-R15/A01 | PC-02-AC15 | Compare exact original bytes and digest; modified content/newline conversion causes integrity failure. | T — contract / store and resolver; NOT_RUN |
| PC-02-R15 | V-PC-02-R15/A02 | PC-02-AC15 | PC-RR04-AC15: Modify byte/newline; integrity failure and logical deny. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R16 | V-PC-02-R16/A01 | PC-02-AC16 | Modify dependency or relevant grant after cached verification; repeat resolution must revalidate and fail. | T — contract / store and resolver; NOT_RUN |
| PC-02-R16 | V-PC-02-R16/A02 | PC-02-AC16 | PC-RR04-AC16: Cached verification after modified bytes or head change fails. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R17 | V-PC-02-R17/A01 | PC-02-AC17 | Successful result gives opaque single-use reference not caller-selected path; repeated use rejected by existing contract. | T — contract / store and resolver; NOT_RUN |
| PC-02-R17 | V-PC-02-R17/A02 | PC-02-AC17 | PC-RR04-AC17: Success ref contains no path; forged ref and expired evidence unusable. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R18 | V-PC-02-R18/A01 | PC-02-AC18 | Modify artifact/supporting closure or revoke authority after resolve; handoff fresh exact-byte/closure/grant check rejects stale reference; consume single-use ref once. | T — contract / store and resolver; NOT_RUN |
| PC-02-R18 | V-PC-02-R18/A02 | PC-02-AC18 | PC-RR04-AC18: Changed bytes, head or revoked grant blocks; concurrent replay denied; no bundle after uncertain claim. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R19 | V-PC-02-R19/A01 | PC-02-AC19 | Exercise RESOLVED, NOT_FOUND, UNAVAILABLE, INCOMPLETE_CLOSURE, INVALID_DECLARATION, UNAPPROVED, INTEGRITY_FAILED, UNSAFE, QUARANTINED with corresponding result/disposition. | T — contract / store and resolver; NOT_RUN |
| PC-02-R19 | V-PC-02-R19/A02 | PC-02-AC19 | PC-RR04-AC19: Exercise each status and conflicting faults; safe disposition and no hidden status. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R20 | V-PC-02-R20/A01 | PC-02-AC20 | Every unsuccessful result artifactRef null; success is equivalent to verified read-only ref, not invocation authorization. | T — contract / store and resolver; NOT_RUN |
| PC-02-R20 | V-PC-02-R20/A02 | PC-02-AC20 | PC-RR04-AC20: Inject audit failure and every unsuccessful status; no usable ref. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R21 | V-PC-02-R21/A01 | PC-02-AC21 | Known never-acquired absence vs unexpectedly missing previously verified bytes distinguished; latter blocks pending classification. | T — contract / store and resolver; NOT_RUN |
| PC-02-R21 | V-PC-02-R21/A02 | PC-02-AC21 | PC-RR04-AC21: Remove previously verified support; blocked rather than fallback. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R22 | V-PC-02-R22/A01 | PC-02-AC22 | Optional safe ordinary absence explicit fallback eligibility only; required or unsafe condition blocks, not automatic execution. | T — contract / store and resolver; NOT_RUN |
| PC-02-R22 | V-PC-02-R22/A02 | PC-02-AC22 | PC-RR04-AC22: Optional eligible ordinary miss contrasted with required, unsafe, uncertain and previously verified loss. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R23 | V-PC-02-R23/A01 | PC-02-AC23 | Inject physical quarantine failure; logical deny persists, reference can't be consumed. | T — contract / store and resolver; NOT_RUN |
| PC-02-R23 | V-PC-02-R23/A02 | PC-02-AC23 | PC-RR04-AC23: Physical quarantine failure cannot permit reuse. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R24 | V-PC-02-R24/A01 | PC-02-AC24 | Inject failure to persist blocking/incident record or unsupported filesystem guarantees; fail closed rather than infer safe reuse. | T — contract / store and resolver; NOT_RUN |
| PC-02-R24 | V-PC-02-R24/A02 | PC-02-AC24 | PC-RR04-AC24: Inject deny persistence failure and unsafe lock; project blocked until verified recovery. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R25 | V-PC-02-R25/A01 | PC-02-AC25 | Failed new generation/upgrade leaves previous immutable revision and historical evidence intact. | T — contract / store and resolver; NOT_RUN |
| PC-02-R25 | V-PC-02-R25/A02 | PC-02-AC25 | PC-RR04-AC25: Interrupted upgrade leaves prior bytes/history intact; no implicit selection. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R26 | V-PC-02-R26/A01 | PC-02-AC26 | Ignore new revision until independently reviewed; explicit eligible rollback preserves identity/history, revoked/quarantined target rejected. | T/H — contract / store and resolver; independent review; NOT_RUN |
| PC-02-R26 | V-PC-02-R26/A02 | PC-02-AC26 | PC-RR04-AC26: New version ignored; revoked/quarantined rollback denied. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R27 | V-PC-02-R27/A01 | PC-02-AC27 | Inspect sanitized resolution result/evidence for exact identity, verification status, reason and disposition; no raw secrets. | T — contract / store and resolver; NOT_RUN |
| PC-02-R27 | V-PC-02-R27/A02 | PC-02-AC27 | PC-RR04-AC27: Check evidence links, cap diagnostics, no secrets/raw paths; audit outage blocks. | Synthetic / documentary per ratified dossier; NOT_RUN |
| PC-02-R28 | V-PC-02-R28/A01 | PC-02-AC28 | Successful synthetic resolution never launches actual upstream or independently authorizes invocation; existing checks/foundation preserved. | S/T — contract / store and resolver; NOT_RUN |
| PC-02-R28 | V-PC-02-R28/A02 | PC-02-AC28 | PC-RR04-AC28: Resolved data without invocation grant not consumed; no actual acquisition/runtime/foundation edits. | Synthetic / documentary per ratified dossier; NOT_RUN |

### Original scenario inverse

| Scenario | Requirement | Exact original outcome | Assertion slots |
| --- | --- | --- | --- |
| PC-02-AC01 | PC-02-R01 | P-PC-02-AC01: Dependency from another project is not selected | V-PC-02-R01/A01, V-PC-02-R01/A02 |
| PC-02-AC02 | PC-02-R02 | P-PC-02-AC02: Initialization and native skill installation create no dependency store | V-PC-02-R02/A01, V-PC-02-R02/A02 |
| PC-02-AC03 | PC-02-R03 | P-PC-02-AC03: Equal bytes from different source identities cannot substitute | V-PC-02-R03/A01, V-PC-02-R03/A02 |
| PC-02-AC04 | PC-02-R04 | P-PC-02-AC04: Stale or substituted declaration is rejected | V-PC-02-R04/A01, V-PC-02-R04/A02 |
| PC-02-AC05 | PC-02-R05 | P-PC-02-AC05: Missing, revoked, expired or stale authority blocks resolution | V-PC-02-R05/A01, V-PC-02-R05/A02 |
| PC-02-AC06 | PC-02-R06 | P-PC-02-AC06: Caller-supplied revision or digest overrides are rejected | V-PC-02-R06/A01, V-PC-02-R06/A02 |
| PC-02-AC07 | PC-02-R07 | P-PC-02-AC07: Matching global dependency is ignored; local resolution makes no network request | V-PC-02-R07/A01, V-PC-02-R07/A02 |
| PC-02-AC08 | PC-02-R08 | P-PC-02-AC08: Unapproved staging cannot establish availability | V-PC-02-R08/A01, V-PC-02-R08/A02 |
| PC-02-AC09 | PC-02-R09 | P-PC-02-AC09: Missing or undeclared supporting artifact prevents activation. | V-PC-02-R09/A01, V-PC-02-R09/A02 |
| PC-02-AC10 | PC-02-R10 | P-PC-02-AC10: Interrupted staging or verification produces no partial activation. | V-PC-02-R10/A01, V-PC-02-R10/A02 |
| PC-02-AC11 | PC-02-R11 | P-PC-02-AC11: Conflicting transaction, unsafe lock or interrupted publication blocks activation. | V-PC-02-R11/A01, V-PC-02-R11/A02 |
| PC-02-AC12 | PC-02-R12 | P-PC-02-AC12: Root replacement or traversal outside the store is rejected. | V-PC-02-R12/A01, V-PC-02-R12/A02 |
| PC-02-AC13 | PC-02-R13 | P-PC-02-AC13: Symbolic links, hard-linked artifacts and nonregular files fail. | V-PC-02-R13/A01, V-PC-02-R13/A02 |
| PC-02-AC14 | PC-02-R14 | P-PC-02-AC14: Oversized artifacts or closures fail safely. | V-PC-02-R14/A01, V-PC-02-R14/A02 |
| PC-02-AC15 | PC-02-R15 | P-PC-02-AC15: Modified bytes or newline changes cause integrity failure. | V-PC-02-R15/A01, V-PC-02-R15/A02 |
| PC-02-AC16 | PC-02-R16 | P-PC-02-AC16: Previously cached verification cannot bypass changed state. | V-PC-02-R16/A01, V-PC-02-R16/A02 |
| PC-02-AC17 | PC-02-R17 | P-PC-02-AC17: Successful resolution produces a reference without exposing an arbitrary path | V-PC-02-R17/A01, V-PC-02-R17/A02 |
| PC-02-AC18 | PC-02-R18 | P-PC-02-AC18: Modified or revoked dependency after resolution cannot be consumed | V-PC-02-R18/A01, V-PC-02-R18/A02 |
| PC-02-AC19 | PC-02-R19 | P-PC-02-AC19: Synthetic failure conditions produce the corresponding typed results | V-PC-02-R19/A01, V-PC-02-R19/A02 |
| PC-02-AC20 | PC-02-R20 | P-PC-02-AC20: All unsuccessful outcomes return a null artifact reference. | V-PC-02-R20/A01, V-PC-02-R20/A02 |
| PC-02-AC21 | PC-02-R21 | P-PC-02-AC21: Previously verified missing artifact blocks pending classification. | V-PC-02-R21/A01, V-PC-02-R21/A02 |
| PC-02-AC22 | PC-02-R22 | P-PC-02-AC22: Authorized optional ordinary absence may permit fallback; required or unsafe failure blocks. | V-PC-02-R22/A01, V-PC-02-R22/A02 |
| PC-02-AC23 | PC-02-R23 | P-PC-02-AC23: Failed physical quarantine does not permit reuse | V-PC-02-R23/A01, V-PC-02-R23/A02 |
| PC-02-AC24 | PC-02-R24 | P-PC-02-AC24: Uncertain incident persistence or unsupported filesystem guarantees prevent resolution | V-PC-02-R24/A01, V-PC-02-R24/A02 |
| PC-02-AC25 | PC-02-R25 | P-PC-02-AC25: Failed upgrade leaves previous revisions and records intact. | V-PC-02-R25/A01, V-PC-02-R25/A02 |
| PC-02-AC26 | PC-02-R26 | P-PC-02-AC26: New versions are ignored until reviewed; revoked rollback target is rejected. | V-PC-02-R26/A01, V-PC-02-R26/A02 |
| PC-02-AC27 | PC-02-R27 | P-PC-02-AC27: Every tested attempt records identity, verification outcome, reason and disposition. | V-PC-02-R27/A01, V-PC-02-R27/A02 |
| PC-02-AC28 | PC-02-R28 | P-PC-02-AC28: Existing registered checks pass without upstream acquisition, runtime execution or foundation-bound modifications. | V-PC-02-R28/A01, V-PC-02-R28/A02 |

### Original Phase B reciprocal support

| Requirement | Original B supporting check IDs | Original C assertion slots |
| --- | --- | --- |
| PC-02-R01 | V-PB-D04-R03, V-PB-S03-R04 | V-PC-02-R01/A01, V-PC-02-R01/A02 |
| PC-02-R02 | V-PB-D08-R01, V-PB-S07-R04 | V-PC-02-R02/A01, V-PC-02-R02/A02 |
| PC-02-R03 | V-PB-D02-R01, V-PB-D04-R05, V-PB-D08-R05, V-PB-D08-R09, V-PB-S03-R07, V-PB-S03-R08, V-PB-S07-R06, V-PB-S07-R15 | V-PC-02-R03/A01, V-PC-02-R03/A02 |
| PC-02-R04 | V-PB-D04-R01, V-PB-D04-R06, V-PB-S02-R14, V-PB-S03-R01 | V-PC-02-R04/A01, V-PC-02-R04/A02 |
| PC-02-R05 | V-PB-D04-R08, V-PB-S03-R03, V-PB-S03-R09, V-PB-S03-R14 | V-PC-02-R05/A01, V-PC-02-R05/A02 |
| PC-02-R06 | V-PB-D04-R06, V-PB-S03-R02 | V-PC-02-R06/A01, V-PC-02-R06/A02 |
| PC-02-R07 | V-PB-D02-R06, V-PB-D04-R03, V-PB-D08-R04, V-PB-S03-R04, V-PB-S03-R08, V-PB-S07-R04 | V-PC-02-R07/A01, V-PC-02-R07/A02 |
| PC-02-R08 | V-PB-D04-R02, V-PB-D04-R04, V-PB-D08-R04, V-PB-S03-R05, V-PB-S07-R14 | V-PC-02-R08/A01, V-PC-02-R08/A02 |
| PC-02-R09 | V-PB-D02-R05, V-PB-D04-R04, V-PB-D04-R09, V-PB-D08-R09, V-PB-S03-R06, V-PB-S07-R14, V-PB-S07-R15 | V-PC-02-R09/A01, V-PC-02-R09/A02 |
| PC-02-R10 | V-PB-D04-R04, V-PB-D04-R05, V-PB-D04-R09, V-PB-S03-R06, V-PB-S07-R14 | V-PC-02-R10/A01, V-PC-02-R10/A02 |
| PC-02-R11 | V-PB-D04-R09, V-PB-S03-R06 | V-PC-02-R11/A01, V-PC-02-R11/A02 |
| PC-02-R12 | V-PB-D04-R07, V-PB-S03-R04, V-PB-S03-R08 | V-PC-02-R12/A01, V-PC-02-R12/A02 |
| PC-02-R13 | V-PB-D04-R07, V-PB-S03-R08, V-PB-S07-R12 | V-PC-02-R13/A01, V-PC-02-R13/A02 |
| PC-02-R14 | V-PB-S03-R07, V-PB-S03-R08 | V-PC-02-R14/A01, V-PC-02-R14/A02 |
| PC-02-R15 | V-PB-D02-R02, V-PB-D02-R03, V-PB-D02-R04, V-PB-D04-R04, V-PB-D04-R08, V-PB-D04-R10, V-PB-D08-R09, V-PB-S03-R07, V-PB-S03-R14, V-PB-S07-R06, V-PB-S07-R12, V-PB-S07-R15 | V-PC-02-R15/A01, V-PC-02-R15/A02 |
| PC-02-R16 | V-PB-D04-R08, V-PB-S03-R03, V-PB-S03-R09 | V-PC-02-R16/A01, V-PC-02-R16/A02 |
| PC-02-R17 | V-PB-D05-R02, V-PB-S03-R10 | V-PC-02-R17/A01, V-PC-02-R17/A02 |
| PC-02-R18 | V-PB-D04-R08, V-PB-D05-R02, V-PB-S03-R09, V-PB-S03-R10 | V-PC-02-R18/A01, V-PC-02-R18/A02 |
| PC-02-R19 | V-PB-D04-R12, V-PB-S03-R11, V-PB-S03-R12 | V-PC-02-R19/A01, V-PC-02-R19/A02 |
| PC-02-R20 | V-PB-D02-R04, V-PB-D04-R12, V-PB-S03-R11, V-PB-S03-R14 | V-PC-02-R20/A01, V-PC-02-R20/A02 |
| PC-02-R21 | V-PB-S03-R12 | V-PC-02-R21/A01, V-PC-02-R21/A02 |
| PC-02-R22 | V-PB-D03-R04, V-PB-D03-R05, V-PB-S03-R13 | V-PC-02-R22/A01, V-PC-02-R22/A02 |
| PC-02-R23 | V-PB-D03-R06, V-PB-D04-R10, V-PB-D08-R12, V-PB-S03-R14, V-PB-S03-R15, V-PB-S07-R18 | V-PC-02-R23/A01, V-PC-02-R23/A02 |
| PC-02-R24 | V-PB-D04-R10, V-PB-S03-R14, V-PB-S03-R15 | V-PC-02-R24/A01, V-PC-02-R24/A02 |
| PC-02-R25 | V-PB-D02-R08, V-PB-D04-R05, V-PB-D04-R11, V-PB-D08-R12, V-PB-S02-R16, V-PB-S03-R16, V-PB-S07-R18 | V-PC-02-R25/A01, V-PC-02-R25/A02 |
| PC-02-R26 | V-PB-D02-R06, V-PB-D02-R07, V-PB-D02-R08, V-PB-D04-R11, V-PB-D08-R10, V-PB-S02-R16, V-PB-S03-R16, V-PB-S07-R16 | V-PC-02-R26/A01, V-PC-02-R26/A02 |
| PC-02-R27 | V-PB-D03-R07, V-PB-D04-R12, V-PB-S03-R17, V-PB-S07-R07 | V-PC-02-R27/A01, V-PC-02-R27/A02 |
| PC-02-R28 | V-PB-D04-R02, V-PB-D04-R13, V-PB-S03-R18 | V-PC-02-R28/A01, V-PC-02-R28/A02 |

### RR04 full supplemental forward relationships

| Refinement R | Exact adopted requirement | Local AC | Existing C assertion slots | C AC from slots | Dossier C anchors | Direct B checks | Inherited C supporting B checks | Dossier B AC anchors | Clause obligations and plan disposition | Layer / deferred route |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PC-RR04-R01 | Bind every store record and lookup to exact verified project/root. | PC-RR04-AC01 | V-PC-02-R01/A02 | PC-02-AC01 | PC-02-R01; dossier AC anchors PC-02-AC01 | V-PB-S03-R04 | V-PB-D04-R03 | — | Covered in plan / NOT_RUN. L01: Bind every store record and lookup to exact verified project/root. Witness plan: Swap project/root identity in record or lookup while bytes match; reject unauthorized root. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R02 | Keep dependency state separate from native installation/init; create only under explicit authority. | PC-RR04-AC02 | V-PC-02-R02/A02 | PC-02-AC02 | PC-02-R02; dossier AC anchors PC-02-AC02 | — | V-PB-D08-R01, V-PB-S07-R04 | — | Covered in plan / NOT_RUN. L01: Keep dependency state separate from native installation/init; L02: create only under explicit authority. Witness plan: Native init/install with no store selection leaves store absent; only independently authorized synthetic creation eligible. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R03 | Compute exact domain-separated tuple keys; no byte-only substitution. | PC-RR04-AC03 | V-PC-02-R03/A02 | PC-02-AC03 | PC-02-R03; dossier AC anchors PC-02-AC03 | V-PB-D04-R05, V-PB-S03-R07, V-PB-S03-R08 | V-PB-D02-R01, V-PB-D08-R05, V-PB-D08-R09, V-PB-S07-R06, V-PB-S07-R15 | PB-D04-AC-05, PB-S03-AC11 | Covered in plan / NOT_RUN. L01: Compute exact domain-separated tuple keys; L02: no byte-only substitution. Witness plan: Compare domain-separated tuple keys for similar bytes/different identities; no digest-only substitution. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R04 | Resolve only exact approved declaration with RR02 validation and independent evidence. | PC-RR04-AC04 | V-PC-02-R04/A02 | PC-02-AC04 | PC-02-R04; dossier AC anchors PC-02-AC04 | V-PB-D04-R01, V-PB-D04-R06, V-PB-S03-R01 | V-PB-S02-R14 | PB-D04-AC-01, PB-D04-AC-05, PB-S03-AC01 | Covered in plan / NOT_RUN. L01: Resolve only exact approved declaration with RR02 validation and independent evidence. Witness plan: Vary exact approved binding, validation status and independent declaration evidence; no selection from untrusted override. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R05 | Independently verify fresh RR03 gate, exact action, subject/task, scope and current fence. | PC-RR04-AC05 | V-PC-02-R05/A02 | PC-02-AC05 | PC-02-R05; dossier AC anchors PC-02-AC05 | V-PB-D04-R08, V-PB-S03-R03, V-PB-S03-R09, V-PB-S03-R14 | — | PB-S03-AC12 | Covered in plan / NOT_RUN. L01: Independently verify fresh RR03 gate, exact action, subject/task, scope and current fence. Witness plan: Vary resolution gate/action/subject/task/scope and stale current fence; block each. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R06 | Derive complete graph and original tuple identity from declaration; no override. | PC-RR04-AC06 | V-PC-02-R06/A02 | PC-02-AC06 | PC-02-R06; dossier AC anchors PC-02-AC06 | V-PB-D04-R06, V-PB-S03-R02 | — | PB-S03-AC06 | Covered in plan / NOT_RUN. L01: Derive complete graph and original tuple identity from declaration; L02: no override. Witness plan: Use exact declared closure graph, inject alternative source/tuple or caller override; reject. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R07 | No global lookup, auto-fetch, implicit acquisition, execution or upgrade. | PC-RR04-AC07 | V-PC-02-R07/A02 | PC-02-AC07 | PC-02-R07; dossier AC anchors PC-02-AC07 | V-PB-D04-R03, V-PB-S03-R04, V-PB-S03-R08 | V-PB-D02-R06, V-PB-D08-R04, V-PB-S07-R04 | PB-D04-AC-02, PB-D04-AC-11, PB-S03-AC02, PB-S03-AC05 | Covered in plan / NOT_RUN. L01: No global lookup, auto-fetch, implicit acquisition, execution or upgrade. Witness plan: Monitor zero global lookup, network, implicit acquisition, execution and upgrade on miss, failure and success. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R08 | Stage and publish only under separately authorized acquisition actions, protected transaction and root. | PC-RR04-AC08 | V-PC-02-R08/A02 | PC-02-AC08 | PC-02-R08; dossier AC anchors PC-02-AC08 | V-PB-D04-R02, V-PB-D04-R04, V-PB-S03-R05 | V-PB-D08-R04, V-PB-S07-R14 | — | Covered in plan / NOT_RUN. L01: Stage and publish only under separately authorized acquisition actions, protected transaction and root. Witness plan: Test authorized staging vs wrong root, missing acquisition-specific action and failed protected transaction. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R09 | Verify all declared graph nodes and edges, provenance, exact byte bounds and no extras. | PC-RR04-AC09 | V-PC-02-R09/A02 | PC-02-AC09 | PC-02-R09; dossier AC anchors PC-02-AC09 | V-PB-D04-R04, V-PB-D04-R09, V-PB-S03-R06 | V-PB-D02-R05, V-PB-D08-R09, V-PB-S07-R14, V-PB-S07-R15 | PB-D04-AC-01, PB-D04-AC-13, PB-S03-AC01 | Covered in plan / NOT_RUN. L01: Verify all declared graph nodes and edges, provenance, exact byte bounds and no extras. Witness plan: Vary missing/extra node or edge, unverified provenance and individual/aggregate bytes; require complete closure. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R10 | Publish entire immutable generation and head only after verified durable transaction. | PC-RR04-AC10 | V-PC-02-R10/A02 | PC-02-AC10 | PC-02-R10; dossier AC anchors PC-02-AC10 | V-PB-D04-R05, V-PB-D04-R09, V-PB-S03-R06 | V-PB-D04-R04, V-PB-S07-R14 | PB-D04-AC-08, PB-S03-AC07 | Covered in plan / NOT_RUN. L01: Publish entire immutable generation and head only after verified durable transaction. Witness plan: Interrupt before/after verification and durable head publication; never expose incomplete generation or mutable prior head. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R11 | Coordinate monotonic epoch, expected-head compare, journal and fail-closed recovery. | PC-RR04-AC11 | V-PC-02-R11/A02 | PC-02-AC11 | PC-02-R11; dossier AC anchors PC-02-AC11 | V-PB-D04-R09, V-PB-S03-R06 | — | PB-D04-AC-08, PB-S03-AC07, PB-S03-AC11 | Covered in plan / NOT_RUN. L01: Coordinate monotonic epoch, expected-head compare, journal and fail-closed recovery. Witness plan: Race two epochs/expected heads; crash during journal update; unresolved recovery blocks. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R12 | Verify project/root identity and race-resistant containment at all protected boundaries. | PC-RR04-AC12 | V-PC-02-R12/A02 | PC-02-AC12 | PC-02-R12; dossier AC anchors PC-02-AC12 | V-PB-D04-R07, V-PB-S03-R04, V-PB-S03-R08 | — | PB-D04-AC-07, PB-S03-AC10 | Covered in plan / NOT_RUN. L01: Verify project/root identity and race-resistant containment at all protected boundaries. Witness plan: Swap root or path between validation and read/publish; protected checks detect substitution. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R13 | Reject unsupported filesystem types, hard-links, symlinks/reparse points, alias escapes. | PC-RR04-AC13 | V-PC-02-R13/A02 | PC-02-AC13 | PC-02-R13; dossier AC anchors PC-02-AC13 | V-PB-D04-R07, V-PB-S03-R08 | V-PB-S07-R12 | PB-S03-AC10 | Covered in plan / NOT_RUN. L01: Reject unsupported filesystem types, hard-links, symlinks/reparse points, alias escapes. Witness plan: Exercise unsupported filesystem, link/reparse, hard link and path alias; unsafe attempt blocked. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R14 | Enforce inherited 4 MiB/32 MiB/256-node/50 diagnostics limits; exact counting and proposed internal record bounds. | PC-RR04-AC14 | V-PC-02-R14/A02 | PC-02-AC14 | PC-02-R14; dossier AC anchors PC-02-AC14 | — | V-PB-S03-R07, V-PB-S03-R08 | — | Covered in plan / NOT_RUN. L01: Enforce inherited 4 MiB/32 MiB/256-node/50 diagnostics limits; L02: exact counting and proposed internal record bounds. Witness plan: Test each 4 MiB/32 MiB/256-node/50-diagnostic boundary at limit and +1 using exact counting; check internal record bounds. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R15 | SHA-256 of original bytes and exact declared lengths; no normalization. | PC-RR04-AC15 | V-PC-02-R15/A02 | PC-02-AC15 | PC-02-R15; dossier AC anchors PC-02-AC15 | V-PB-D04-R04, V-PB-D04-R10, V-PB-S03-R07, V-PB-S03-R14 | V-PB-D02-R02, V-PB-D02-R03, V-PB-D02-R04, V-PB-D04-R08, V-PB-D08-R09, V-PB-S07-R06, V-PB-S07-R12, V-PB-S07-R15 | PB-D04-AC-06, PB-S03-AC09 | Covered in plan / NOT_RUN. L01: SHA-256 of original bytes and exact declared lengths; L02: no normalization. Witness plan: Compare original bytes/digest/length with newline/encoding mutation and invalid declared length; no normalization. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R16 | Revalidate complete closure, verified head, authority, incident index on every resolution. | PC-RR04-AC16 | V-PC-02-R16/A02 | PC-02-AC16 | PC-02-R16; dossier AC anchors PC-02-AC16 | V-PB-D04-R08, V-PB-S03-R03, V-PB-S03-R09 | — | PB-S03-AC12 | Covered in plan / NOT_RUN. L01: Revalidate complete closure, verified head, authority, incident index on every resolution. Witness plan: Change graph, head, authority or incident index after prior resolution; revalidate every time. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R17 | Issue only committed opaque finite reference bound to request and scope. | PC-RR04-AC17 | V-PC-02-R17/A02 | PC-02-AC17 | PC-02-R17; dossier AC anchors PC-02-AC17 | V-PB-S03-R10 | V-PB-D05-R02 | PB-D04-AC-01, PB-S03-AC01 | Covered in plan / NOT_RUN. L01: Issue only committed opaque finite reference bound to request and scope. Witness plan: Use committed opaque ref with exact request/scope and finite expiry; reject missing commit, expired or substituted ref. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R18 | Atomically single-claim before handoff, revalidate all bytes and current separate gates, join exact consumed-byte proof. | PC-RR04-AC18 | V-PC-02-R18/A02 | PC-02-AC18 | PC-02-R18; dossier AC anchors PC-02-AC18 | V-PB-D04-R08, V-PB-S03-R10 | V-PB-D05-R02, V-PB-S03-R09 | PB-S03-AC13 | Covered in plan / NOT_RUN. L01: Atomically single-claim before handoff, revalidate all bytes and current separate gates, join exact consumed-byte proof. Witness plan: Race single claim; vary closure bytes and both gate/fence evidence before handoff; compare independently consumed tuple bytes; no replay. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R19 | Preserve all nine inherited statuses with deterministic reason and precedence. | PC-RR04-AC19 | V-PC-02-R19/A02 | PC-02-AC19 | PC-02-R19; dossier AC anchors PC-02-AC19 | V-PB-D04-R12, V-PB-S03-R12 | V-PB-S03-R11 | — | Covered in plan / NOT_RUN. L01: Preserve all nine inherited statuses with deterministic reason and precedence. Witness plan: Exercise all nine status outcomes and competing errors against exact precedence/reason taxonomy. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R20 | Every failure returns null consumable artifactRef; audit outage never authorizes. | PC-RR04-AC20 | V-PC-02-R20/A02 | PC-02-AC20 | PC-02-R20; dossier AC anchors PC-02-AC20 | V-PB-D04-R12, V-PB-S03-R11 | V-PB-D02-R04, V-PB-S03-R14 | PB-S03-AC17 | Covered in plan / NOT_RUN. L01: Every failure returns null consumable artifactRef; L02: audit outage never authorizes. Witness plan: Inspect null artifactRef for every failure including audit failure, no partial consumable reference. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R21 | Distinguish verified loss from independently known never-acquired absence. | PC-RR04-AC21 | V-PC-02-R21/A02 | PC-02-AC21 | PC-02-R21; dossier AC anchors PC-02-AC21 | V-PB-S03-R12 | — | PB-D04-AC-03, PB-D04-AC-13, PB-S03-AC03, PB-S03-AC08 | Covered in plan / NOT_RUN. L01: Distinguish verified loss from independently known never-acquired absence. Witness plan: Compare verified previously present artifact now missing versus independently known never-acquired ordinary absence. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R22 | Fallback only policy-reviewed optional ordinary absence/non-security temporary failure; no automatic execution. | PC-RR04-AC22 | V-PC-02-R22/A02 | PC-02-AC22 | PC-02-R22; dossier AC anchors PC-02-AC22 | V-PB-S03-R13 | V-PB-D03-R04, V-PB-D03-R05 | PB-D04-AC-03, PB-D04-AC-04, PB-S03-AC03, PB-S03-AC04 | Covered in plan / NOT_RUN. L01: Fallback only policy-reviewed optional ordinary absence/non-security temporary failure; L02: no automatic execution. Witness plan: Exercise permitted safe optional absence/temporary failure; required/security/unknown cases block; no auto fallback execution. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R23 | Persist logical denial, invalidate handles and optionally isolate physically. | PC-RR04-AC23 | V-PC-02-R23/A02 | PC-02-AC23 | PC-02-R23; dossier AC anchors PC-02-AC23 | V-PB-D04-R10, V-PB-S03-R15 | V-PB-D03-R06, V-PB-D08-R12, V-PB-S03-R14, V-PB-S07-R18 | PB-D04-AC-06, PB-S03-AC09, PB-S03-AC14 | Covered in plan / NOT_RUN. L01: Persist logical denial, invalidate handles and optionally isolate physically. Witness plan: Simulate integrity incident, durable logical denial and invalidated handle; physical isolation optional, no reliance on isolation alone. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R24 | Unknown filesystem, transaction, incident durability or trusted state fails closed. | PC-RR04-AC24 | V-PC-02-R24/A02 | PC-02-AC24 | PC-02-R24; dossier AC anchors PC-02-AC24 | V-PB-D04-R10, V-PB-S03-R14, V-PB-S03-R15 | — | — | Covered in plan / NOT_RUN. L01: Unknown filesystem, transaction, incident durability or trusted state fails closed. Witness plan: Fail filesystem support, journal/incident persistence or trusted current head independently; no eligible resolution. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R25 | Preserve immutable generations and historical provenance through upgrade/retirement. | PC-RR04-AC25 | V-PC-02-R25/A02 | PC-02-AC25 | PC-02-R25; dossier AC anchors PC-02-AC25 | V-PB-D04-R05, V-PB-D04-R11, V-PB-S03-R16 | V-PB-D02-R08, V-PB-D08-R12, V-PB-S02-R16, V-PB-S07-R18 | PB-D04-AC-10, PB-S03-AC16 | Covered in plan / NOT_RUN. L01: Preserve immutable generations and historical provenance through upgrade/retirement. Witness plan: Compare immutable old generation and provenance across authorized synthetic upgrade/retirement; no deletion/rewrite. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R26 | Require explicit reviewed current eligible upgrade/rollback and revalidation. | PC-RR04-AC26 | V-PC-02-R26/A02 | PC-02-AC26 | PC-02-R26; dossier AC anchors PC-02-AC26 | V-PB-D04-R11, V-PB-S03-R16 | V-PB-D02-R06, V-PB-D02-R07, V-PB-D02-R08, V-PB-D08-R10, V-PB-S02-R16, V-PB-S07-R16 | PB-D04-AC-09, PB-D04-AC-10, PB-S03-AC15 | Covered in plan / NOT_RUN. L01: Require explicit reviewed current eligible upgrade/rollback and revalidation. Witness plan: Attempt automatic upgrade, stale rollback and identity change absent reviewed authority; eligible rollback revalidates everything. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R27 | Record attributable sanitized request, authority, result, reason, disposition and handoff evidence. | PC-RR04-AC27 | V-PC-02-R27/A02 | PC-02-AC27 | PC-02-R27; dossier AC anchors PC-02-AC27 | V-PB-D04-R12, V-PB-S03-R17 | V-PB-D03-R07, V-PB-S07-R07 | PB-S03-AC17 | Covered in plan / NOT_RUN. L01: Record attributable sanitized request, authority, result, reason, disposition and handoff evidence. Witness plan: Inspect exact request/decision/result/reason/disposition/handoff evidence, redaction and negative start distinction. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |
| PC-RR04-R28 | Resolution never authorizes invocation; synthetic-only verification and existing foundation checks. | PC-RR04-AC28 | V-PC-02-R28/A02 | PC-02-AC28 | PC-02-R28; dossier AC anchors PC-02-AC28 | V-PB-D04-R02, V-PB-D04-R13, V-PB-S03-R18 | — | PB-D04-AC-12, PB-S03-AC18 | Covered in plan / NOT_RUN. L01: Resolution never authorizes invocation; L02: synthetic-only verification and existing foundation checks. Witness plan: Verify resolution never creates invocation authority; synthetic-only cases and unchanged protected checks. Observe every enumerated condition independently; use exact local AC and complementary negative/boundary fixtures if any clause not exercised; incomplete evidence blocks. | S/T/H as applicable to exact fixture, schema and independent decision evidence; actual R/P only if selected and independently authorized per linked §8B; no actual proof here. |

### RR04 local scenario inverse

| Local AC | Exact outcome | Local requirements | C assertion slots | C AC from slots | Dossier C AC anchors | Dossier B AC anchors | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PC-RR04-AC01 | Same pinned artifact in another project remains unavailable. | PC-RR04-R01 | V-PC-02-R01/A02 | PC-02-AC01 | PC-02-AC01 | — | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC02 | Native init/install leaves no dependency store. | PC-RR04-R02 | V-PC-02-R02/A02 | PC-02-AC02 | PC-02-AC02 | — | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC03 | Identical bytes with different repository/revision/path remain distinct. | PC-RR04-R03 | V-PC-02-R03/A02 | PC-02-AC03 | PC-02-AC03 | PB-D04-AC-05, PB-S03-AC11 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC04 | Substituted or stale declaration blocks. | PC-RR04-R04 | V-PC-02-R04/A02 | PC-02-AC04 | PC-02-AC04 | PB-D04-AC-01, PB-D04-AC-05, PB-S03-AC01 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC05 | Missing, expired, revoked or changed authority blocks; no ref. | PC-RR04-R05 | V-PC-02-R05/A02 | PC-02-AC05 | PC-02-AC05 | PB-S03-AC12 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC06 | Caller override/extra fields rejected. | PC-RR04-R06 | V-PC-02-R06/A02 | PC-02-AC06 | PC-02-AC06 | PB-S03-AC06 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC07 | Offline verified resolution succeeds; unrelated global match ignored; zero network requests. | PC-RR04-R07 | V-PC-02-R07/A02 | PC-02-AC07 | PC-02-AC07 | PB-D04-AC-02, PB-D04-AC-11, PB-S03-AC02, PB-S03-AC05 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC08 | Unapproved staging/forged lock not eligible. | PC-RR04-R08 | V-PC-02-R08/A02 | PC-02-AC08 | PC-02-AC08 | — | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC09 | Missing/extra supporting node prevents activation. | PC-RR04-R09 | V-PC-02-R09/A02 | PC-02-AC09 | PC-02-AC09 | PB-D04-AC-01, PB-D04-AC-13, PB-S03-AC01 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC10 | Interrupt at each phase; no partial activation. | PC-RR04-R10 | V-PC-02-R10/A02 | PC-02-AC10 | PC-02-AC10 | PB-D04-AC-08, PB-S03-AC07 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC11 | Conflicting transaction, expired lease with uncertain owner or uncertain commit blocks. | PC-RR04-R11 | V-PC-02-R11/A02 | PC-02-AC11 | PC-02-AC11 | PB-D04-AC-08, PB-S03-AC07, PB-S03-AC11 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC12 | Root replacement/traversal rejected. | PC-RR04-R12 | V-PC-02-R12/A02 | PC-02-AC12 | PC-02-AC12 | PB-D04-AC-07, PB-S03-AC10 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC13 | Synthetic links/nonregular files fail, including substituted open handle. | PC-RR04-R13 | V-PC-02-R13/A02 | PC-02-AC13 | PC-02-AC13 | PB-S03-AC10 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC14 | Boundary sizes accepted where otherwise valid; oversized/growth/truncation cannot authorize. | PC-RR04-R14 | V-PC-02-R14/A02 | PC-02-AC14 | PC-02-AC14 | — | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC15 | Modify byte/newline; integrity failure and logical deny. | PC-RR04-R15 | V-PC-02-R15/A02 | PC-02-AC15 | PC-02-AC15 | PB-D04-AC-06, PB-S03-AC09 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC16 | Cached verification after modified bytes or head change fails. | PC-RR04-R16 | V-PC-02-R16/A02 | PC-02-AC16 | PC-02-AC16 | PB-S03-AC12 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC17 | Success ref contains no path; forged ref and expired evidence unusable. | PC-RR04-R17 | V-PC-02-R17/A02 | PC-02-AC17 | PC-02-AC17 | PB-D04-AC-01, PB-S03-AC01 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC18 | Changed bytes, head or revoked grant blocks; concurrent replay denied; no bundle after uncertain claim. | PC-RR04-R18 | V-PC-02-R18/A02 | PC-02-AC18 | PC-02-AC18 | PB-S03-AC13 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC19 | Exercise each status and conflicting faults; safe disposition and no hidden status. | PC-RR04-R19 | V-PC-02-R19/A02 | PC-02-AC19 | PC-02-AC19 | — | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC20 | Inject audit failure and every unsuccessful status; no usable ref. | PC-RR04-R20 | V-PC-02-R20/A02 | PC-02-AC20 | PC-02-AC20 | PB-S03-AC17 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC21 | Remove previously verified support; blocked rather than fallback. | PC-RR04-R21 | V-PC-02-R21/A02 | PC-02-AC21 | PC-02-AC21 | PB-D04-AC-03, PB-D04-AC-13, PB-S03-AC03, PB-S03-AC08 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC22 | Optional eligible ordinary miss contrasted with required, unsafe, uncertain and previously verified loss. | PC-RR04-R22 | V-PC-02-R22/A02 | PC-02-AC22 | PC-02-AC22 | PB-D04-AC-03, PB-D04-AC-04, PB-S03-AC03, PB-S03-AC04 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC23 | Physical quarantine failure cannot permit reuse. | PC-RR04-R23 | V-PC-02-R23/A02 | PC-02-AC23 | PC-02-AC23 | PB-D04-AC-06, PB-S03-AC09, PB-S03-AC14 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC24 | Inject deny persistence failure and unsafe lock; project blocked until verified recovery. | PC-RR04-R24 | V-PC-02-R24/A02 | PC-02-AC24 | PC-02-AC24 | — | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC25 | Interrupted upgrade leaves prior bytes/history intact; no implicit selection. | PC-RR04-R25 | V-PC-02-R25/A02 | PC-02-AC25 | PC-02-AC25 | PB-D04-AC-10, PB-S03-AC16 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC26 | New version ignored; revoked/quarantined rollback denied. | PC-RR04-R26 | V-PC-02-R26/A02 | PC-02-AC26 | PC-02-AC26 | PB-D04-AC-09, PB-D04-AC-10, PB-S03-AC15 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC27 | Check evidence links, cap diagnostics, no secrets/raw paths; audit outage blocks. | PC-RR04-R27 | V-PC-02-R27/A02 | PC-02-AC27 | PC-02-AC27 | PB-S03-AC17 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |
| PC-RR04-AC28 | Resolved data without invocation grant not consumed; no actual acquisition/runtime/foundation edits. | PC-RR04-R28 | V-PC-02-R28/A02 | PC-02-AC28 | PC-02-AC28 | PB-D04-AC-12, PB-S03-AC18 | NOT_RUN — exact local outcome plus every linked R clause; evidence IDs unset |

### Inverse refinement relationships

| Original C requirement/scenario/assertion | Linked reconciliation requirements |
| --- | --- |
| PC-02-AC01 | PC-RR04-R01 |
| PC-02-AC02 | PC-RR04-R02 |
| PC-02-AC03 | PC-RR04-R03 |
| PC-02-AC04 | PC-RR04-R04 |
| PC-02-AC05 | PC-RR04-R05 |
| PC-02-AC06 | PC-RR04-R06 |
| PC-02-AC07 | PC-RR04-R07 |
| PC-02-AC08 | PC-RR04-R08 |
| PC-02-AC09 | PC-RR04-R09 |
| PC-02-AC10 | PC-RR04-R10 |
| PC-02-AC11 | PC-RR04-R11 |
| PC-02-AC12 | PC-RR04-R12 |
| PC-02-AC13 | PC-RR04-R13 |
| PC-02-AC14 | PC-RR04-R14 |
| PC-02-AC15 | PC-RR04-R15 |
| PC-02-AC16 | PC-RR04-R16 |
| PC-02-AC17 | PC-RR04-R17 |
| PC-02-AC18 | PC-RR04-R18 |
| PC-02-AC19 | PC-RR04-R19 |
| PC-02-AC20 | PC-RR04-R20 |
| PC-02-AC21 | PC-RR04-R21 |
| PC-02-AC22 | PC-RR04-R22 |
| PC-02-AC23 | PC-RR04-R23 |
| PC-02-AC24 | PC-RR04-R24 |
| PC-02-AC25 | PC-RR04-R25 |
| PC-02-AC26 | PC-RR04-R26 |
| PC-02-AC27 | PC-RR04-R27 |
| PC-02-AC28 | PC-RR04-R28 |
| PC-02-R01 | PC-RR04-R01 |
| PC-02-R02 | PC-RR04-R02 |
| PC-02-R03 | PC-RR04-R03 |
| PC-02-R04 | PC-RR04-R04 |
| PC-02-R05 | PC-RR04-R05 |
| PC-02-R06 | PC-RR04-R06 |
| PC-02-R07 | PC-RR04-R07 |
| PC-02-R08 | PC-RR04-R08 |
| PC-02-R09 | PC-RR04-R09 |
| PC-02-R10 | PC-RR04-R10 |
| PC-02-R11 | PC-RR04-R11 |
| PC-02-R12 | PC-RR04-R12 |
| PC-02-R13 | PC-RR04-R13 |
| PC-02-R14 | PC-RR04-R14 |
| PC-02-R15 | PC-RR04-R15 |
| PC-02-R16 | PC-RR04-R16 |
| PC-02-R17 | PC-RR04-R17 |
| PC-02-R18 | PC-RR04-R18 |
| PC-02-R19 | PC-RR04-R19 |
| PC-02-R20 | PC-RR04-R20 |
| PC-02-R21 | PC-RR04-R21 |
| PC-02-R22 | PC-RR04-R22 |
| PC-02-R23 | PC-RR04-R23 |
| PC-02-R24 | PC-RR04-R24 |
| PC-02-R25 | PC-RR04-R25 |
| PC-02-R26 | PC-RR04-R26 |
| PC-02-R27 | PC-RR04-R27 |
| PC-02-R28 | PC-RR04-R28 |
| V-PC-02-R01/A02 | PC-RR04-R01 |
| V-PC-02-R02/A02 | PC-RR04-R02 |
| V-PC-02-R03/A02 | PC-RR04-R03 |
| V-PC-02-R04/A02 | PC-RR04-R04 |
| V-PC-02-R05/A02 | PC-RR04-R05 |
| V-PC-02-R06/A02 | PC-RR04-R06 |
| V-PC-02-R07/A02 | PC-RR04-R07 |
| V-PC-02-R08/A02 | PC-RR04-R08 |
| V-PC-02-R09/A02 | PC-RR04-R09 |
| V-PC-02-R10/A02 | PC-RR04-R10 |
| V-PC-02-R11/A02 | PC-RR04-R11 |
| V-PC-02-R12/A02 | PC-RR04-R12 |
| V-PC-02-R13/A02 | PC-RR04-R13 |
| V-PC-02-R14/A02 | PC-RR04-R14 |
| V-PC-02-R15/A02 | PC-RR04-R15 |
| V-PC-02-R16/A02 | PC-RR04-R16 |
| V-PC-02-R17/A02 | PC-RR04-R17 |
| V-PC-02-R18/A02 | PC-RR04-R18 |
| V-PC-02-R19/A02 | PC-RR04-R19 |
| V-PC-02-R20/A02 | PC-RR04-R20 |
| V-PC-02-R21/A02 | PC-RR04-R21 |
| V-PC-02-R22/A02 | PC-RR04-R22 |
| V-PC-02-R23/A02 | PC-RR04-R23 |
| V-PC-02-R24/A02 | PC-RR04-R24 |
| V-PC-02-R25/A02 | PC-RR04-R25 |
| V-PC-02-R26/A02 | PC-RR04-R26 |
| V-PC-02-R27/A02 | PC-RR04-R27 |
| V-PC-02-R28/A02 | PC-RR04-R28 |

### Reciprocal Phase B supporting relationships

| Phase B verification ID | Exact linked refinement requirements |
| --- | --- |
| V-PB-D02-R01 | PC-RR02-R05, PC-RR02-R15, PC-RR04-R03 |
| V-PB-D02-R02 | PC-RR02-R05, PC-RR02-R09, PC-RR02-R14, PC-RR02-R15, PC-RR04-R15, PC-RR05-R06 |
| V-PB-D02-R03 | PC-RR02-R02, PC-RR02-R05, PC-RR02-R06, PC-RR02-R09, PC-RR02-R14, PC-RR02-R15, PC-RR02-R16, PC-RR04-R15, PC-RR05-R06, PC-RR06-R04 |
| V-PB-D02-R04 | PC-RR02-R05, PC-RR02-R09, PC-RR02-R14, PC-RR02-R15, PC-RR04-R15, PC-RR04-R20, PC-RR05-R06 |
| V-PB-D02-R05 | PC-RR02-R05, PC-RR02-R07, PC-RR02-R08, PC-RR02-R09, PC-RR02-R14, PC-RR04-R09 |
| V-PB-D02-R06 | PC-RR04-R07, PC-RR04-R26 |
| V-PB-D02-R07 | PC-RR03-R16, PC-RR04-R26 |
| V-PB-D02-R08 | PC-RR04-R25, PC-RR04-R26 |
| V-PB-D03-R04 | PC-RR04-R22, PC-RR05-R24 |
| V-PB-D03-R05 | PC-RR04-R22, PC-RR05-R24 |
| V-PB-D03-R06 | PC-RR04-R23, PC-RR05-R26 |
| V-PB-D03-R07 | PC-RR04-R27, PC-RR05-R23 |
| V-PB-D04-R01 | PC-RR02-R01, PC-RR02-R15, PC-RR02-R16, PC-RR04-R04 |
| V-PB-D04-R02 | PC-RR03-R02, PC-RR04-R08, PC-RR04-R28 |
| V-PB-D04-R03 | PC-RR04-R01, PC-RR04-R07 |
| V-PB-D04-R04 | PC-RR04-R08, PC-RR04-R09, PC-RR04-R10, PC-RR04-R15 |
| V-PB-D04-R05 | PC-RR04-R03, PC-RR04-R10, PC-RR04-R25 |
| V-PB-D04-R06 | PC-RR04-R04, PC-RR04-R06, PC-RR05-R03 |
| V-PB-D04-R07 | PC-RR02-R05, PC-RR02-R07, PC-RR04-R12, PC-RR04-R13 |
| V-PB-D04-R08 | PC-RR04-R05, PC-RR04-R15, PC-RR04-R16, PC-RR04-R18, PC-RR05-R06 |
| V-PB-D04-R09 | PC-RR04-R09, PC-RR04-R10, PC-RR04-R11 |
| V-PB-D04-R10 | PC-RR04-R15, PC-RR04-R23, PC-RR04-R24 |
| V-PB-D04-R11 | PC-RR04-R25, PC-RR04-R26 |
| V-PB-D04-R12 | PC-RR04-R19, PC-RR04-R20, PC-RR04-R27 |
| V-PB-D04-R13 | PC-RR04-R28, PC-RR05-R04 |
| V-PB-D05-R02 | PC-RR04-R17, PC-RR04-R18, PC-RR05-R03, PC-RR05-R06, PC-RR05-R27 |
| V-PB-D08-R01 | PC-RR04-R02 |
| V-PB-D08-R04 | PC-RR04-R07, PC-RR04-R08 |
| V-PB-D08-R05 | PC-RR02-R09, PC-RR02-R14, PC-RR02-R15, PC-RR04-R03 |
| V-PB-D08-R09 | PC-RR04-R03, PC-RR04-R09, PC-RR04-R15 |
| V-PB-D08-R10 | PC-RR02-R05, PC-RR02-R15, PC-RR04-R26 |
| V-PB-D08-R12 | PC-RR03-R23, PC-RR04-R23, PC-RR04-R25 |
| V-PB-S02-R14 | PC-RR02-R02, PC-RR02-R03, PC-RR02-R06, PC-RR02-R15, PC-RR02-R16, PC-RR02-R18, PC-RR03-R06, PC-RR04-R04 |
| V-PB-S02-R16 | PC-RR02-R03, PC-RR02-R06, PC-RR02-R15, PC-RR02-R16, PC-RR02-R18, PC-RR03-R23, PC-RR04-R25, PC-RR04-R26 |
| V-PB-S03-R01 | PC-RR02-R02, PC-RR02-R06, PC-RR02-R16, PC-RR04-R04 |
| V-PB-S03-R02 | PC-RR04-R06, PC-RR05-R03 |
| V-PB-S03-R03 | PC-RR03-R17, PC-RR04-R05, PC-RR04-R16 |
| V-PB-S03-R04 | PC-RR04-R01, PC-RR04-R07, PC-RR04-R12 |
| V-PB-S03-R05 | PC-RR03-R02, PC-RR04-R08 |
| V-PB-S03-R06 | PC-RR04-R09, PC-RR04-R10, PC-RR04-R11 |
| V-PB-S03-R07 | PC-RR04-R03, PC-RR04-R14, PC-RR04-R15 |
| V-PB-S03-R08 | PC-RR04-R03, PC-RR04-R07, PC-RR04-R12, PC-RR04-R13, PC-RR04-R14 |
| V-PB-S03-R09 | PC-RR04-R05, PC-RR04-R16, PC-RR04-R18 |
| V-PB-S03-R10 | PC-RR04-R17, PC-RR04-R18, PC-RR05-R06 |
| V-PB-S03-R11 | PC-RR04-R19, PC-RR04-R20 |
| V-PB-S03-R12 | PC-RR04-R19, PC-RR04-R21 |
| V-PB-S03-R13 | PC-RR04-R22 |
| V-PB-S03-R14 | PC-RR04-R05, PC-RR04-R15, PC-RR04-R20, PC-RR04-R23, PC-RR04-R24 |
| V-PB-S03-R15 | PC-RR04-R23, PC-RR04-R24 |
| V-PB-S03-R16 | PC-RR04-R25, PC-RR04-R26 |
| V-PB-S03-R17 | PC-RR04-R27 |
| V-PB-S03-R18 | PC-RR04-R28, PC-RR05-R04 |
| V-PB-S07-R04 | PC-RR04-R02, PC-RR04-R07 |
| V-PB-S07-R06 | PC-RR02-R05, PC-RR02-R09, PC-RR02-R14, PC-RR02-R15, PC-RR04-R03, PC-RR04-R15 |
| V-PB-S07-R07 | PC-RR02-R09, PC-RR02-R14, PC-RR02-R15, PC-RR04-R27 |
| V-PB-S07-R12 | PC-RR04-R13, PC-RR04-R15 |
| V-PB-S07-R14 | PC-RR04-R08, PC-RR04-R09, PC-RR04-R10 |
| V-PB-S07-R15 | PC-RR04-R03, PC-RR04-R09, PC-RR04-R15 |
| V-PB-S07-R16 | PC-RR02-R05, PC-RR02-R15, PC-RR04-R26 |
| V-PB-S07-R18 | PC-RR03-R23, PC-RR04-R23, PC-RR04-R25 |
