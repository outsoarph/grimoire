---
name: grim-specify
description: Draft testable capability requirements and change deltas with stable IDs and traceable scenarios.
---

# grim-specify

Write behavioral requirements for an already-scoped proposal.

## Method

1. Inventory the current capability specs and their requirement IDs. For greenfield work, declare the baseline empty only when the repository explicitly establishes that fact.
2. Reuse existing IDs for modifications and removals. Allocate new IDs only after checking the full catalog for collisions. Never recycle an ID.
3. Write full replacement text for modified requirements. A removed requirement must include its expected old text or digest and compatibility disposition. Preserve unrelated requirements.
4. Give each requirement observable scenarios with stable scenario IDs. State behavior and outcomes, not code structure.
5. Link scenarios to proposal acceptance criteria and mark unknown baseline behavior for confirmation.

## Output

Create `specs/<capability>/delta.md` using the repository's ADDED, MODIFIED and REMOVED grammar. Include rationale, scenario references and any required expected baseline. Report duplicate-ID, missing-evidence and unresolved-question risks separately. A valid-looking draft is not approval.
