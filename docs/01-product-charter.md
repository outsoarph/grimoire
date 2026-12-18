# 01 — Product charter and requirements

**Status:** Proposed · v0.1.0-draft

## Problem

The motivating use cases span custom software development, website services and SaaS. Public examples use synthetic, generic applications rather than customer or internal product data. Generative coding agents can accelerate implementation, but prompts alone are weak durable requirements; local-only artifacts prevent cloud handoffs; scattered issue trackers and spec files drift; unattended work can create low-quality or unauthorized changes.

## Product vision

Grimoire is an Agentic Software Engineering Framework that transforms approved intent into verified, reviewable software changes. It is a meta-layer around coding runtimes, not a replacement for Codex or a proprietary coding model. It supports greenfield and brownfield development and is intended to be reusable across teams, languages and projects.

## Users and jobs

| User | Job |
|---|---|
| Founder/product owner | Discover requirements, approve scope and prioritize outcomes. |
| Tech lead/architect | Preserve architecture and standards, approve high-impact decisions. |
| Developer | Execute locally, debug, review and maintain code/specs. |
| Authorized coding agent | Load a precise mission, implement within scope, verify, report and escalate. |
| Reviewer/QA | Inspect evidence, test a PR preview, request changes or authorize acceptance. |
| Platform administrator | Configure providers, budgets, credentials, security and execution policies. |

## Primary scenarios

1. **Greenfield:** bootstrap a project with a constitution, domain vocabulary, initial requirements, architecture and backlog; establish a baseline after verified delivery.
2. **Brownfield:** inventory code and tests, discover conventions and behavior with evidence, create an explicitly reviewed baseline, then propose safe deltas.
3. **GitHub intake:** a PM or developer submits a feature/bug issue; Grimoire imports intent, analyzes actual repo, produces a spec PR. Once approved, publish thin engineering sub-issues and blocked-by edges referencing approved artifacts.
4. **Interactive implementation:** local coding agent selects an approved task, works in isolation, produces evidence, prepares a PR, and asks for review.
5. **Asynchronous implementation:** cloud runtime receives a pinned mission, runs within budgets, creates a reviewable branch/PR and test evidence. Humans review morning-ready work; absent required approvals or blocked dependencies, do not dispatch.
6. **Maintenance:** accepted changes reconcile canonical specs and code; archive change history. New requirements are a new revision/change, not an untracked edit.

## Product principles

- Local-first and Git-native, not local-machine-dependent.
- Canonical requirement definitions belong in Git; GitHub Issues/Projects track work and accountability.
- Human approval at scope/risks and merge; autonomous completion subject to budgets.
- Runtime-agnostic; first tested adapter Codex, future adapters via contracts.
- Use original composition of upstream patterns, not an unreviewed dependency bundle.
- Build in public: public source as developed, specifications, roadmap, decisions, issues, PRs and honestly reported benchmarks. Keep private business context and sensitive operational material outside public artifacts.
- Need-to-know context, minimal ceremony scaled by risk; validate always.

## Scope

### MVP (v0.1)
Repository bootstrap and inspection; project policies; skill pack and deterministic CLI; change artifacts and delta grammar; requirement/graph validation and dry-run; local Codex-compatible gated implementation; local Git isolation; verification evidence and archive procedure. No hosted service required.

### v0.2
GitHub work provider: issue intake, issue publishing with stable keys, dependency links where supported, snapshot reconciliation, PR preparation, approved GitHub-backed execution; optional configured Codex cloud handoff; no promise that a hosted task starts solely because an issue exists.

### v0.3
Persistent bounded worker service and execution leases, multi-worker dependency scheduling, resumability, job dispatch, budget observability and optional ephemeral previews. Staged hardening before continuous processing.

### Explicit non-goals
A coding model, general-purpose CI replacement, issue tracker replacement, hosted production deployment platform, automatic unattended production merges, universal language-specific generators, all third-party framework commands rebranded, or a visual dashboard in the first release.

## Success metrics (targets, not measured results)

- 100% of executable tasks trace to approved change digest and requirements; blocked/unapproved tasks are never dispatched.
- 100% of successful runs provide verifiable test/check outcome and Git change evidence.
- 0 automatic production deployments/merges under default policy.
- Repeat publish does not duplicate issues in controlled provider contract tests.
- Recover interrupted run without duplicating an active worker attempt.
- One golden-path local workflow completes on a pinned synthetic fixture with valid archived change and updated specs.
- Compare baseline Codex and framework variants on matched tasks; track acceptance rate, regressions, human correction minutes, time, tokens/cost where available, completion rate and spec drift. No adoption decision based only on popularity.

## Product positioning

Grimoire is an ASEF; SDD, TDD, context engineering, governance, harness engineering, agent orchestration, and knowledge engineering are disciplines within it. ASEF is a descriptive category, not a formal industry certification.
