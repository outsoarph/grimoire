# Yuno → Asta → Noelle → Yami in Codex, with Bell and Liebe

These opt-in profiles use Grimoire’s existing skills in a supervised session.

| Codex profile | Grimoire skill | Handoff |
| --- | --- | --- |
| Yuno (`agent01`) | `$grim-plan` | Issue, scoped plan, acceptance criteria, and prerequisite gaps |
| Asta (`agent02`) | `$grim-implement` | Exact evaluated change, changed paths, checks, and blockers |
| Noelle (`agent03`) | `$grim-verify` | Criterion-by-criterion results and evidence tied to the evaluated change |
| Yami (`agent04`) | `$grim-review` | Findings by severity and a recommendation for human review |
| Bell (`agent05`, Sylph) | `$grim-clarify` | Evidence-based clarification options, explicitly ratified answers, and remaining blockers |
| Liebe (`agent06`) | Selected trusted planning and readiness skills | Evidence, draft plan/task handoff, authority gaps and recovery steps for the human and Asta |

From the Grimoire source checkout, install the six profiles and the skills
into your target project. Grimoire-owned four- or five-profile installations
can be safely upgraded without replacing local edits or unrelated consumer
files. A pre-existing unowned `agent06.toml` blocks the upgrade; reconcile
it explicitly before retrying.
The four-profile entry in the hash-bound foundation command registry is the
reviewed historical baseline; this example documents the expanded bundle.

```sh
node packages/cli/bin/grim-install-agents.ts --repo /path/to/project
node packages/cli/bin/grim-install-skills.ts --repo /path/to/project
```

The profiles are installed to `.codex/agents`. Use `--dry-run` to preview the
install. Existing unowned profiles and local edits block writes. Start a new
trusted Codex session in the target project after installing.
[Getting started](../../docs/getting-started.md)

## Bell: supervised clarification foundation

Bell is a manually selected clarification profile, not an implementation
agent. In a trusted Codex host that supports profile selection, a human can
request Bell for unresolved questions (illustrative host prompt):

```text
Use agent05 (Bell — Sylph) with the project's trusted $grim-clarify skill.
Review the identified questions.md and relevant approved source evidence.
Present decision options, trade-offs, a recommendation, and the complete
proposed owner answer. Wait for explicit human ratification.
Return the decision and remaining blockers for Yuno's review.
```

If the host does not support the selection or interactive controls, report
the limitation and use an equivalent explicit text interaction where
supported. Ratification does not authorize repository writes or
implementation. Preserve question IDs, prior decisions and evidence; only
persist an answer with separate modification authorization. Return unresolved
material questions as blockers. This foundation does not add an automated
Yuno-to-Bell handoff, a new skill or command, or any runtime adapter capability.
Host recognition, invocation and supervised workflow acceptance still require
separately authorized verification.

## Liebe: supervised multi-skill readiness foundation

**LIEBE-PR01 — Option C: Governed Dynamic Skill Acquisition and Composition**
(owner-ratified).

Liebe shall operate as a multi-skilled, adaptive planning and execution-readiness
agent capable of discovering, acquiring, selecting and composing approved skills
according to the current objective, repository context and reported blockers.

Liebe shall assist humans in resolving material decisions and assist Asta in
satisfying execution prerequisites without bypassing governance, assuming
approval, or expanding execution authority.

Skill acquisition shall be governed, versioned, traceable and independently
distinguishable from skill invocation and execution authorization.

LIEBE-M01 implements only the opt-in profile and its safe bundled installation.
Within a supervised host, Liebe may select and compose
multiple trusted available skills according to the blockers and independently
authorized scope; it is not a skill installer, capability resolver, runtime
dispatcher or implementation agent.

