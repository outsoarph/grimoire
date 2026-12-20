# Foundation check contract · revision 2

This is a reviewed-check design, not a runnable registry or passing CI result. T001 must materialize the actual check definitions after the chosen toolchain is approved, using pinned commands and reviewed argv/timeout policies. Executable checks must never be taken from issue text. Required check failures, unavailable or missing results block readiness.

| ID | Required evidence / timing |
|---|---|
| doc-review | Authorized human review of exact artifact, scope, ADR, provenance and acceptance; no automated self-approval. |
| bootstrap-ci | T001 introduces and runs a deterministic synthetic baseline fixture validator with positive and negative cases, full-SHA-pinned actions, read-only token and no privileged fork workflow. Verify actual named check and have administrator require it on main before T002. |
| unit | Reviewed local deterministic unit checks for selected stack; regression and negative cases; configure actual trusted argv and bounded timeout in T001, extend alongside core code. T004 adds the skill installer regression suite to the registered `unit` argv. |
| contract | Reviewed schema/port/fixture checks using synthetic data; validate actual IDs, graph, policy, path and output contracts where relevant. |
| golden | End-to-end local positive and negative golden check; T009 extends trusted CI. |
| runtime-smoke | Configured authorized disposable real-runtime smoke; capability evidence, bounded execution and receipt. If unavailable, record not-run/blocked; no compatibility claim or unreviewed mandatory-check waiver. |

After T001, recompute bound scope and policy, review actual executable registry and required check configuration, approve new revision if any bound file changes. Existing initial structural review is not a substitute for the new CI or runtime validation. Protect review and merge from automated agents.
