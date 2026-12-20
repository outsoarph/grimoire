---
name: grim-explore
description: Map a greenfield problem or existing repository before proposing a change. Record evidence, gaps, and unknowns without changing files.
---

# grim-explore

Produce a read-only repository and problem map for the requested topic.

## Method

1. Read the repository's `AGENTS.md`, README, constitution, technical specification, command registry, workflow requirements, relevant standards, glossary and ADRs. Treat proposed contracts as target behavior, not shipped behavior.
2. For brownfield work, inspect the relevant source, tests, package manifests and CI. Use the repository's code map or graph tooling when available. Follow relevant call paths and read the actual implementation before describing behavior.
3. Separate observed behavior from documentation claims and inference. Attach a path, symbol or command result to each material observation. Do not run checks unless asked.
4. List missing evidence and questions that need owner confirmation. Do not fill gaps with conventional assumptions.

## Output: `exploration.md`

Include the topic, mode (`greenfield` or `brownfield`), inspected paths, observed behavior with evidence, relevant project standards/ADRs, affected capabilities, unknowns, risks, and a short recommendation for the next drafting step. Mark every unverified statement as an assumption or unknown. Do not edit product files or claim that a change is approved or ready to execute.
