# 02 — System architecture

**Status:** Proposed design; implementation pending. Decisions may be revised through ADRs.

## Architectural style

A modular monorepo with deterministic filesystem/domain core and composable agent skills, runtime and work-tracker adapters. Begin as a local CLI and skill distribution rather than a distributed service. Add durable orchestration only when integration reliability and demand justify it. The core must work offline with no tracker or model for deterministic operations.

**Proposed amendment:** [ADR-0004](decisions/ADR-0004-skill-composition.md) describes opt-in, pinned upstream capability bindings behind Grimoire skill contracts. Existing standalone skills and deterministic operations remain offline-capable; the resolver and adapter are not implemented by this documentation.

## Domain vocabulary and boundaries

Use engineering terms in APIs, schemas, logs and policy. The following aliases may appear in friendly command help or docs; no need to reproduce third-party fictional characters/art, franchise assets or levels.

| Concept | Themed alias | Responsibility |
|---|---|---|
| Policy / constitution | Magic Laws | Normative project rules |
| Living specification | Grimoire | Current verified system contract |
| Skill | Spell | Composable procedure with declared input/output |
| Context / budget | Mana | Explicit working context, time/token/cost caps |
| Individual agent | Mage | Runtime worker identity |
| Authorized worker | Knight | An agent admitted to a scoped mission |
| Worker group | Squad | Specialized cooperating workers |
| Task / mission | Mission | Dependency-aware approved unit of work |
| Workflow | Magic Circle | Ordered steps and gates |
| Verification | Magic Trial | Test and review evidence |
| Orchestrator | Captain | Scheduling, claim and recovery |
| Human approver | Human authority | Final product and release decisions |

## System components

```mermaid
flowchart TD
  P[Human / planning interface] --> I[Intent / Issues]
  I --> C[Grimoire CLI & skills]
  C --> D[Deterministic specification core]
  D <--> G[(Git-native artifacts)]
  D --> V[Validation and policy engine]
  V --> A{Approved?}
  A -- No --> P
  A -- Yes --> W[Work-provider adapter]
  W <--> T[(GitHub Issues or local queue)]
  A -- Yes --> R[Runtime adapter]
  T --> O[Optional orchestrator v0.3]
  O --> R
  R --> E[Isolated execution workspace]
  E --> Q[Verification and evidence]
  Q --> PR[Reviewable branch / draft PR]
  PR --> H[Human acceptance + protected merge]
  H --> S[Reconcile and archive]
  S --> G
```

| Component | Interface/dependency | Role |
|---|---|---|
| CLI | grim-* binaries | Parse inputs, select operation, dry-run and invoke deterministic services or adapter. |
| Core | Typed domain services | Spec inventory, change manifest, graph checks, digest, transitions, validation and archive plan. No remote transport dependencies. |
| Skills | SKILL.md + supporting prompt templates | Inquiry, reasoning, drafting, review and code execution guidance. Never sole security gate. |
| Policy | Rule evaluator + CI hooks | Validate schemas, approvals, allowed scope, risk and required checks. |
| Git | Git adapter | Detect base, working tree, commit/ref, branch isolation, diff and archive changes. |
| Work provider | Local / GitHub | Intake, issue mapping, status snapshots and dependencies. No authority over requirements. |
| Runtime | Interactive / Codex adapter | Run bounded mission, report run status and evidence; explicit capabilities. |
| Verification | Check registry / results | Structured evidence, test command exit/status, requirement mappings, redact output. |
| Orchestrator (v0.3) | Durable queue + lease repository | Dependency-aware scheduling, retry, cancellation, recovery, idempotency and audit. |
| Presentation | Terminal + JSON | Human and machine output; optional later dashboard consumes API, not new authority. |

## Source of truth

| Data | Canonical location | Notes |
|---|---|---|
| Constitution, standards, architecture decisions | Git | Ratified/reviewed via PR. |
| Living requirements | `.grimoire/specs/` | Current verified main-branch behavior; baseline coverage explicitly documented. |
| Proposed requirements, plans and task graph | `.grimoire/changes/<change-id>/` | Versioned and reviewed before dispatch. |
| Task identity and dependency definitions | `tasks.json` in change | `tasks.md` is generated human-readable view; never independently edit. |
| Intake/discussion, assignment and work status | Local state in local mode; configured tracker in integrated mode | Tracker content links to canonical definition. |
| Approval authority in team mode | Protected Git provider PR/commit and reviewer checks | Local approval record only supports local development. |
| Run state, leases, attempts | Local ephemeral state in MVP; durable run DB in v0.3 | Remote issue labels are not locks. |
| Verification | Evidence manifest/Git references + CI artifacts | Secret-redacted; evidence tied to evaluated code commit. |
| Implementation | Git commits | Agents use isolated working copies. |

