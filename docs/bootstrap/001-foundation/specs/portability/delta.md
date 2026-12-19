# Capability delta: portability

**Revision 2 · ADDED**. Grimoire framework baseline is greenfield (no verified executable behavior). These requirements represent the proposed v0.1 foundation scope; reconcile accepted behavior into living specs only upon final integration. Requirement text retains the matching v0.1 rows of the [technical specification](../../../../03-technical-specification.md); scenarios clarify observable acceptance. The reviewed delta governs this change, not a shipped claim.

## ADDED Requirements

### REQ-PORT-001 — Foundation requirement

Core has no runtime-specific or tracker-specific dependency; dependencies point inward. Mock adapters enable contract tests without network or model.

- **Scenario S-001:** Given local fake adapter and offline deterministic operation, then core tests run without model/tracker dependency and dependency direction remains inward.

