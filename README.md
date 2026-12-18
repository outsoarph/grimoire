# Grimoire

**Spec-driven. Agent-powered. Human-governed.**

An open-source, Git-native Agentic Software Engineering Framework (ASEF) for turning product intent into approved specifications, dependency-aware engineering work, verified changes, and human-reviewed integration.

Grimoire is being built in public by [Outsoar PH](https://github.com/outsoarph). The first milestone is a local-first deterministic core; integrations and orchestration follow only after their prerequisites are verified.

> **Project status:** v0.1.0-draft · initial public specification baseline. This is a design and contract repository, not a released or installable framework. Requirements, schemas and ADRs remain proposed until maintainer ratification; publication is not authorization to execute agents.

## What Grimoire aims to provide

- **Spec-driven development:** Git-native living specifications, change deltas and stable requirements.
- **Agentic engineering:** dependency-aware tasks and bounded, isolated runtime missions.
- **Human governance:** approved scope and immutable evidence, independent verification, and human-controlled integration.
- **Portable tooling:** all Grimoire-owned commands and skills use the `grim-<verb>` convention; Codex and GitHub are proposed first adapters, not core dependencies.

## Project documentation

| Document | Purpose |
|---|---|
| [Product charter](docs/01-product-charter.md) | Vision, users, release scope and non-goals |
| [Constitution](CONSTITUTION.md) | Engineering laws and governance (v0.1.0 effective on ratification merge) |
| [Architecture](docs/02-architecture.md) | Components, boundaries and repository structure |
| [Technical specification](docs/03-technical-specification.md) | Normative target requirements, acceptance criteria and contracts |
| [Command registry](docs/04-command-registry.md) | Proposed CLI and skill naming and behavior |
| [Workflows](docs/05-workflows.md) | Greenfield, brownfield, review and integration |
| [Security and governance](docs/06-security-governance.md) | Threat model and enforcement requirements |
| [Repository governance](docs/repository-governance.md) | Verified GitHub protection and security settings |
| [Roadmap](docs/07-roadmap.md) | Release milestones and verification gates |
| [Architecture decisions](docs/decisions/ADR-0001-baseline.md) | Proposed decisions and open questions |
| [Reference audit](docs/08-reference-frameworks.md) | Static design research and provenance |
| [Build in public](docs/09-build-in-public.md) | Public contribution and disclosure boundaries |

Explore the draft [schemas](schemas/README.md), [synthetic examples](examples/README.md), and [foundation proposal](docs/bootstrap/001-foundation/proposal.md). See [the initial validation record](VALIDATION.md) for checks actually performed. The constitution takes effect through its owner-reviewed ratification PR. The relevant technical decisions and foundation scope still require review and approval before implementation; no commands or runtime compatibility are claimed yet.

## Get involved

Start with [CONTRIBUTING.md](CONTRIBUTING.md), the [code of conduct](CODE_OF_CONDUCT.md), and the public [issue tracker](https://github.com/outsoarph/grimoire/issues). For vulnerabilities, read the [security policy](SECURITY.md) instead of opening a public issue.

Licensed under [Apache-2.0](LICENSE). See [third-party provenance](THIRD_PARTY.md). Project and organization names are not licensed as trademarks by the Apache license.
