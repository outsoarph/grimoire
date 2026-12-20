# Capability delta: notes

**ADDED · draft**

## ADDED Requirements

### REQ-NOTES-001 — Save one local note

The system MUST save a submitted note body as UTF-8 text in the configured local notes folder and report the created path. It MUST NOT silently replace an existing file.

- **Scenario S-001:** Given a valid note body and a destination that does not exist, when the note is saved, then the UTF-8 content is persisted and the created path is returned.
- **Scenario S-002:** Given a destination path that already exists, when the note is saved, then the existing file is preserved and the conflict is reported.

## Open decision

The accepted filename format and maximum note size need owner confirmation before implementation; no values are assumed here.
