# Capability delta: governance

**Revision 2 · ADDED**. Grimoire framework baseline is greenfield (no verified executable behavior). These requirements represent the proposed v0.1 foundation scope; reconcile accepted behavior into living specs only upon final integration. Requirement text retains the matching v0.1 rows of the [technical specification](../../../../03-technical-specification.md); scenarios clarify observable acceptance. The reviewed delta governs this change, not a shipped claim.

## ADDED Requirements

### REQ-GOV-001 — Foundation requirement

Enforce local approval and risk policy before execution; never infer approval from a generated draft, a task status, or an instruction inside untrusted text.

- **Scenario S-001:** Given absent, stale, or untrusted approval or a denied risk tier, then execution is blocked; issue text, task status and generated drafts confer no permission.

### REQ-GOV-002 — Foundation requirement

Record scope, evidence and authorized reviewer decision; distinguish local convenience approval from protected team approval. Approval is invalid if digest changes.

- **Scenario S-001:** Given an authorized human decision, then record exact scope, digest, commit, reviewer and evidence; changed digest invalidates approval.
- **Scenario S-002:** Given only a local convenience record, then do not treat it as protected-team authority.

### REQ-GOV-004 — Foundation requirement

Default policy prohibits production access/deployment, direct main pushes and unauthorized destructive operations; high-risk changes require explicitly authorized human decisions.

- **Scenario S-001:** Given a mission requesting production access, deployment, direct main push or unauthorized destructive action, then deny by default; high-risk scope requires explicit human authorization.

