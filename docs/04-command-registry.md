# 04 — Public command and skill registry

**Status:** proposed contract. None of these commands is implemented by this document.

## Naming convention

All Grimoire-owned public actions use lowercase kebab-case `grim-<verb>`. Publish separate executable entry points (not `grimoire <verb>`). Agent SKILL.md identifiers match the same names; runtime-native invocation may be `$grim-propose`, `/grim-propose`, or another supported skill syntax. Those prefixes are host syntax, not different Grimoire names. External tools remain native; package manager install commands are not Grimoire-owned commands.

D = deterministic CLI operation; S = composable agent skill; H = hybrid (skill + validated core); R = runtime/provider action. Not every S-only procedure must be an executable in MVP; if exposed to terminal user, provide matching grim-* adapter/wrapper or explicit instruction to invoke skill, not a competing name. State-changing commands validate and produce a receipt. A wrapper must never impersonate a long-running service.

## Registry

| Command | Type | Release | Purpose / input | Output and gate |
|---|---|---:|---|---|
| grim-init | D | 0.1 | --mode greenfield/brownfield | consumer scaffold; protect existing files, dry-run |
| grim-install-skills | D | 0.1 | --repo, --target optional | install or safely upgrade bundled `grim-*` skills into `.agents/skills` by default; record package version and SHA-256 per skill; refuse unowned collisions or local edits; preserve non-owned files |
| grim-install-agents | D | 0.1 | --repo, --target optional, --dry-run | install or safely upgrade the four bundled Codex profiles in `.codex/agents`; track ownership and exact file hashes |
| grim-doctor | D | 0.1 | configuration + runtime checks | actionable diagnostics, no required mutation |
| grim-status | D | 0.1 | --change optional | validated readiness, scopes and blockers |
| grim-constitution | H | 0.1 | create/revise proposed principles | constitution draft; human ratification |
| grim-explore | S | 0.1 | topic, --change optional | code/system map, evidence and unknowns; read-only investigation |
| grim-propose | H | 0.1 | --title, --kind, --risk | immutable change ID + proposal draft |
| grim-specify | H | 0.1 | --change | scenarios and capability deltas, traceable IDs |
| grim-clarify | S | 0.1 | --change | resolved questions/updated draft; no automatic material assumptions |
| grim-design | S | 0.1 | --change | architecture, contracts, migration and rollback |
| grim-plan | S | 0.1 | --change | implementation approach, checkpoints and verification strategy |
| grim-tasks | H | 0.1 | --change | canonical DAG + generated Markdown view |
| grim-analyze | D/H | 0.1 | --change | schema, graph, delta, scope, consistency and policy diagnostics |
| grim-approve | H | 0.1 | --change --gate spec/acceptance | approval intent/receipt only from authorized reviewer; stale digest fails |
| grim-reject | H | 0.1 | --change --gate spec/acceptance --reason | review disposition + blocker/revision reason; no silent cancel |
| grim-cast | H/R | 0.1 | --change --task optional | approved mission brief or bounded local runtime execution; isolated, no merge |
| grim-verify | H | 0.1 | --change --task optional --ref | independent test/diff evidence and criteria mapping |
| grim-review | S/H | 0.1 | --change --task optional --ref | structured findings, severity and evidence; never self-approve |
| grim-archive | D/H | 0.1 | --change, --request, --confirm-local-acceptance, --dry-run/--apply | preview/apply validated delta and archive plan; serializes local applies and recovers interrupted transactions; divergent destinations preserve the recovery journal and block; final reviewed Git integration required |
| grim-intake | R | 0.2 | --issue owner/repo#n | import intent into proposal draft; no auto-implementation |
| grim-publish | R | 0.2 | --change | approved graph → linked thin issues; idempotent dry-run first |
| grim-pick | R | 0.2 | --change --task | human-coordinated selection/assignment; check eligibility; not atomic cloud claim |
| grim-pr | R | 0.2 | --change --kind spec/implementation/integration | draft or review-ready PR + receipt; exact scope and authorization |
| grim-sync | R | 0.2 | --change | reconcile tracker status/links/commit and spec drift; no definition overwrite |
| grim-dispatch | R | 0.3 | --change --task / --eligible | enqueue approved mission, policy and budget checks |
| grim-queue | D/R | 0.3 | filter by repo/change/state | ready/blocked/running queue and leases |
| grim-worker | R | 0.3 | explicit controller identity | process one or scheduled tasks through authenticated lease API |
| grim-watch | D/R | 0.3 | --run | status and redacted events; read-only |
| grim-resume | R | 0.3 | --run | reconcile ended/paused attempt and request new allowed attempt |
| grim-stop | R | 0.3 | --run --reason | request cancellation, fence late results |
| grim-audit | D/R | 0.3 | --change / --run | approval, action and verification audit trail |
| grim-summon | H/R | later | --role --mission | runtime-specific authorized specialist agent |
| grim-squad | H/R | later | --change | plan specialist roles and task allocation |
| grim-learn | H | later | --change | propose reviewed lessons/standards/ADR updates; never widen authority |

