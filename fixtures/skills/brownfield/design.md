# Draft design

Keep the current `noteNames(directory)` interface and sort its filtered result using a documented, locale-independent filename comparison. Do not alter `saveNote`. The proposed change is isolated to list ordering.

## Evidence and unknowns

- Static source evidence: `baseline/src/notes.ts` filters `.txt` suffixes and does not sort.
- The synthetic tests were not executed.
- Error behavior for unreadable/missing directories and handling of symlinks or directories ending in `.txt` are not specified; confirm before adding behavior for them.
- No migration is expected because the data format is unchanged; this is based on the narrow proposed behavior.
