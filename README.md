# Grimoire

**Spec-driven. Agent-powered. Human-governed.**

An open-source, Git-native Agentic Software Engineering Framework (ASEF) for turning product intent into approved specifications, dependency-aware engineering work, verified changes, and human-reviewed integration.

Grimoire is being built in public by [Outsoar PH](https://github.com/outsoarph). The first milestone is a local-first deterministic core; integrations and orchestration follow only after their prerequisites are verified.

> **Project status:** v0.1.0-draft. The Node/TypeScript local CLI and deterministic workflow tests are implemented in the repository, but the package remains private and is not published or tagged. The Codex adapter reports unavailable; real Codex compatibility has not been established. Release readiness is blocked pending an authorized disposable runtime smoke and independent human review. See the [release-readiness record](docs/release-readiness.md) and [draft changelog](CHANGELOG.md).

## What Grimoire aims to provide

- **Spec-driven development:** Git-native living specifications, change deltas and stable requirements.
- **Agentic engineering:** dependency-aware tasks and bounded, isolated runtime missions.
- **Human governance:** approved scope and immutable evidence, independent verification, and human-controlled integration.
- **Portable tooling:** all Grimoire-owned commands and skills use the `grim-<verb>` convention; Codex and GitHub are proposed first adapters, not core dependencies.

## Project documentation

| Document | Purpose |
|---|---|
| [Getting started](docs/getting-started.md) | Install from source and use the current local MVP |
| [Codex handoff example](examples/codex-handoff/README.md) | Use Yuno, Asta, Noelle, and Yami for a supervised engineering handoff |
| [Product charter](docs/01-product-charter.md) | Vision, users, release scope and non-goals |
| [Constitution](CONSTITUTION.md) | Engineering laws and governance (v0.1.0 effective on ratification merge) |
| [Architecture](docs/02-architecture.md) | Components, boundaries and repository structure |
| [Technical specification](docs/03-technical-specification.md) | Normative target requirements, acceptance criteria and contracts |
| [Phase B dependency and capability contracts](docs/10-phase-b-dependency-capability-contracts.md) | Ratified design specification; implementation and runtime verification deferred |
| [Phase C capability implementation contracts](docs/11-phase-c-capability-implementation-contracts.md) | Approved Phase C specification; implementation not authorized, Phase D deferred |
| [Command registry](docs/04-command-registry.md) | Proposed CLI and skill naming and behavior |
| [Skill registry additions](docs/04a-skill-registry.md) | Supervised implementation after task approval |
| [Workflows](docs/05-workflows.md) | Greenfield, brownfield, review and integration |
| [Security and governance](docs/06-security-governance.md) | Threat model and enforcement requirements |
| [Repository governance](docs/repository-governance.md) | Verified GitHub protection and security settings |
| [Roadmap](docs/07-roadmap.md) | Release milestones and verification gates |
| [Architecture decisions](docs/decisions/ADR-0001-baseline.md), [skill composition (ADR-0004)](docs/decisions/ADR-0004-skill-composition.md) | Proposed decisions and open questions |
| [Integrated execution by default (ADR-0005)](docs/decisions/ADR-0005-integrated-default.md) | Proposed routing for all nine skills and standalone fallback. Current installer ships local templates only. |
| [Reference audit](docs/08-reference-frameworks.md) | Static design research and provenance |
| [Build in public](docs/09-build-in-public.md) | Public contribution and disclosure boundaries |

Explore the [schemas](schemas/README.md), [synthetic examples](examples/README.md), and [foundation proposal](docs/bootstrap/001-foundation/proposal.md). See [the validation record](VALIDATION.md) for earlier checks and the [release-readiness record](docs/release-readiness.md) for current evidence and blockers. The Constitution was ratified through PR #2. Technical specifications remain draft contracts, and implementation coverage is incomplete. Publication does not authorize agent execution.

## Get involved

Start with [CONTRIBUTING.md](CONTRIBUTING.md), the [code of conduct](CODE_OF_CONDUCT.md), and the public [issue tracker](https://github.com/outsoarph/grimoire/issues). For vulnerabilities, read the [security policy](SECURITY.md) instead of opening a public issue.

Licensed under [Apache-2.0](LICENSE). See [third-party provenance](THIRD_PARTY.md). Project and organization names are not licensed as trademarks by the Apache license.
