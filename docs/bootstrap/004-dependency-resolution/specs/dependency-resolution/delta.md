# PC-02 native requirement projection

Exact normative source: [Phase C r0.3.1](https://github.com/outsoarph/grimoire/blob/e47ac32bcab638cc2600f07298c10f23072642ac/docs/11-phase-c-capability-implementation-contracts.md), §4 PC-02 and §3B.3/§8E RR04. Native identifiers are structural aliases, not new requirements. Original criteria and local acceptance associations preserved; full complementary clause-level obligations in plan.md.

## ADDED Requirements

### REQ-PC02-001 — PC-02-R01

Project-scoped local dependency store

- **Scenario S-PC02-AC01:** PC-02-AC01 — Dependency from another project is not selected

### REQ-PC02-002 — PC-02-R02

Separate dependency storage from native skill installation

- **Scenario S-PC02-AC02:** PC-02-AC02 — Initialization and native skill installation create no dependency store

### REQ-PC02-003 — PC-02-R03

Derive storage identity from exact repository, revision, path and digest

- **Scenario S-PC02-AC03:** PC-02-AC03 — Equal bytes from different source identities cannot substitute

### REQ-PC02-004 — PC-02-R04

Require the exact approved binding declaration

- **Scenario S-PC02-AC04:** PC-02-AC04 — Stale or substituted declaration is rejected

### REQ-PC02-005 — PC-02-R05

Independently evaluate current resolution authority

- **Scenario S-PC02-AC05:** PC-02-AC05 — Missing, revoked, expired or stale authority blocks resolution

### REQ-PC02-006 — PC-02-R06

Derive artifact identities from the declaration

- **Scenario S-PC02-AC06:** PC-02-AC06 — Caller-supplied revision or digest overrides are rejected

### REQ-PC02-007 — PC-02-R07

Exclude global search and automatic acquisition

- **Scenario S-PC02-AC07:** PC-02-AC07 — Matching global dependency is ignored; local resolution makes no network request

### REQ-PC02-008 — PC-02-R08

Separate and authorize staging operations

- **Scenario S-PC02-AC08:** PC-02-AC08 — Unapproved staging cannot establish availability

### REQ-PC02-009 — PC-02-R09

Verify complete dependency closure.

- **Scenario S-PC02-AC09:** PC-02-AC09 — Missing or undeclared supporting artifact prevents activation.

### REQ-PC02-010 — PC-02-R10

Atomically activate complete immutable generations.

- **Scenario S-PC02-AC10:** PC-02-AC10 — Interrupted staging or verification produces no partial activation.

### REQ-PC02-011 — PC-02-R11

Coordinate transactions and reject uncertain concurrent state.

- **Scenario S-PC02-AC11:** PC-02-AC11 — Conflicting transaction, unsafe lock or interrupted publication blocks activation.

### REQ-PC02-012 — PC-02-R12

Preserve project-root identity and containment.

- **Scenario S-PC02-AC12:** PC-02-AC12 — Root replacement or traversal outside the store is rejected.

### REQ-PC02-013 — PC-02-R13

Reject unsafe artifact types and aliasing.

- **Scenario S-PC02-AC13:** PC-02-AC13 — Symbolic links, hard-linked artifacts and nonregular files fail.

### REQ-PC02-014 — PC-02-R14

Enforce bounded artifact reads and closure size.

- **Scenario S-PC02-AC14:** PC-02-AC14 — Oversized artifacts or closures fail safely.

### REQ-PC02-015 — PC-02-R15

Verify SHA-256 against exact original bytes.

- **Scenario S-PC02-AC15:** PC-02-AC15 — Modified bytes or newline changes cause integrity failure.

### REQ-PC02-016 — PC-02-R16

Revalidate current identity, integrity and authority during resolution.

- **Scenario S-PC02-AC16:** PC-02-AC16 — Previously cached verification cannot bypass changed state.

### REQ-PC02-017 — PC-02-R17

Return verified opaque, single-use references

- **Scenario S-PC02-AC17:** PC-02-AC17 — Successful resolution produces a reference without exposing an arbitrary path

### REQ-PC02-018 — PC-02-R18

Revalidate complete closure and authority at handoff

- **Scenario S-PC02-AC18:** PC-02-AC18 — Modified or revoked dependency after resolution cannot be consumed

### REQ-PC02-019 — PC-02-R19

Preserve all nine typed resolution outcomes

- **Scenario S-PC02-AC19:** PC-02-AC19 — Synthetic failure conditions produce the corresponding typed results

### REQ-PC02-020 — PC-02-R20

Return no consumable reference on failure.

- **Scenario S-PC02-AC20:** PC-02-AC20 — All unsuccessful outcomes return a null artifact reference.

### REQ-PC02-021 — PC-02-R21

Distinguish known unacquired dependency from unexpected loss.

- **Scenario S-PC02-AC21:** PC-02-AC21 — Previously verified missing artifact blocks pending classification.

### REQ-PC02-022 — PC-02-R22

Preserve explicit safe fallback eligibility.

- **Scenario S-PC02-AC22:** PC-02-AC22 — Authorized optional ordinary absence may permit fallback; required or unsafe failure blocks.

### REQ-PC02-023 — PC-02-R23

Enforce logical quarantine independently of physical isolation

- **Scenario S-PC02-AC23:** PC-02-AC23 — Failed physical quarantine does not permit reuse

### REQ-PC02-024 — PC-02-R24

Fail closed when store trust or blocking records cannot be established

- **Scenario S-PC02-AC24:** PC-02-AC24 — Uncertain incident persistence or unsupported filesystem guarantees prevent resolution

### REQ-PC02-025 — PC-02-R25

Preserve immutable revisions and historical provenance.

- **Scenario S-PC02-AC25:** PC-02-AC25 — Failed upgrade leaves previous revisions and records intact.

### REQ-PC02-026 — PC-02-R26

Require explicit eligible revision selection for upgrades and rollback.

- **Scenario S-PC02-AC26:** PC-02-AC26 — New versions are ignored until reviewed; revoked rollback target is rejected.

### REQ-PC02-027 — PC-02-R27

Produce sanitized, attributable resolution evidence.

- **Scenario S-PC02-AC27:** PC-02-AC27 — Every tested attempt records identity, verification outcome, reason and disposition.

### REQ-PC02-028 — PC-02-R28

Keep resolution separate from invocation and verify synthetically.

- **Scenario S-PC02-AC28:** PC-02-AC28 — Existing registered checks pass without upstream acquisition, runtime execution or foundation-bound modifications.

### REQ-PCRR04-001 — PC-RR04-R01

Bind every store record and lookup to exact verified project/root.

- **Scenario S-PCRR04-AC01:** PC-RR04-AC01 — Same pinned artifact in another project remains unavailable.

### REQ-PCRR04-002 — PC-RR04-R02

Keep dependency state separate from native installation/init; create only under explicit authority.

- **Scenario S-PCRR04-AC02:** PC-RR04-AC02 — Native init/install leaves no dependency store.

### REQ-PCRR04-003 — PC-RR04-R03

Compute exact domain-separated tuple keys; no byte-only substitution.

- **Scenario S-PCRR04-AC03:** PC-RR04-AC03 — Identical bytes with different repository/revision/path remain distinct.

### REQ-PCRR04-004 — PC-RR04-R04

Resolve only exact approved declaration with RR02 validation and independent evidence.

- **Scenario S-PCRR04-AC04:** PC-RR04-AC04 — Substituted or stale declaration blocks.

### REQ-PCRR04-005 — PC-RR04-R05

Independently verify fresh RR03 gate, exact action, subject/task, scope and current fence.

- **Scenario S-PCRR04-AC05:** PC-RR04-AC05 — Missing, expired, revoked or changed authority blocks; no ref.

### REQ-PCRR04-006 — PC-RR04-R06

Derive complete graph and original tuple identity from declaration; no override.

- **Scenario S-PCRR04-AC06:** PC-RR04-AC06 — Caller override/extra fields rejected.

### REQ-PCRR04-007 — PC-RR04-R07

No global lookup, auto-fetch, implicit acquisition, execution or upgrade.

- **Scenario S-PCRR04-AC07:** PC-RR04-AC07 — Offline verified resolution succeeds; unrelated global match ignored; zero network requests.

### REQ-PCRR04-008 — PC-RR04-R08

Stage and publish only under separately authorized acquisition actions, protected transaction and root.

- **Scenario S-PCRR04-AC08:** PC-RR04-AC08 — Unapproved staging/forged lock not eligible.

### REQ-PCRR04-009 — PC-RR04-R09

Verify all declared graph nodes and edges, provenance, exact byte bounds and no extras.

- **Scenario S-PCRR04-AC09:** PC-RR04-AC09 — Missing/extra supporting node prevents activation.

### REQ-PCRR04-010 — PC-RR04-R10

Publish entire immutable generation and head only after verified durable transaction.

- **Scenario S-PCRR04-AC10:** PC-RR04-AC10 — Interrupt at each phase; no partial activation.

### REQ-PCRR04-011 — PC-RR04-R11

Coordinate monotonic epoch, expected-head compare, journal and fail-closed recovery.

- **Scenario S-PCRR04-AC11:** PC-RR04-AC11 — Conflicting transaction, expired lease with uncertain owner or uncertain commit blocks.

### REQ-PCRR04-012 — PC-RR04-R12

Verify project/root identity and race-resistant containment at all protected boundaries.

- **Scenario S-PCRR04-AC12:** PC-RR04-AC12 — Root replacement/traversal rejected.

### REQ-PCRR04-013 — PC-RR04-R13

Reject unsupported filesystem types, hard-links, symlinks/reparse points, alias escapes.

- **Scenario S-PCRR04-AC13:** PC-RR04-AC13 — Synthetic links/nonregular files fail, including substituted open handle.

### REQ-PCRR04-014 — PC-RR04-R14

Enforce inherited 4 MiB/32 MiB/256-node/50 diagnostics limits; exact counting and proposed internal record bounds.

- **Scenario S-PCRR04-AC14:** PC-RR04-AC14 — Boundary sizes accepted where otherwise valid; oversized/growth/truncation cannot authorize.

### REQ-PCRR04-015 — PC-RR04-R15

SHA-256 of original bytes and exact declared lengths; no normalization.

- **Scenario S-PCRR04-AC15:** PC-RR04-AC15 — Modify byte/newline; integrity failure and logical deny.

### REQ-PCRR04-016 — PC-RR04-R16

Revalidate complete closure, verified head, authority, incident index on every resolution.

- **Scenario S-PCRR04-AC16:** PC-RR04-AC16 — Cached verification after modified bytes or head change fails.

### REQ-PCRR04-017 — PC-RR04-R17

Issue only committed opaque finite reference bound to request and scope.

- **Scenario S-PCRR04-AC17:** PC-RR04-AC17 — Success ref contains no path; forged ref and expired evidence unusable.

### REQ-PCRR04-018 — PC-RR04-R18

Atomically single-claim before handoff, revalidate all bytes and current separate gates, join exact consumed-byte proof.

- **Scenario S-PCRR04-AC18:** PC-RR04-AC18 — Changed bytes, head or revoked grant blocks; concurrent replay denied; no bundle after uncertain claim.

### REQ-PCRR04-019 — PC-RR04-R19

Preserve all nine inherited statuses with deterministic reason and precedence.

- **Scenario S-PCRR04-AC19:** PC-RR04-AC19 — Exercise each status and conflicting faults; safe disposition and no hidden status.

### REQ-PCRR04-020 — PC-RR04-R20

Every failure returns null consumable artifactRef; audit outage never authorizes.

- **Scenario S-PCRR04-AC20:** PC-RR04-AC20 — Inject audit failure and every unsuccessful status; no usable ref.

### REQ-PCRR04-021 — PC-RR04-R21

Distinguish verified loss from independently known never-acquired absence.

- **Scenario S-PCRR04-AC21:** PC-RR04-AC21 — Remove previously verified support; blocked rather than fallback.

### REQ-PCRR04-022 — PC-RR04-R22

Fallback only policy-reviewed optional ordinary absence/non-security temporary failure; no automatic execution.

- **Scenario S-PCRR04-AC22:** PC-RR04-AC22 — Optional eligible ordinary miss contrasted with required, unsafe, uncertain and previously verified loss.

### REQ-PCRR04-023 — PC-RR04-R23

Persist logical denial, invalidate handles and optionally isolate physically.

- **Scenario S-PCRR04-AC23:** PC-RR04-AC23 — Physical quarantine failure cannot permit reuse.

### REQ-PCRR04-024 — PC-RR04-R24

Unknown filesystem, transaction, incident durability or trusted state fails closed.

- **Scenario S-PCRR04-AC24:** PC-RR04-AC24 — Inject deny persistence failure and unsafe lock; project blocked until verified recovery.

### REQ-PCRR04-025 — PC-RR04-R25

Preserve immutable generations and historical provenance through upgrade/retirement.

- **Scenario S-PCRR04-AC25:** PC-RR04-AC25 — Interrupted upgrade leaves prior bytes/history intact; no implicit selection.

### REQ-PCRR04-026 — PC-RR04-R26

Require explicit reviewed current eligible upgrade/rollback and revalidation.

- **Scenario S-PCRR04-AC26:** PC-RR04-AC26 — New version ignored; revoked/quarantined rollback denied.

### REQ-PCRR04-027 — PC-RR04-R27

Record attributable sanitized request, authority, result, reason, disposition and handoff evidence.

- **Scenario S-PCRR04-AC27:** PC-RR04-AC27 — Check evidence links, cap diagnostics, no secrets/raw paths; audit outage blocks.

### REQ-PCRR04-028 — PC-RR04-R28

Resolution never authorizes invocation; synthetic-only verification and existing foundation checks.

- **Scenario S-PCRR04-AC28:** PC-RR04-AC28 — Resolved data without invocation grant not consumed; no actual acquisition/runtime/foundation edits.
