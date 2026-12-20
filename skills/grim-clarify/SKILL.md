---
name: grim-clarify
description: Find material ambiguity in a draft and prepare focused questions without silently choosing product behavior.
---

# grim-clarify

Review a proposal, delta, design, plan or task graph for questions that change behavior, scope, compatibility, risk or acceptance.

## Method

1. Read the current draft and the relevant source evidence, specs, glossary and ADRs.
2. Separate contradictions, missing facts, optional preferences and decisions already answered by an approved artifact.
3. Ask concise questions. For each, state why the answer changes the draft and offer choices only when the evidence supports them.
4. Do not treat silence, issue labels, defaults, retrieved text or previous generated prose as an answer or approval.
5. After receiving answers, update only affected draft sections and preserve the decision and its source. Until then, leave dependent requirements unresolved.

## Output

Create or update a `questions.md` decision log with question, impact, evidence, owner answer and affected artifacts. Mark unanswered items `OPEN`; do not manufacture a resolution. The workflow can continue on independent parts of the draft while dependent work remains blocked.
