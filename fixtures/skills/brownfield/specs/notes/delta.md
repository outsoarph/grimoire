# Capability delta: notes

**MODIFIED · draft**

## MODIFIED Requirements

### REQ-NOTES-001 — List local notes

The current baseline implementation filters `.txt` entries without sorting. The system MUST return `.txt` note filenames in lexicographic order. Note writing remains unchanged: it uses exclusive creation and returns the new path.

- **Scenario S-001:** Given a readable directory containing `b.txt`, `a.txt` and `readme.md`, when note names are listed, then the result is `a.txt`, `b.txt` and excludes `readme.md`.
- **Scenario S-002:** Given the existing note-save operation, then it continues to create a new note without replacing an existing path and returns that path.

## Expected baseline

This fixture has no canonical spec digest. The expected behavior above is based only on static inspection of `baseline/src/notes.ts`; the owning project must supply and approve its real baseline before adopting this delta.
