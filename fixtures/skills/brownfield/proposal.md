# Draft proposal: List local notes

## Objective

Add a deterministic read operation that lists existing local note filenames.

## Current behavior and evidence

The synthetic baseline's `baseline/src/notes.ts` exports `noteNames(directory)`, which filters names ending in `.txt` and returns the directory API's order. `saveNote` uses exclusive creation and returns its path.

## Scope

- Return `.txt` note filenames in lexicographic order.
- Preserve current save behavior.

## Out of scope

Search, sync, encryption, hosted storage, and changes to the note-writing contract.

## Affected capabilities

`notes` (existing).

## Risks and evidence gaps

The fixture source was inspected statically. Its tests and behavior on unreadable, missing or very large directories were not run or established. Confirm whether directories containing non-regular entries should be included or ignored.

## Acceptance summary

Given a readable notes directory, list `.txt` names in lexicographic order while retaining the existing write contract.
