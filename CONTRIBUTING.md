# Contributing to Grimoire

Grimoire welcomes contributions to specifications, documentation, tests and implementation. We are at the public design stage: proposed contracts are open for discussion; implementation starts only after a maintainer approves the relevant scope and baseline.

## Workflow

1. Read the [constitution](CONSTITUTION.md), [architecture](docs/02-architecture.md), [technical specification](docs/03-technical-specification.md), and [roadmap](docs/07-roadmap.md).
2. Open a GitHub issue describing the problem, expected outcome, reproduction or acceptance criteria, and relevant requirement IDs. Do not include secrets, personal data, real customer code or undisclosed vulnerabilities.
3. For significant behavior changes, propose a spec delta, design and task graph. Keep canonical requirements in Git; issues provide discussion and status. Wait for maintainer agreement on scope before implementation.
4. Work on a topic branch or isolated worktree. Keep the change narrow, preserve unrelated behavior, and include tests or a documented reason why a check is not applicable.
5. Open a pull request describing the approved change, requirement/task IDs, test evidence tied to the evaluated commit, risks and known limitations. Separate verified results from assumptions. Disclose material AI-assisted work and review all generated output yourself.
6. Address review feedback. Maintainers decide acceptance and merge; a model, issue label, or automated pass cannot grant human approval. Reconcile living specs and archive accepted changes in the integration change.

## Standards

- Grimoire-owned public executable and skill names use lowercase `grim-<verb>`.
- Keep deterministic core logic independent of runtime and tracker adapters.
- Add regression cases for behavior changes and negative tests for policy gates.
- Omitting a required check or broadening scope must be explicitly reviewed.
- Do not submit third-party source, templates, images or other assets without identifying origin, pinned version, license and required attribution. Contributions must be original or properly licensed; see [THIRD_PARTY.md](THIRD_PARTY.md).
- Submit only material you have the right to contribute under the repository's [Apache-2.0 license](LICENSE). Identify any separately licensed third-party material before submission.

At this stage there is no implemented CLI or package release, so installation and CI instructions will be added alongside verified tooling. Documentation feedback and specification PRs are useful now.

Follow the [code of conduct](CODE_OF_CONDUCT.md). For vulnerability disclosure, see [SECURITY.md](SECURITY.md).
