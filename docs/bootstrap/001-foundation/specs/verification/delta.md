# Capability delta: verification

**Revision 2 · ADDED**. Grimoire framework baseline is greenfield (no verified executable behavior). These requirements represent the proposed v0.1 foundation scope; reconcile accepted behavior into living specs only upon final integration. Requirement text retains the matching v0.1 rows of the [technical specification](../../../../03-technical-specification.md); scenarios clarify observable acceptance. The reviewed delta governs this change, not a shipped claim.

## ADDED Requirements

### REQ-QA-001 — Foundation requirement

Verify required test/check registry against pinned evaluated state and record pass/fail/not-run, exit code, time and redacted log reference. Missing required result is not success.

- **Scenario S-001:** Given a registered required check and evaluated ref, then record pass/fail/not-run, exit code, time and redacted evidence; missing result cannot become success.

### REQ-QA-002 — Foundation requirement

Require changed-code evidence and scope diff validation; modifications outside explicitly approved scope block readiness. Test-first evidence or reviewed exception required under policy.

- **Scenario S-001:** Given a diff outside the approved write scope or absent test-first evidence without a reviewed exception, then block readiness; record changed-code evidence for valid scope.

### REQ-QA-003 — Foundation requirement

Map acceptance criteria to test or manual evidence; automated verification and human acceptance remain distinct gates.

- **Scenario S-001:** Given automated results, then map acceptance criteria to evidence and distinguish verification from authorized human acceptance.

