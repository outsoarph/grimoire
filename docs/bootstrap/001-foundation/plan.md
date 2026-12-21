# Foundation plan · revision 5

Canonical task definitions are [tasks.json](tasks.json). [tasks.md](tasks.md) is a generated review view, not independent status or authority. GitHub milestone #1 is a tracker; issue bodies link to exact reviewed Git definitions. The ten stable task IDs and prerequisite chain are preserved. Explicit acceptance criteria and scoped candidate paths must be checked before each task starts.

| Gate | Tasks | Evidence / authorization |
|---|---|---|
| Decision and baseline CI | T001 | Maintainer-authorized disposable spike; reviewed ADR, dependency provenance, actual trusted check registry, verified positive/negative baseline CI, administrator-required check on main. Human review of the updated technology and policy before T002. |
| Deterministic foundation | T002–T004 | Approved stack and narrowed write scope; explicit high-risk T002 authorization and independent CI-policy review for workflow edits; scaffold/contracts and artifact/skill checks; local deterministic positive/negative tests. |
| Governance and local execution | T005–T008 | Explicit high-risk scope approval; fake runtime first, isolated worktree; independent verification and safe archive planning. |
| Integration and release readiness | T009–T010 | Golden CI checks at evaluated ref, all acceptance mapped, reviewed security/ADR, actual configured runtime smoke before real Codex compatibility claim. Human release decision separate from readiness. |

## Eligibility

T001 is the first candidate after owner-reviewed foundation approval; because it changes trusted CI, require explicit high-risk task authorization. T002 also requires separate explicit high-risk authorization for its scope, including trusted workflow edits, and independent CI-policy review of any such changes before acceptance. Before any task, bind actual approved base and current scope/policy digest, identify trusted checks and a human reviewer, confirm prerequisites are integrated, and approve bounded execution identity/budget. All later tasks initially blocked by prerequisites; if T001 changes a bound ADR, write paths or registry, revise and reapprove affected scope before T002. A GitHub milestone or issue is planning evidence, not a runtime gate. Do not auto-assign or dispatch.

## T008 scope revision

Revision 6 adds the package command manifest and trusted check registry to T008 so `grim-archive` is installable and the archive suite is exercised by the registered unit check. Revision 7 adds the public command registry to T008 so `grim-archive --change` and its supplementary evidence request are documented together. Revision 8 adds the package lockfile so the public executable declaration stays synchronized, and makes archive exit-code behavior and transaction-root safety explicit acceptance criteria. Revision 9 adds exact Git base-path validation, required verification time-window validation, fenced stale-lock cleanup that fails closed if its fence is stale, and snapshot-checked journal and rollback staging handling. T008-AC-04 through T008-AC-08 verify the integrations; the existing archive behavior criteria and task dependencies are unchanged.

## T009 scope revision

Revision 10 adds `scripts/bootstrap/check-registry.ts` and its regression test at `tests/bootstrap/check-registry.test.ts` to T009 so the golden workflow is an executable registered check with a verified command and bounded timeout. It updates the canonical check contract at `docs/bootstrap/001-foundation/check-contract.md`. The golden suite is run on the evaluated GitHub Actions head with the existing read-only permissions and pinned actions; no privileged workflow grants are added.
