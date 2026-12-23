# Yuno → Asta → Noelle → Yami in Codex, with Bell

These opt-in profiles use Grimoire’s existing skills in a supervised session.

| Codex profile | Grimoire skill | Handoff |
| --- | --- | --- |
| Yuno (`agent01`) | `$grim-plan` | Issue, scoped plan, acceptance criteria, and prerequisite gaps |
| Asta (`agent02`) | `$grim-implement` | Exact evaluated change, changed paths, checks, and blockers |
| Noelle (`agent03`) | `$grim-verify` | Criterion-by-criterion results and evidence tied to the evaluated change |
| Yami (`agent04`) | `$grim-review` | Findings by severity and a recommendation for human review |
| Bell (`agent05`, Sylph) | `$grim-clarify` | Evidence-based clarification options, explicitly ratified answers, and remaining blockers |

From the Grimoire source checkout, install the five profiles and the skills
into your target project. A Grimoire-owned four-profile installation can be
safely upgraded without replacing local edits or unrelated consumer files.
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

## Run the handoff

Ask Codex to use Yuno:

```text
Use agent01 (Yuno) to plan <issue URL>.
Give Asta the change ID, task ID, pinned base, acceptance criteria, allowed
paths, and verification checks. List any missing prerequisites.
```

Once the task is approved and the isolated session is ready, ask Codex to use Asta:

```text
Use agent02 (Asta) with $grim-implement --change <change ID> --task <task ID>.
Here is Yuno’s handoff: <paste handoff>.
Validate the task’s approval and execution bounds before changing files.
Report the result and evidence for each acceptance criterion.
```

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