## Shared flags and contract

- `--help`, `--json` (one machine-readable result), `--repo <path>`, where applicable `--change <id>`, `--task <id>`, `--ref <full-sha>`.
- `--dry-run` supports deterministic preview wherever operation writes or publishes: list writes/external effects, perform no mutations or agent execution. Skill-only speculative work may explicitly produce a draft but does not approve it.
- `grim-install-skills` accepts an optional project-relative `--target` (default `.agents/skills`). Its `.grimoire-manifest.json` records `schemaVersion`, manager, package version, and sorted skill names with SHA-256 hashes of exact `SKILL.md` bytes. An existing unowned skill, invalid manifest, local edit to a managed skill, or unsafe/symlinked destination blocks the operation before writes. Upgrade replaces only unchanged Grimoire-owned files; the installer never deletes consumer files. `--dry-run` lists planned directories and file actions without writing.
- The proposed upstream-first composition refinement (ADR-0005) changes no command name, flag, artifact schema or installer collision behavior. For managed skill upgrades, package precedence is limited to unchanged owned files; for delegated methodology, precedence is limited to reviewed, authorized contributions. No dependency activation is implied.
- `--non-interactive` forbids waiting for confirmation, returns blocked when missing decisions. Noninteractive is not a blanket approval.
- `--runtime <id>` selection must be configured and capability-checked; `--budget-seconds <n>` bounds started run. Never make a network/provider call on hidden fallback.
- Exit codes and envelope defined in technical specification. User-facing command receipt includes operation, exact scope, applied effects, warnings and next action. Commands operate from repo root or explicit path; reject path escapes.
- Constrain parseable identifiers and validate all user inputs. No arbitrary shell eval. Command execution and skill invocation are separate: skills reason and produce drafts; deterministic core validates, gates and mutates.
- Risk-tier profile may streamline artifacts (lightweight/specified/full) but cannot skip scope, acceptance, approval, verification or archive where required.

## Example flows (future command contracts)

### Greenfield foundation

```bash
grim-init --mode greenfield
grim-constitution
grim-propose --title "Bootstrap support portal intake" --kind feature --risk medium
grim-specify --change <change-id>
grim-design --change <change-id>
grim-plan --change <change-id>
grim-tasks --change <change-id>
grim-analyze --change <change-id>
```

Approval is a separate human decision, not a consequence of running analyze. Before running commands that mutate the repository, verify intended scope and permission.

### Brownfield issue → approved work (v0.2)

```bash
grim-init --mode brownfield
grim-explore
grim-intake --issue outsoarph/example#142
grim-specify --change <change-id>
grim-design --change <change-id>
grim-plan --change <change-id>
grim-tasks --change <change-id>
grim-analyze --change <change-id>
grim-pr --change <change-id> --kind spec
# Human reviews/merges approved spec PR under branch protection.
grim-approve --change <change-id> --gate spec
grim-publish --change <change-id> --dry-run
grim-publish --change <change-id>
grim-pick --change <change-id> --task T001
grim-cast --change <change-id> --task T001 --runtime codex
grim-verify --change <change-id> --task T001 --ref <tested-sha>
grim-review --change <change-id> --task T001 --ref <tested-sha>
grim-pr --change <change-id> --kind implementation
```

Human review and integration precede final archive. For a single task with accepted evidence, prepare archive alongside final implementation PR; for multiple tasks, use reviewed integration branch then final integration PR.

```bash
grim-archive --change <change-id> --request <request.json> --confirm-local-acceptance --dry-run
grim-archive --change <change-id> --request <request.json> --confirm-local-acceptance --apply
grim-pr --change <change-id> --kind integration
grim-sync --change <change-id>
```

### Overnight execution (v0.3)

```bash
grim-dispatch --change <change-id> --eligible --dry-run
grim-dispatch --change <change-id> --eligible
grim-queue
grim-watch --run <run-id>
```

Only the configured worker/controller processes approved missions. The above commands are proposed; real scheduling requires deployment, runtime authentication and worker configuration.

## Role and skills strategy

Specializations are task profiles, not distinct permanent autonomous entities: product analyst, specifier, architect, planner, engineer, test/review/security specialist, context librarian and orchestrator. A small task can use a single authorized agent; a complex project can use multiple reviewers or workers. Each worker gets only required context, a role, task and constraints. A reviewer cannot create its own approval. Reuse skills with explicit input/output contracts; avoid recursive uncontrolled skill chains.
