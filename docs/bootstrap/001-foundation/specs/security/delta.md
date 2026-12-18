# Capability delta: security

**Revision 2 · ADDED**. Grimoire framework baseline is greenfield (no verified executable behavior). These requirements represent the proposed v0.1 foundation scope; reconcile accepted behavior into living specs only upon final integration. Requirement text retains the matching v0.1 rows of the [technical specification](../../../../03-technical-specification.md); scenarios clarify observable acceptance. The reviewed delta governs this change, not a shipped claim.

## ADDED Requirements

### REQ-SEC-001 — Foundation requirement

Secret redaction, input/path validation, argv subprocess execution, local file permissions and minimum write scope protect artifacts and execution.

- **Scenario S-001:** Given path traversal, unsafe subprocess arguments, secret-shaped test data or an out-of-scope write, then safely reject or redact and preserve scope; do not interpolate a shell command.

