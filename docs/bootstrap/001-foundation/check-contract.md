# Foundation check contract · revision 3

This check contract defines trusted IDs and evidence expectations. Executable commands and bounded timeouts are registered in `scripts/bootstrap/check-registry.ts`, with registry regression tests. Registry availability does not mean a check passed: required evidence must come from a fresh run on the evaluated commit. Executable checks must never be taken from issue text. Required check failures, unavailable or missing results block readiness.

| ID | Required evidence / timing |
|---|---|
| doc-review | Authorized human review of exact artifact, scope, ADR, provenance and acceptance; no automated self-approval. |
| bootstrap-ci | Existing deterministic baseline validation with positive and negative fixtures, full-SHA-pinned actions, read-only token and no privileged fork workflow. Keep the named check required on main. |
| unit | Registered deterministic regression and negative tests with fixed argv and bounded timeouts. The registry includes the skill installer and archive suites. |
| contract | Synthetic schema, port, fixture, graph, policy, path and output contract checks. T009 adds an independent job for the registered contract check. |
| golden | T009 runs the executable local golden suite for synthetic greenfield/brownfield, invalid, stale and safe failure cases on the exact evaluated head through read-only CI. |
| runtime-smoke | Configured authorized disposable real-runtime smoke; capability evidence, bounded execution and receipt. If unavailable, record not-run/blocked; no compatibility claim or unreviewed mandatory-check waiver. |

When bound check definitions, scope or policy change, recompute and review the manifest before work proceeds. A structural artifact review is not a substitute for fresh CI or runtime validation. Protect review and merge from automated agents.
