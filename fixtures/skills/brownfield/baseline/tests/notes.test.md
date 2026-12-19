# Synthetic source inspection record

Static inspection of `src/notes.ts` shows that `saveNote` writes UTF-8 text to `<id>.txt` with exclusive-create semantics and returns the path. `noteNames` filters directory entries by the `.txt` suffix but does not sort them. This is fixture source evidence only; the test behavior has not been executed.
