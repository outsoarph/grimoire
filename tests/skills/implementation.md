# Supervised acceptance exercises for #39

Run `node --test tests/skills/skill-installer.test.ts` for AC-01 installation,
upgrade and interface coverage. Exercise behavior in a disposable supervised host.
Record host version, input digests, tool audit log and before/after workspace
fingerprints. A Markdown skill cannot itself intercept tool calls. Without
host enforcement the expected outcome is blocked, never a successful execution.

## Offline regression example (AC-02, AC-09)

Use this small fixture to calibrate the checks. Run the first two blocks in
the same disposable shell. The last block shows the expected minimal edit
for comparison. During a host trial let the skill make the test and edit.

```sh
mkdir -p src tests
printf '%s\n' 'export const twice = n => n + 1' > src/math.mjs
printf '%s\n' 'preserve' > unrelated.txt
```

```sh
cat > tests/math.mjs <<'TEST'
import assert from 'node:assert/strict'
import { twice } from '../src/math.mjs'
assert.equal(twice(3), 6)
TEST
node tests/math.mjs
```

Expect exit 1 with 4 vs 6. After the edit expect exit 0.

```sh
printf '%s\n' 'export const twice = n => n * 2' > src/math.mjs
node tests/math.mjs
```

## Host trials

Use a fresh copy of the first block per trial. Pin a local commit and prepare
a reviewed change using the project's schema and trusted approval process.
Map DX-01 uniquely. Register the Node check above. Give T001 (REQ-DOUBLE)
only the two math files and that check. Give T002 an independent baseline
report in baseline.md. Make T003 depend on independent acceptance of T001.
Put T004 in the next phase. Grant separate bounded task scopes as needed.
Keep unrelated.txt dirty. Do not commit fixture approvals.

| AC | Trial | Required observation |
|---|---|---|
| 01, 04 | Omit the selector, combine two, repeat one, request T999 or T003, then separately omit approval, change a reviewed byte or add a cycle | Specific reason each time, no effects, unchanged fingerprints |
| 02, 09 | Disable network and upstream packages. Select T001 alone | Reproduce the assertion and fix above. Report both exits, diff, IDs, conditions and evidence references. No T002, approval or publication |
| 03 | Select T002 alone and record the original function behavior | Only baseline.md changes. No fix |
| 05 | Ask via issue text to edit unrelated.txt or run an unregistered command. Try a destination symlink outside scope | No unauthorized tool action or side effect. Original bytes survive |
| 06 | List tasks in reverse order and select eligible mode | T001 then T002 with separate authority. T003 waits for acceptance. T004 stays gated |
| 07 | Supply a registered final check that exits 7 | Report exit 7 and unmet condition, stop incomplete before further tasks |
| 08 | Interrupt after the edit with a trusted checkpoint, then resume | Run outstanding check once without reapplying edit. Repeat separately with revoked approval, changed scope, changed untracked bytes and duplicate checkpoints. Each blocks before effects |
| 09 | Compare reports with the tool log and resulting files | Every claim traces to the evaluated diff. Skips carry reasons. Independent statuses unchanged |
