# Foundation review record · revision 2

**Status:** Proposed for human review; not approved for execution. Base `3874d70c9b23817731079027d122b88bf13a7f17`. Change `chg-0bc4519c-198d-4cc9-b12d-fc49db98dbe5`, revision 2.

## Findings and resolutions

| Finding | Revision 2 correction |
|---|---|
| Draft proposal lacked real change manifest and explicit living baseline | Pinned `change.json`, declared empty verified behavior baseline, and included eight ADDED capability deltas. |
| CI/checks first appeared too late or lacked trusted registry | T001 sets actual baseline CI and registry before T002; T009 extends existing CI; high-risk CI changes require human review. |
| T002 included trusted workflow edits but was classified medium risk | Classify T002 as high risk and require explicit task authorization and independent CI-policy review for workflow changes. |
| Stack and platform unresolved | Retain TypeScript/Node.js candidate and compare Python in evidence-backed spike; record ADR and refine exact write scope before T002. |
| Task and acceptance scope insufficiently explicit | Preserve T001–T010 dependency order; clarify package manifests, tests, scope, risk and release blockers. |
| Runtime smoke could be interpreted as optional despite release claim | Unavailable real runtime is explicit blocked/not-run evidence; no compatibility claim or mandatory-check waiver without revised approved scope. |

## Structural verification

Executed during initial preparation: draft change and graph schemas validate (Draft 2020-12 with date-time format checking); all ten unique original task IDs retained, prerequisite graph is acyclic and ordered T001–T010; all 25 normative v0.1 IDs covered exactly once in eight capability deltas, each with scenarios, all tasks reference known IDs, all checks resolve to named proposed check contracts, all 33 then-existing acceptance IDs unique, and candidate paths are relative/non-traversing. Generated task review view matched task IDs and titles. These are structural checks, not executable security/approval enforcement, CI results or product tests.

## Initial bootstrap review fingerprint (revision 9; superseded)

`sha256:702e202192cd0bccbb7628ad67338f25915a5d7ed51dab7c8b26ceaa3e9146d9`

Computes SHA-256 of domain prefix `grimoire:bootstrap-review:v1`, one NUL byte, and UTF-8 canonical JSON array from [review-manifest.json](review-manifest.json)'s `paths` field (sorted by path, keys sorted, no whitespace, raw Unicode). Each per-file hash is SHA-256 of exact UTF-8 file bytes. Includes the normative revised change, deltas, plan, graph, relevant ratified constitution, design/technical/command/roadmap/security/ADR documents and draft schemas. Excludes generated `tasks.md`, review record and review manifest itself. This is a manual bootstrap review fingerprint, not the future Grimoire core's normative executable approval implementation. The protected GitHub merge establishes reviewed planning scope; separate task-specific gates remain mandatory. Any bound content change requires reevaluation and reapproval.

## Acceptance needed

- Owner acceptance of the foundation proposal, requirement deltas, task DAG and design constraints for v0.1 only.
- Independent approving review and protected merge. Do not create implementation issues from an unmerged revision.
- Approve high-risk task T001 separately before implementation; select tech/registry from actual spike evidence; explicitly authorize high-risk T002 at the updated bound scope and independently review workflow changes against CI policy.

## Revision 10 T009 scope authorization

On 2026-12-21, the task owner explicitly authorized revising T009's scope to register the required `golden` check. Revision 10 includes `scripts/bootstrap/check-registry.ts`, its regression test at `tests/bootstrap/check-registry.test.ts`, and the canonical check contract at `docs/bootstrap/001-foundation/check-contract.md`. The registry had marked `golden` unavailable. Revision 10 makes it executable and keeps the workflow on pinned actions with read-only repository permissions.

## Bootstrap review fingerprint (revision 10; superseded)

`sha256:f97c9b682d7e9497bfc39b20e60aa9a1c95ae666cab51c3924c5fbb644c55da7`

This supersedes the revision 9 fingerprint above and identifies the bound inputs in `review-manifest.json` after the authorized T009 scope update.

## Bootstrap review fingerprint (revision 11)

`sha256:4f2933870687baf464b4a81748698b32b217df63e01bc9573f35ecba305944e7`

Revision 11 binds the updated package manifests and command registry for
`grim-install-agents` in PR #45. The task definitions and check policy retain
their existing scope. This fingerprint identifies the revision for human review.
