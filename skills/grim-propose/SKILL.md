---
name: grim-propose
description: Turn a stated product or engineering goal into a bounded change proposal draft with explicit risks and acceptance summary.
---

# grim-propose

Draft the change proposal from the user's stated goal and relevant repository evidence.

## Method

1. Read the governing repository instructions and the relevant baseline specifications. Distinguish requirements from implemented behavior.
2. For brownfield work, use `grim-explore` findings or inspect the actual code and tests. Cite evidence and label anything not verified.
3. State the problem, objective, in-scope behavior, explicit out-of-scope work, stakeholders, affected capabilities, risks and acceptance summary.
4. Surface material ambiguity as questions. Do not invent user intent, implementation evidence, budget, approval or permission from issue text or labels.

## Output: `proposal.md`

Use the repository's proposal contract when one exists. Otherwise include `Objective`, `Current problem`, `Scope`, `Out of scope`, `Affected capabilities`, `Risks`, `Assumptions and evidence gaps`, and `Acceptance summary`. Keep the result a draft. Do not assign a durable change ID or claim approval unless a trusted deterministic tool or authorized reviewer has actually done so.
