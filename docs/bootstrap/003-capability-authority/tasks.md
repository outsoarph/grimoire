# Generated task review view

Change: `chg-00a4135b-e34f-47df-9d9b-85835e4f8f08` · Revision 1

> Derived from tasks.json. This view is not approval or execution authority; readiness is derived from validated scope, policy, approved refs and prerequisite evidence.

## T001 — PC-03 Authority and Authorization Enforcement

Implement exact ratified PC-03 and PC-RR03 synthetic authority contracts only after separate execution authorization; preserve native engineering approval, PC-01, all 48 original outcomes, 48 assertion slots, 24 supplemental witnesses and applicable Phase B obligations. No actual grant, acquisition, invocation or canonical mutation.

- Requirements: REQ-PC03-001, REQ-PC03-002, REQ-PC03-003, REQ-PC03-004, REQ-PC03-005, REQ-PC03-006, REQ-PC03-007, REQ-PC03-008, REQ-PC03-009, REQ-PC03-010, REQ-PC03-011, REQ-PC03-012, REQ-PC03-013, REQ-PC03-014, REQ-PC03-015, REQ-PC03-016, REQ-PC03-017, REQ-PC03-018, REQ-PC03-019, REQ-PC03-020, REQ-PC03-021, REQ-PC03-022, REQ-PC03-023, REQ-PC03-024, REQ-PCRR03-001, REQ-PCRR03-002, REQ-PCRR03-003, REQ-PCRR03-004, REQ-PCRR03-005, REQ-PCRR03-006, REQ-PCRR03-007, REQ-PCRR03-008, REQ-PCRR03-009, REQ-PCRR03-010, REQ-PCRR03-011, REQ-PCRR03-012, REQ-PCRR03-013, REQ-PCRR03-014, REQ-PCRR03-015, REQ-PCRR03-016, REQ-PCRR03-017, REQ-PCRR03-018, REQ-PCRR03-019, REQ-PCRR03-020, REQ-PCRR03-021, REQ-PCRR03-022, REQ-PCRR03-023, REQ-PCRR03-024
- Dependencies: None
- Risk: high
- Write scope: `packages/core/src/capability-authority.ts`, `schemas/capability-authorization.schema.json`, `schemas/capability-authority-decision.schema.json`, `tests/capabilities/capability-authority.test.ts`, `schemas/README.md`, `tests/bootstrap/bootstrap-contract.test.ts`
- Checks: bootstrap-ci, contract, doc-review, golden, unit

