---
name: grim-review
description: Independently review a scoped change for correctness, regressions, security issues, and missing evidence.
---

# grim-review

Review the exact diff and its approved scope. Focus on actionable defects rather than rewriting code for preference.

## Method

1. Read the approved artifacts and identify the evaluated base and commit. If they do not match the diff, report the mismatch.
2. Inspect changed code, relevant callers and tests. Trace security-sensitive paths, user input, filesystem effects, subprocesses and provider boundaries.
3. Check each acceptance criterion and required verification receipt. Treat unrun checks as unknown, not successful.
4. Report concrete findings with severity, file/line, evidence, impact and a concise suggested correction. Separate findings from questions and residual risks.
5. Do not approve your own work, waive a gate, or treat this review as human acceptance.

## Output: `review.md`

List findings first, ordered by severity, then questions, evidence gaps and residual risks. If there are no findings, state the exact scope/reference reviewed and the checks that were and were not observed. A clean review is not an approval receipt.
