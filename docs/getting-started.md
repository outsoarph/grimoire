# Getting started with the Grimoire MVP

These instructions describe the repository's current v0.1.0-draft MVP. There is no tagged release or published npm package yet, so use a source checkout. The MVP provides local scaffolding, diagnostics, project skills, and a validated archive utility. It does not provide an available Codex runtime or autonomous task execution; see [release readiness](release-readiness.md).

## Requirements

- A Grimoire source checkout.
- Node.js **24.24.0**. The package runs TypeScript source with Node's type stripping; no separate build step is required.
- Git for normal project development. Initialization and skill installation do not call a provider or run an agent.

Clone the repository if you do not already have a checkout:

```sh
git clone https://github.com/outsoarph/grimoire.git
cd grimoire
```

The package is private and is not published to npm. Do not add it as a registry dependency. You can select the required Node version with `nvm`:

```sh
nvm install 24.24.0
nvm use 24.24.0
node --version
```

From the Grimoire checkout, the CLI entry points can be run directly with Node. No `npm install` is required for the current source package.

## Initialize a project

Choose `brownfield` for an existing codebase and `greenfield` for a new project. Preview first, especially if the project already has local changes:

```sh
node packages/cli/bin/grim-init.ts \
  --repo /absolute/path/to/project \
  --mode brownfield \
  --dry-run \
  --json
```

If the preview is correct, run it without `--dry-run`:

```sh
node packages/cli/bin/grim-init.ts \
  --repo /absolute/path/to/project \
  --mode brownfield \
  --json
```

On a new project, initialization creates `.grimoire/config.json`, `.grimoire/specs/`, `.grimoire/changes/`, and `.github/labels.json` when they are missing. It preserves existing project files and refuses conflicting Grimoire config or label data. Brownfield mode creates a starting workspace; it does not automatically inventory or change the existing application.

## Install the project skills

Preview the skill installation:

```sh
node packages/cli/bin/grim-install-skills.ts \
  --repo /absolute/path/to/project \
  --dry-run \
  --json
```

Then install them by removing `--dry-run`:

```sh
node packages/cli/bin/grim-install-skills.ts \
  --repo /absolute/path/to/project \
  --json
```

The installer puts the `grim-*` skills under `.agents/skills/` and records their hashes in `.agents/skills/.grimoire-manifest.json`. It refuses unowned collisions and local edits to managed skills. If the project ignores `.agents/`, the skills remain available locally but are not included in Git changes.

## Start a change

Open the project in an agent client that discovers `.agents/skills/`. Begin with `/grim-explore` and ask for a read-only map of the existing application, its tests, and unknowns. Then use the skills to draft and review a change:

```text
/grim-explore
Map this project and its current behavior. Identify important files, test commands,
architecture, and unknowns. Do not edit files yet; treat existing local changes as user-owned.
```

For a concrete feature, continue with `/grim-propose`, `/grim-specify`, `/grim-design`, `/grim-plan`, and `/grim-tasks`. Review the resulting requirements, scope, dependencies, and acceptance criteria before implementation. Use `/grim-review` and `/grim-verify` to structure review and verification. These are agent skills that guide work; they are not standalone CLI commands and do not grant approval.

The deterministic local commands available in this MVP are:

| Command | Use |
|---|---|
| `grim-init` | Initialize greenfield or brownfield project metadata |
| `grim-install-skills` | Install or safely update the project skills |
| `grim-install-agents` | Install or safely update the optional [Codex profiles](../examples/codex-handoff/README.md) |
| `grim-status` | Report project configuration and known readiness blockers |
| `grim-doctor` | Check local dependencies and configuration without contacting providers |
| `grim-archive` | Preview or apply an archive request after accepted evidence is available and local acceptance is explicitly confirmed |

Run status and diagnostics with:

```sh
node packages/cli/bin/grim-status.ts --repo /absolute/path/to/project --json
node packages/cli/bin/grim-doctor.ts --repo /absolute/path/to/project --json
```

An initialized project may still report `draft` readiness. The MVP does not implement the full change loading and approval workflow exposed in the target specification. Do not treat project initialization or installed skills as approval to execute a task.

## Limits of the MVP

- The Codex runtime adapter is unavailable. `runtime-smoke` reports `not-run`; real Codex compatibility has not been established.
- Skills can guide a compatible agent client, but Grimoire cannot launch or supervise that client as a bounded runtime.
- GitHub issue publishing, task dispatch, background workers, and automatic execution are not available.
- `grim-archive` requires a valid request, accepted evidence, and an explicit local confirmation. It does not replace human review or Git integration.
- The package remains private and draft. No release tag or package publication is available.

See the [technical specification](03-technical-specification.md) for target contracts and [release-readiness record](release-readiness.md) for the evidence and gates that remain open.
