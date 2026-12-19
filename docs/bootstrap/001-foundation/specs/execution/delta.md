# Capability delta: execution

**Revision 2 · ADDED**. Grimoire framework baseline is greenfield (no verified executable behavior). These requirements represent the proposed v0.1 foundation scope; reconcile accepted behavior into living specs only upon final integration. Requirement text retains the matching v0.1 rows of the [technical specification](../../../../03-technical-specification.md); scenarios clarify observable acceptance. The reviewed delta governs this change, not a shipped claim.

## ADDED Requirements

### REQ-EXEC-001 — Foundation requirement

Isolate implementation in an allowed Git branch/worktree; start from a pinned approved base, leave user's dirty workspace untouched.

- **Scenario S-001:** Given a pinned authorized base and a dirty original checkout, then create an isolated allowed worktree/branch and leave original files and state unchanged.

### REQ-EXEC-002 — Foundation requirement

Runtime-neutral mission manifest carries task, digest, commit, relevant spec/policy pointers, allowed write paths, verification checks, deadline and budget.

- **Scenario S-001:** Given approved scope and check policy, then emit a valid runtime-neutral manifest with task, digest, pinned commit, scoped context, write paths, checks, deadline and budget.

### REQ-EXEC-003 — Foundation requirement

First local Codex adapter reports capabilities and errors, executes only confirmed scope, records output plus process/result metadata, stops on deadline or material blocker.

- **Scenario S-001:** Given fake/configured local runtime, then report capability and bounded result metadata; missing runtime, timeout or material blocker is explicit and stops execution.
- **Scenario S-002:** Given an unconfigured real Codex runtime, then report unavailable rather than claiming execution or compatibility.

