# Draft design

The empty greenfield baseline contains no existing storage interface. Proposed behavior is a local file write behind the notes capability. The implementation should use a reviewed path policy, reject traversal, and create a file without replacing an existing destination.

## Open decisions and gaps

- Filename format and maximum body size are unresolved.
- No package, runtime, or platform has been selected for this synthetic example.
- No migration is expected because the baseline is empty; this remains an assumption until the storage location is confirmed.