| Readiness work | Existing skills |
| --- | --- |
| Repository evidence and unknowns | `$grim-explore` |
| Missing proposal/change identity prerequisites | `$grim-propose` (trusted identity registration remains separate) |
| Outstanding material decisions | `$grim-clarify` (Bell's clarification role remains available via the human) |
| Requirement or design gaps | `$grim-specify`, `$grim-design` |
| Plan and canonical task graph | `$grim-plan`, `$grim-tasks` |
| Preliminary artifact/readiness review | `$grim-review` |

Select only the relevant skills in prerequisite order. Verify trusted
provenance, version or digest, availability, compatibility and authorization;
record selections, skips, evidence and missing capabilities. A missing or
unapproved skill is a blocker or acquisition proposal, not permission to fetch,
install, upgrade or invoke a dependency. This increment does not activate
upstream bindings; use the native skill method only when policy permits it,
including any required fallback authority. A draft remains a draft; decisions
and artifact writes need appropriate explicit human authorization. Do not
register or execute checks as part of this planning handoff.

A human can request Liebe before implementation or after a preflight failure
(illustrative host prompt):

```text
Use agent06 (Liebe) to prepare the complete change for Asta.
Here are the exact repository/change references and any preflight report: <paste>.
Identify unresolved decisions, missing inventory, canonical tasks, registered
check IDs and authorization. Select only trusted available planning skills.
Align change.json and the complete canonical tasks.json with the reviewed
specification, design, plan, dependency graph and registered checks.
Prepare a full-graph readiness handoff for --eligible mode if supported.
Do not implement, install skills or run checks. Ask for material decisions
and separately authorized planning-artifact writes when necessary.
End with a copy-ready next-step incantation or owner action, not automatic dispatch.
```

An illustrative blocked case is a revised plan with proposed tasks but no
canonical task graph, task selector, registered checks or matching approval.
Liebe first identifies which unresolved decisions and inventory gaps block
requirements and planning. It then prepares scope-linked task candidates and
maps acceptance to evidence, using registered checks only, and reports missing
authority. Reviewable drafts are not readiness evidence or approval. Preserve
already ratified decisions and valid prior work.

The returned handoff includes the exact repository, change/revision, pinned
base and verified approval digest (if available), requirement and acceptance
references, exact full task graph and proposed selector, eligibility and
dependencies, allowed paths, registered check IDs, decision/inventory/verification status, approval
and execution bounds, skill provenance and evidence, blockers and owner
actions. Mark unknowns and stale or missing controls explicitly. Continue only
through the human: clarify via Bell when useful, review planning with Yuno,
and give Asta a handoff only for independent `grim-implement` preflight.
Noelle and Yami retain their verification and review roles.

### Human-mediated incantation and handoff

Liebe returns a next-step prompt or owner action with every readiness report:

| Status | Next step |
| --- | --- |
| BLOCKED | Copy-ready Bell clarification or Yuno planning prompt when relevant; otherwise the exact owner action to resolve a missing control. |
| AWAITING-AUTHORIZATION | Request review/authorization of the exact validated graph, revision, digest and task-specific bounds; no runnable implementation incantation. |
| READY-FOR-PREFLIGHT | Copy-ready Asta incantation and exact handoff when the chosen selector, agent/host compatibility and authority are evidenced. |

For an authorized, compatible full-graph handoff, the illustrative prompt is:

```text
Use agent02 (Asta) with $grim-implement --change <verified-change-id> --eligible.
Here is Liebe's validated graph, exact revision, digest, pinned base,
registered checks, eligible tasks, blockers and execution bounds: <paste>.
Revalidate all required controls before writing. Process eligible tasks
serially; re-evaluate dependencies and fresh task-specific authority each
time. Stop at unmet gates or limits. Do not infer approval from this prompt.
```

Liebe must replace placeholders with verified references; use a friendly
change alias only if its mapping is trusted. If a selector is unsupported by
the agent or host, report the mismatch and request an authorized remedy.
Asta supports both explicitly authorized single-task and eligible-task
selectors. If an older installed profile or host cannot support the requested
mode, report the incompatibility; do not bypass it by changing the invocation
route. Do not silently switch selectors, promise that every graph task is
eligible, or autonomously summon another agent. This is a human-mediated
prompt contract, not a new execution mechanism.

In eligible-task mode, Asta independently validates the canonical graph and
all preflight controls, selects the lexically smallest in-scope pending task
with satisfied prerequisites, and processes tasks serially with fresh
task-specific authority. Recompute after each handoff, exclude attempted IDs
and stop at unsatisfied gates, failed checks, drift or exhausted bounds.
Asta's own report cannot satisfy independent acceptance. The existing
grim-implement skill remains authoritative for execution and evidence;
this profile change does not enable resume or activate a runtime.

This profile is a supervised set of instructions, not enforcement or proof of
live multi-skill composition. The installer regression exercises disposable
fixtures only; actual host recognition and invocation, acquisition of new
capabilities, and real end-to-end recovery need separate authorization and
verification. Native host support for profile/skill selection is not assumed.
If absent, report the limitation; do not silently substitute a runtime.

## Run the handoff

Ask Codex to use Yuno:

```text
Use agent01 (Yuno) to plan <issue URL>.
Give Asta the change ID, task ID, pinned base, acceptance criteria, allowed
paths, and verification checks. List any missing prerequisites.
```

Once the task is approved and the isolated session is ready, ask Codex to use Asta in single-task mode:

```text
Use agent02 (Asta) with $grim-implement --change <change ID> --task <task ID>.
Here is Yuno’s handoff: <paste handoff>.
Validate the task’s approval and execution bounds before changing files.
Report the result and evidence for each acceptance criterion.
```

For an approved full graph, use Liebe's READY-FOR-PREFLIGHT eligible-mode
incantation above instead. Select exactly one mode; both require independent
preflight and task-specific authority.

Ask Noelle to verify the exact result from Asta:

```text
Use agent03 (Noelle) with $grim-verify.
Here are Yuno’s handoff, Asta’s report, and the approved task artifacts: <paste or link>.
Confirm the pinned base, approved digest, and evaluated ref or diff identity.
Run the authorized registered checks. Report pass, fail, or blocked per
criterion with evidence and any unchecked edge cases.
```

Give Yami the same change reference and Noelle’s evidence:

```text
Use agent04 (Yami) with $grim-review.
Here are the approved scope, exact diff, Asta’s report, and Noelle’s verification: <link>.
Look for regressions, scope creep, maintainability issues, and evidence gaps.
Return findings by severity and a recommendation for human review.
```

Each handoff carries blockers forward. Approval and merge stay with authorized
humans. The profiles rely on the host’s Codex features. Grimoire’s Codex adapter
is outside this example.

## Mission #4 example

[Repo Rescue issue #4](https://github.com/varshiga-cmyk/repo-rescue/issues/4)
asks to discard unwanted uncommitted edits in `notes.txt`. Yuno’s draft scopes
the task to those edits and specifies an empty `git status --short` as evidence.
The issue alone supplies no approved Grimoire task. In that case Asta stops
before editing, Noelle records verification as blocked, and Yami records the
missing approval and implementation evidence.

A separate rehearsal in disposable Repo Rescue checkouts exercises the Git
behavior. Seed an unstaged edit in `notes.txt`, capture the staged and unstaged
diffs, and apply `git restore --worktree -- notes.txt` only to the fixture.
Compare the before and after evidence for the last two handoffs.

| Fixture | Noelle’s verification | Yami’s scope review |
| --- | --- | --- |
| Only the unwanted edit | Pass when `git status --short` exits successfully with no output | Check that `notes.txt` matches its original contents |
| Unwanted edit plus unrelated staged and unstaged work | Fail the clean-status criterion while unrelated work remains | Check that both unrelated diffs are byte-for-byte unchanged and report the open criterion |

The rehearsal exercises the Git steps and evidence expectations. Live Codex
profile execution requires its own smoke test.
