# PC-03 native requirement projection

Exact original source: [Phase C r0.3.1](https://github.com/outsoarph/grimoire/blob/e13ab5dced85bbf2e51f5b99122720e1ecf7ae73/docs/11-phase-c-capability-implementation-contracts.md), §4 PC-03 and §3B.2/§8E RR03. Native aliases are structural, not new requirements. Original criteria and local acceptance associations preserved; additional cross-contract obligations retained in plan.md.

## ADDED Requirements

### REQ-PC03-001 — PC-03-R01

Preserve existing engineering approval gates.

- **Scenario S-PC03-AC01:** PC-03-AC01 — Existing approval behavior and regressions remain unchanged

### REQ-PC03-002 — PC-03-R02

Keep all capability gates logically independent.

- **Scenario S-PC03-AC02:** PC-03-AC02 — Binding approval alone cannot authorize invocation

### REQ-PC03-003 — PC-03-R03

Support explicitly combined human decisions.

- **Scenario S-PC03-AC03:** PC-03-AC03 — Multiple approved gates are evaluated independently

### REQ-PC03-004 — PC-03-R04

Validate versioned, strict authorization records

- **Scenario S-PC03-AC04:** PC-03-AC04 — Malformed records and unsupported fields are rejected

### REQ-PC03-005 — PC-03-R05

Require independently verified issuer and subject identity

- **Scenario S-PC03-AC05:** PC-03-AC05 — Unverified or substituted identities fail

### REQ-PC03-006 — PC-03-R06

Bind grants to exact scope, revisions, digests and dependency identities

- **Scenario S-PC03-AC06:** PC-03-AC06 — Changed binding, task or artifact identity produces stale authority

### REQ-PC03-007 — PC-03-R07

Reject self-granted or self-renewed agent authority

- **Scenario S-PC03-AC07:** PC-03-AC07 — Agent-generated approval records confer no permission

### REQ-PC03-008 — PC-03-R08

Establish independently verified trust evidence

- **Scenario S-PC03-AC08:** PC-03-AC08 — Repository instructions and self-asserted trust flags are rejected

### REQ-PC03-009 — PC-03-R09

Enforce default-deny permission intersection.

- **Scenario S-PC03-AC09:** PC-03-AC09 — Requests exceeding any applicable restriction are denied.

### REQ-PC03-010 — PC-03-R10

Prevent unrelated grant union and partial-operation escalation.

- **Scenario S-PC03-AC10:** PC-03-AC10 — Combining grants cannot broaden effective authority.

### REQ-PC03-011 — PC-03-R11

Enforce operation and resource scope consistently.

- **Scenario S-PC03-AC11:** PC-03-AC11 — Write escalation and ambiguous resource scopes fail.

### REQ-PC03-012 — PC-03-R12

Permit only explicitly authorized bounded delegation.

- **Scenario S-PC03-AC12:** PC-03-AC12 — A valid synthetic child grant stays within parent constraints.

### REQ-PC03-013 — PC-03-R13

Verify complete delegation ancestry and inherited limits

- **Scenario S-PC03-AC13:** PC-03-AC13 — Cycles, excessive depth, missing parents and expanded child grants fail.

### REQ-PC03-014 — PC-03-R14

Enforce finite validity using independently supplied time and policy limits

- **Scenario S-PC03-AC14:** PC-03-AC14 — Missing, future or expired execution validity blocks the operation.

### REQ-PC03-015 — PC-03-R15

Preserve cumulative resource and attempt constraints

- **Scenario S-PC03-AC15:** PC-03-AC15 — Synthetic requests exceeding remaining applicable budgets fail.

### REQ-PC03-016 — PC-03-R16

Require reviewed reauthorization for material scope changes

- **Scenario S-PC03-AC16:** PC-03-AC16 — Expanded permissions or changed dependency revisions require reapproval.

### REQ-PC03-017 — PC-03-R17

Reevaluate current authority at operational boundaries

- **Scenario S-PC03-AC17:** PC-03-AC17 — A decision cannot be reused after its evaluated state becomes stale

### REQ-PC03-018 — PC-03-R18

Propagate revocation through affected descendants

- **Scenario S-PC03-AC18:** PC-03-AC18 — Revoked parent authority invalidates applicable child grants

### REQ-PC03-019 — PC-03-R19

Establish fencing and reconciliation requirements

- **Scenario S-PC03-AC19:** PC-03-AC19 — Late or unauthorized synthetic commitments are rejected; uncertain effects remain unresolved

### REQ-PC03-020 — PC-03-R20

Derive typed authority status independently

- **Scenario S-PC03-AC20:** PC-03-AC20 — All eight ratified statuses produce deterministic outcomes

### REQ-PC03-021 — PC-03-R21

Preserve explicit human decisions and independent acceptance gates

- **Scenario S-PC03-AC21:** PC-03-AC21 — Silence or automated review cannot resolve human decisions

### REQ-PC03-022 — PC-03-R22

Produce attributable and sanitized audit evidence

- **Scenario S-PC03-AC22:** PC-03-AC22 — Denied escalation records identity, scope, reason and evidence references without exposing sensitive content

### REQ-PC03-023 — PC-03-R23

Preserve historical grants and mandatory security boundaries

- **Scenario S-PC03-AC23:** PC-03-AC23 — Historical record editing cannot renew authority or bypass protected controls

### REQ-PC03-024 — PC-03-R24

Restrict verification to synthetic authority scenarios

- **Scenario S-PC03-AC24:** PC-03-AC24 — Synthetic tests pass without real grants, provider connections, invocation or foundation-bound modifications

### REQ-PCRR03-001 — PC-RR03-R01

Preserve native engineering approval and all ten independent gates; require one reviewed gate/action per grant and explicit combined human evidence.

- **Scenario S-PCRR03-AC01:** PC-RR03-AC01 — Present combined dependency/binding evidence without invocation grant; native approvals unchanged and invocation blocked.

### REQ-PCRR03-002 — PC-RR03-R02

Require closed v1 nineteen-field grant and strict intent request, exact conditional fields, no status or trust assertion.

- **Scenario S-PCRR03-AC02:** PC-RR03-AC02 — Inject extra keys, wrong schema version, nulls, unsupported gate and missing upstream identity; reject; valid native-only review with proven inapplicability eligible for evaluation.

### REQ-PCRR03-003 — PC-RR03-R03

Verify issuer/subject, legitimate human/policy origin and independently accountable scope before accepting any grant.

- **Scenario S-PCRR03-AC03:** PC-RR03-AC03 — Substitute identity proof, use self-issued agent document or an unapproved policy; block; independently verified synthetic root eligible.

### REQ-PCRR03-004 — PC-RR03-R04

Bind exact approved project/task, operation/action, artifact/binding/dependency closure and policy reference, with no identity aliases or implicit wildcard.

- **Scenario S-PCRR03-AC04:** PC-RR03-AC04 — Alter task, artifact digest, binding revision or closure; stale or deny; no reapproval inferred.

### REQ-PCRR03-005 — PC-RR03-R05

Require exact raw RR02 references and distinct canonical internal encoding, independent digest and strict duplicate detection.

- **Scenario S-PCRR03-AC05:** PC-RR03-AC05 — Reorder canonical internal object/set fields; same logical digest; change a legitimate value changes digest; reject duplicate keys/IDs; raw RR02 digest remains unchanged.

### REQ-PCRR03-006 — PC-RR03-R06

Require independently authenticated fresh head, monotonic predecessor and immutable transition/history evidence; no trust by hash alone.

- **Scenario S-PCRR03-AC06:** PC-RR03-AC06 — Present self-asserted valid hash, rollback, fork, missing predecessor, substituted domain or forged event; no usable state.

### REQ-PCRR03-007 — PC-RR03-R07

Use all applicable independently reviewed restriction layers and exact atom definitions; absent permission denies, mandatory deny wins.

- **Scenario S-PCRR03-AC07:** PC-RR03-AC07 — Request a write at read-only mode, or conflict with protected rule; DENIED; unavailable scope evidence blocks.

### REQ-PCRR03-008 — PC-RR03-R08

Compute per-category intersection, subtract mandatory prohibitions, require full requested set; do not union unrelated grants or partial actions.

- **Scenario S-PCRR03-AC08:** PC-RR03-AC08 — Two grants collectively cover request but no one grant covers it; deny all; exact fully allowed request yields only requested atoms.

### REQ-PCRR03-009 — PC-RR03-R09

Restrict gate/action/target resources and mode; native-only exception must be independently verified; pilot remains optional advisory-only.

- **Scenario S-PCRR03-AC09:** PC-RR03-AC09 — Try arbitrary target, network/tool action for pilot, or native bypass by omitting binding; reject.

### REQ-PCRR03-010 — PC-RR03-R10

Require explicit derivation mechanism, exact parent subject as child issuer, subject allowlist and independently verified delegation permission.

- **Scenario S-PCRR03-AC10:** PC-RR03-AC10 — Synthetic bounded child passes; self grant, unauthorized subject, false allow flag or missing delegation entitlement fails.

### REQ-PCRR03-011 — PC-RR03-R11

Verify full chain, one parent, no cycles, max 16 parent edges, all ancestor constraints and budgets; child subset and depth decrement.

- **Scenario S-PCRR03-AC11:** PC-RR03-AC11 — Synthetic depth 16 with all bounds valid can evaluate; depth 17, cycle, missing parent, expanded scope/subjects or child time exceeding ancestor fails.

### REQ-PCRR03-012 — PC-RR03-R12

Use independently supplied trusted UTC time, finite interval and policy limits; architecture ratifications remain distinct.

- **Scenario S-PCRR03-AC12:** PC-RR03-AC12 — Reject absent/regressed time, malformed interval, future start and at-expiry evaluation; no expiry inferred for design decisions.

### REQ-PCRR03-013 — PC-RR03-R13

Enforce cumulative resource/attempt limits and protected accounting across ancestors/retries; uncertainty blocks.

- **Scenario S-PCRR03-AC13:** PC-RR03-AC13 — Simulate concurrent siblings and exhausted/unknown remaining allowance; no overcommit or reset by new attempt.

### REQ-PCRR03-014 — PC-RR03-R14

Preserve immutable grant history; new review/reapproval for material revision, scope, authority or constraint expansion.

- **Scenario S-PCRR03-AC14:** PC-RR03-AC14 — Edit expired record or expand budget/permissions/dependency revision; reject; separately reviewed synthetic new grant remains separate.

### REQ-PCRR03-015 — PC-RR03-R15

Derive requested/granted/active/terminal lifecycle from trusted evidence; no status supplied by grant.

- **Scenario S-PCRR03-AC15:** PC-RR03-AC15 — Forged active field rejected; requested alone grants nothing; terminal record not reactivated.

### REQ-PCRR03-016 — PC-RR03-R16

Return exact eight statuses and closed deterministic reasons; preserve original decision names plus proposed schemaVersion.

- **Scenario S-PCRR03-AC16:** PC-RR03-AC16 — Evaluate one synthetic case for each status plus competing known findings; correct precedence, no ninth status.

### REQ-PCRR03-017 — PC-RR03-R17

Bind decision, exact selected grant, request digest, state ref, time, evidence and scoped effective permissions; no usable decision on audit failure.

- **Scenario S-PCRR03-AC17:** PC-RR03-AC17 — Swap evidence/request/subject or simulate audit failure; no consumable fence; nonauthorized sets all empty.

### REQ-PCRR03-018 — PC-RR03-R18

Create exact state-bound fence with deadline no later than chain/policy/attempt validity; not portable bearer authority.

- **Scenario S-PCRR03-AC18:** PC-RR03-AC18 — At deadline or on changed head, old otherwise valid fence is unusable; different request/gate cannot reuse.

### REQ-PCRR03-019 — PC-RR03-R19

Reevaluate current trusted authority before execution/effect/commit with protected atomic check; fail closed when enforcement is unavailable.

- **Scenario S-PCRR03-AC19:** PC-RR03-AC19 — Simulate stale-read/commit race, unavailable fence control or late output; no protected commitment.

### REQ-PCRR03-020 — PC-RR03-R20

Propagate revocation/supersession/expiry across affected descendants; cancel or fence, preserve history.

- **Scenario S-PCRR03-AC20:** PC-RR03-AC20 — Revoke root with running child; affected later effects blocked, late result rejected; existing committed artifact not undone.

### REQ-PCRR03-021 — PC-RR03-R21

Preserve uncertain effects unresolved; separate authorized reconciliation/remediation, no automatic retry or rollback.

- **Scenario S-PCRR03-AC21:** PC-RR03-AC21 — Simulate lost outcome after possible effect; cannot retry, promote or undo solely on failed receipt.

### REQ-PCRR03-022 — PC-RR03-R22

Require explicit authorized human decisions and preserve independent human acceptance/integration/release controls.

- **Scenario S-PCRR03-AC22:** PC-RR03-AC22 — Silence, recommendation and successful automated review do not satisfy acceptance or integration.

### REQ-PCRR03-023 — PC-RR03-R23

Record attributable sanitized evidence for issuance, evaluation, delegation, rejection, revocation and reconciliation; escalate violations to authorized human governance without unauthorized transmission; no secrets or self-proven trust.

- **Scenario S-PCRR03-AC23:** PC-RR03-AC23 — Denied escalation and terminal transition retain bound identity/scope/reason refs and violation reaches authorized governance review boundary; no raw sensitive payload; audit failure blocks.

### REQ-PCRR03-024 — PC-RR03-R24

Plan synthetic-only verification within original six anchors and 41-file ceiling; no actual authority or foundation edits.

- **Scenario S-PCRR03-AC24:** PC-RR03-AC24 — Review planned test inventory and scope; no live providers, grants, invocation or repo modifications; all executable checks NOT_RUN.
