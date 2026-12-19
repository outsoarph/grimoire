---
name: grim-tasks
description: Draft a dependency-aware task graph from scoped requirements, acceptance criteria, and reviewed check IDs.
---

# grim-tasks

Create the canonical task graph for an already specified change.

## Method

1. Read the proposal, deltas, design, plan, task schema and check registry. Do not copy definitions into a separate tracker as a second source of truth.
2. Assign stable task IDs that are unique within the change. Every task names its objective, requirement IDs, dependencies, write paths, risk, registered checks and acceptance evidence.
3. Ensure each dependency and requirement exists. Keep graph edges prerequisite-first; avoid cycles, self-dependencies and unordered overlapping write scopes.
4. Prefer small vertical slices with observable acceptance. Give manual decisions and automated checks distinct evidence types.
5. Produce a generated Markdown review view only when a trusted generator exists. Never hand-edit the view as canonical state.

## Output

Draft `tasks.json` that conforms exactly to the repository's task-graph schema, plus a validation findings list. Do not embed shell command text in tasks. Do not dispatch work, claim readiness, or treat task status as approval.