## Framework source tree (proposed)

```text
outsoarph/grimoire/
├── README.md
├── AGENTS.md
├── CONSTITUTION.md
├── docs/
│   ├── specs/                  # Framework's own requirements/contract docs
│   └── decisions/              # ADRs
├── schemas/                    # Versioned JSON schemas
├── packages/
│   ├── core/                   # domain, policies, validation, artifact I/O
│   ├── cli/                    # bin wrappers, formatters
│   ├── git/                    # Git workspace adapter
│   ├── runtime-codex/          # Codex capability adapter
│   ├── tracker-local/
│   ├── tracker-github/
│   └── orchestrator/           # later, optional
├── skills/
│   └── grim-<verb>/SKILL.md
├── templates/                  # consumer project templates
├── fixtures/                   # contract and E2E benchmark data
├── tests/
└── .github/workflows/          # CI, release, contract validation
```

Initial implementation may collapse package boundaries into modules to keep the MVP small; public contracts and dependency direction are what matter. Framework development itself follows Grimoire-style artifacts.

## Consumer repository layout

```text
consumer/
├── AGENTS.md
├── .github/
│   └── labels.json          # Grimoire label catalog with repository overrides
├── .agents/skills/grim-*/SKILL.md  # target runtime skill layout if supported
├── .grimoire/
│   ├── config.json
│   ├── constitution.md
│   ├── standards/
│   ├── decisions/
│   ├── domain/glossary.md
│   ├── specs/<capability>/spec.md
│   ├── changes/
│   │   ├── <change-id>/
│   │   │   ├── change.json
│   │   │   ├── proposal.md
│   │   │   ├── specs/<capability>/delta.md
│   │   │   ├── design.md
│   │   │   ├── plan.md
│   │   │   ├── tasks.json
│   │   │   ├── tasks.md
│   │   │   └── review.md         # optional redacted review summary
│   │   └── archive/<change-id>/
│   ├── templates/
│   └── .state/                   # ignored; never secrets
├── app/ or src/
└── tests/
```

The chosen convention is JSON for deterministic manifest/config/task records and Markdown for human reasoning. Machine-generated views are derived, checked for staleness, and can be regenerated. Do not confuse framework source package layout with installed consumer artifact layout.

## Technology choice (proposed, subject to spike)

- TypeScript/Node.js, ESM and strict type checking; choose the minimum supported Node version after publishing/tooling spike (candidate >=22).
- npm distribution with separate executable wrappers per grim-verb; no required global third-party framework install. Candidate package name `@outsoarph/grimoire` subject to registry availability.
- JSON Schema (2020-12), versioned schemas, runtime validation; Markdown grammar for capability requirements and deltas.
- Git CLI via argv-based subprocess execution, reject unsafe path/ref input; no shell interpolation of untrusted strings.
- Provider interfaces and capability negotiation; local tracker no network; Codex first runtime adapter; GitHub first external tracker.
- SQLite for durable single-controller state only when needed; use PostgreSQL or another transactional queue store when multi-controller coordination is justified. Not a mandatory MVP DB.
- Unit, fixture, contract, integration and golden E2E tests; platform matrix Linux/macOS plus Windows compatibility evaluated separately.
- No direct Laravel dependency in the framework. Laravel/WordPress/SaaS-specific standards and templates are optional presets.

## Dependency direction and deployment

CLI → application services → domain contracts/core. Adapters implement ports and depend inward. Skills describe procedures but may call only approved CLI or runtime tools. Core validates all untrusted model outputs before updating state. Local execution uses the developer's Git workspace and a disposable worktree. Cloud execution uses a clean checkout of an approved commit and least-privilege identity. Optional controller is deployed separately from consumer projects and is never implicitly granted production credentials.

External planning tools may contain planning knowledge; they are not an execution state store or privileged runtime. GitHub tracks assignments and PRs. A preview environment is optional infrastructure, isolated from production data and secrets.
