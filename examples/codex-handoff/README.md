# Yuno and Asta in Codex

Yuno prepares a handoff for Asta. They are optional Codex profiles for supervised
work. Grimoire’s installed skills are `$grim-plan` and `$grim-implement`.
`agent01` and `agent02` identify the Codex profiles.

Copy the TOML files from this example’s `.codex/agents/` directory to the same
relative path in your target project. Start a new trusted Codex session there
with the Grimoire skills available. See [Getting started](../../docs/getting-started.md)
for skill installation.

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

The profiles use the host’s Codex features. This example does not enable
Grimoire’s Codex adapter or grant execution authority.

## Mission #4 example

The [Repo Rescue issue](https://github.com/varshiga-cmyk/repo-rescue/issues/4)
asks for unwanted uncommitted edits in `notes.txt` to be discarded. Yuno’s draft
would scope inspection to the target checkout, compare staged and unstaged
changes, and use an empty `git status --short` as the acceptance check. The
issue supplies no approved Grimoire task, so Asta would report the missing
prerequisite before editing.

To reproduce the Git behavior separately, use a disposable Repo Rescue checkout
and seed an unstaged edit in `notes.txt`. Run
`git restore --worktree -- notes.txt` in that checkout and check that
`git status --short` is empty. Repeat with unrelated staged and unstaged edits.
They should remain intact, and the clean-status check should report remaining
changes.