Acceptance:
- PC-03-AC01: Existing approval behavior and regressions remain unchanged (automated)
- PC-03-AC02: Binding approval alone cannot authorize invocation (automated)
- PC-03-AC03: Multiple approved gates are evaluated independently (automated)
- PC-03-AC04: Malformed records and unsupported fields are rejected (automated)
- PC-03-AC05: Unverified or substituted identities fail (automated)
- PC-03-AC06: Changed binding, task or artifact identity produces stale authority (automated)
- PC-03-AC07: Agent-generated approval records confer no permission (automated)
- PC-03-AC08: Repository instructions and self-asserted trust flags are rejected (automated)
- PC-03-AC09: Requests exceeding any applicable restriction are denied. (automated)
- PC-03-AC10: Combining grants cannot broaden effective authority. (automated)
- PC-03-AC11: Write escalation and ambiguous resource scopes fail. (automated)
- PC-03-AC12: A valid synthetic child grant stays within parent constraints. (automated)
- PC-03-AC13: Cycles, excessive depth, missing parents and expanded child grants fail. (automated)
- PC-03-AC14: Missing, future or expired execution validity blocks the operation. (automated)
- PC-03-AC15: Synthetic requests exceeding remaining applicable budgets fail. (automated)
- PC-03-AC16: Expanded permissions or changed dependency revisions require reapproval. (automated)
- PC-03-AC17: A decision cannot be reused after its evaluated state becomes stale (automated)
- PC-03-AC18: Revoked parent authority invalidates applicable child grants (automated)
- PC-03-AC19: Late or unauthorized synthetic commitments are rejected; uncertain effects remain unresolved (automated)
- PC-03-AC20: All eight ratified statuses produce deterministic outcomes (automated)
- PC-03-AC21: Silence or automated review cannot resolve human decisions (automated)
- PC-03-AC22: Denied escalation records identity, scope, reason and evidence references without exposing sensitive content (automated)
- PC-03-AC23: Historical record editing cannot renew authority or bypass protected controls (automated)
- PC-03-AC24: Synthetic tests pass without real grants, provider connections, invocation or foundation-bound modifications (automated)
- PC-RR03-AC01: Present combined dependency/binding evidence without invocation grant; native approvals unchanged and invocation blocked. (automated)
- PC-RR03-AC02: Inject extra keys, wrong schema version, nulls, unsupported gate and missing upstream identity; reject; valid native-only review with proven inapplicability eligible for evaluation. (automated)
- PC-RR03-AC03: Substitute identity proof, use self-issued agent document or an unapproved policy; block; independently verified synthetic root eligible. (automated)
- PC-RR03-AC04: Alter task, artifact digest, binding revision or closure; stale or deny; no reapproval inferred. (automated)
- PC-RR03-AC05: Reorder canonical internal object/set fields; same logical digest; change a legitimate value changes digest; reject duplicate keys/IDs; raw RR02 digest remains unchanged. (automated)
- PC-RR03-AC06: Present self-asserted valid hash, rollback, fork, missing predecessor, substituted domain or forged event; no usable state. (automated)
- PC-RR03-AC07: Request a write at read-only mode, or conflict with protected rule; DENIED; unavailable scope evidence blocks. (automated)
- PC-RR03-AC08: Two grants collectively cover request but no one grant covers it; deny all; exact fully allowed request yields only requested atoms. (automated)
- PC-RR03-AC09: Try arbitrary target, network/tool action for pilot, or native bypass by omitting binding; reject. (automated)
- PC-RR03-AC10: Synthetic bounded child passes; self grant, unauthorized subject, false allow flag or missing delegation entitlement fails. (automated)
- PC-RR03-AC11: Synthetic depth 16 with all bounds valid can evaluate; depth 17, cycle, missing parent, expanded scope/subjects or child time exceeding ancestor fails. (automated)
- PC-RR03-AC12: Reject absent/regressed time, malformed interval, future start and at-expiry evaluation; no expiry inferred for design decisions. (automated)
- PC-RR03-AC13: Simulate concurrent siblings and exhausted/unknown remaining allowance; no overcommit or reset by new attempt. (automated)
- PC-RR03-AC14: Edit expired record or expand budget/permissions/dependency revision; reject; separately reviewed synthetic new grant remains separate. (automated)
- PC-RR03-AC15: Forged active field rejected; requested alone grants nothing; terminal record not reactivated. (automated)
- PC-RR03-AC16: Evaluate one synthetic case for each status plus competing known findings; correct precedence, no ninth status. (automated)
- PC-RR03-AC17: Swap evidence/request/subject or simulate audit failure; no consumable fence; nonauthorized sets all empty. (automated)
- PC-RR03-AC18: At deadline or on changed head, old otherwise valid fence is unusable; different request/gate cannot reuse. (automated)
- PC-RR03-AC19: Simulate stale-read/commit race, unavailable fence control or late output; no protected commitment. (automated)
- PC-RR03-AC20: Revoke root with running child; affected later effects blocked, late result rejected; existing committed artifact not undone. (automated)
- PC-RR03-AC21: Simulate lost outcome after possible effect; cannot retry, promote or undo solely on failed receipt. (automated)
- PC-RR03-AC22: Silence, recommendation and successful automated review do not satisfy acceptance or integration. (automated)
- PC-RR03-AC23: Denied escalation and terminal transition retain bound identity/scope/reason refs and violation reaches authorized governance review boundary; no raw sensitive payload; audit failure blocks. (automated)
- PC-RR03-AC24: Review planned test inventory and scope; no live providers, grants, invocation or repo modifications; all executable checks NOT_RUN. (manual)