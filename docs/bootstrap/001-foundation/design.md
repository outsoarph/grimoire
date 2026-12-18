# Foundation design · revision 2

## Boundaries

Use minimal inward-facing modules following [architecture](../../02-architecture.md): deterministic core owns artifact validation, graph/digest, transitions and archive plan; CLI wrappers expose only grim-* names; skills reason and draft but do not confer approval; Git/runtime adapters implement ports. Local deterministic operations must work offline without provider-specific state. No mandatory backend, cloud queue or DB in v0.1.

## Technology and provenance

T001 compares TypeScript/Node.js (candidate) with Python on a disposable, pinned CLI prototype: executable distribution, JSON Schema, safe argv Git interaction, determinism, runtime skill discovery, testing and supported platforms. Record a reviewed ADR, actual versions and dependency license/provenance. Do not adopt either without outcome review. Framework source paths in later tasks are candidate scopes constrained by the selected ADR; narrow and reapprove affected tasks before editing. Treat ADR-001–005 and ADR-007–009, ADR-011–014 as proposed design constraints for this foundation only when applicable; other future release decisions remain draft. ADR-006 remains conditional on the T001 result. Retain original APIs and plain engineering terms.

## Safety, impact and reversibility

Validate planned writes before mutation, stage writes in controlled isolated worktrees, apply atomic writes/journal where appropriate, and leave originals and unrelated specs unchanged on conflict. Test path traversal, symlink escape, stale refs, unsafe approval, missing checks and scope violations. No provider credentials or network unless specifically approved; no production secrets/access, direct main pushes, merge or deployment by agents. Early bootstrap is manual with human-reviewed PRs; no self-hosting or unattended execution until the gate and runtime are tested. Any failed/blocked or unverified check remains explicit and cannot be waived by generated text.

## CI and verification sequence

T001 sets up the actual trusted baseline check and registry, proves positive and negative fixture outcomes, and requires that verified check on main with administrator approval before T002. Use full-SHA-pinned actions, explicit read-only workflow permissions and external fork approvals. T002 extends checks for the approved language/toolchain; T009 adds golden coverage, not the first CI workflow. See [check contract](check-contract.md). T005 gates before T006 execution; T007 independently verifies scope and evidence; T008 reconciles accepted deltas; T010 is release-readiness review only. Reapprove edits to bound artifacts or policies; no release tag/package publishing without separate authorization.
