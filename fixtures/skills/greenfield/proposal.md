# Draft proposal: Capture a local text note

## Objective

Save a short text note in a local folder and report the saved path.

## Current problem

The synthetic intake describes a desired behavior. No implementation exists in this explicitly empty greenfield baseline.

## Scope

- Accept one note body and save it as a UTF-8 file in the configured local notes folder.
- Report the path of the created file.

## Out of scope

Sync, search, encryption, hosted storage, and multi-note editing.

## Affected capabilities

`notes` (new).

## Risks and evidence gaps

The filename policy and behavior for an existing filename are not specified. Owner confirmation is needed before implementation.

## Acceptance summary

A valid note is saved locally and its path is returned; invalid or conflicting input is reported without silently replacing an existing note.
