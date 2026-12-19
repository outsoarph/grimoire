# T001 — offline prototype evidence (initial slice)

**Date:** 2026-12-19. **Status:** Local experiment, pending independent review. No CI result, full task completion, framework release or runtime support claim.

- Work item: [T001](https://github.com/outsoarph/grimoire/issues/3).
- Foundation change: `chg-0bc4519c-198d-4cc9-b12d-fc49db98dbe5`, revision 2.
- Approved planning base: `9463705c6d31b85cacf3a209603af399b9aa6de6` (PR #2 merge), bootstrap review fingerprint `sha256:702e202192cd0bccbb7628ad67338f25915a5d7ed51dab7c8b26ceaa3e9146d9`.
- Explicit maintainer authorization to begin T001 recorded in issue #3. Interactive ChatGPT-assisted development in disposable scratch files and isolated GitHub task branch. Each local child operation bounded to 30 seconds (Git probe two seconds); one local test execution per change, no metered runtime, external model execution, production access, private data, dependency download, package publish or main edit. No unattended runtime mission credential or formal executable approval receipt was created.
- Environment observed: Linux x86-64, Node v24.24.0, npm 11.21.3, Python 3.12.16, Git 2.56.1. No installed `tsc` executable was found.

## Reproduction and local evidence

From the repository root with the tested tools available, execute:

```sh
python -B tests/bootstrap/test_toolchain_spike.py
```

The harness uses isolated temporary working directories, explicit argv and timeouts, and a minimal environment. No registry installation or script hook is needed. Node packages locally with `npm pack --offline --ignore-scripts` and checks its exact archive entries; Python builds a zipapp. Executing the source and extracted/packaged artifact passed on the observed Linux/runtime versions. This is not a test of globally installed command shims, wheel installation, cross-platform support, compiler type checking, JSON Schema libraries, sandbox containment or network enforcement.

| Check | Observed |
|---|---|
| Test-first initial execution, before sources/package existed | Exit 1, 4 tests, 3 failures and 1 error |
| Implement minimally, run source and package tests | Exit 0, 4/4 passed |
| Strengthen assertions for fixed output and missing Git, repeat | Exit 0, 4/4 passed |
| Node CLI | `{"prototype":"grim-spike","engine":"node","version":"v24.24.0","gitAvailable":true,"runtimeAdapter":"not-configured"}` |
| Python CLI | `{"prototype":"grim-spike","engine":"python","version":"3.12.16","gitAvailable":true,"runtimeAdapter":"not-configured"}` |
| Repeat output, invalid arg and missing Git assertions | Passed in all four test cases; invalid argument exits 2; no raw child output |

Exact source bytes evaluated (SHA-256):

- `fixtures/spike/node/grim-spike.ts`: `aca0a57ac91ca40210b7e63758706d5f3b07386dfd13b8d903305ba2fd98c847`
- `fixtures/spike/node/package.json`: `8c08f87ef4ded77914942471e4e00feadafb872e3b394f7533e934005bd9b814`
- `fixtures/spike/python/__main__.py`: `c9efa77648f522ef729b90368b8b0c07ca75692a2cef1ecf3f1f88eb765b74dc`
- `tests/bootstrap/test_toolchain_spike.py`: `46f11df60665f10ee3c7ea3769ad4596be9a17eff081e56e16134a4cb257a499`

These are local content hashes, not an independent CI receipt or the normative executable scope digest.

## Provenance

Original spike code uses only built-in Node facilities and Python standard library. The private npm fixture declares no dependencies, development dependencies or scripts; no runtime, npm application, third-party framework source or downloaded package is redistributed. Python's installed license text and npm's installed Artistic-2.0 notice were inspected locally; a Node distribution license/notice was not located in the installed tree's top level. This is not a full redistributed-runtime license audit. Before adding distribution/compiler/schema dependencies or embedding binaries, review actual pinned source, license texts/notices, integrity and compatibility in a separate provenance record. No third-party code or notice is copied into this spike.

## Standalone synthetic benchmark baseline

The existing local synthetic Python brownfield ticket-intake benchmark fixture and external evaluator were available. Copied only the synthetic application and existing tests to a disposable directory, ran existing unittest suite and the separate evaluator against the unmodified fixture. No Codex or other framework run, installation or comparison was performed.

- Existing behavior: 3/3 passed, exit 0.
- New independent acceptance: 4/10 passed, 6 failures, 0 errors, exit 1 (expected incomplete baseline).
- Reproduction: `python -B -m unittest -v` in the fixture directory; `python -B evaluate.py <copied-fixture>` from the benchmark harness directory.
- Fixture hashes: `tickets.py` SHA-256 `381b255055fce5df67074d28411f8ac9052d990ada5d50e074ef335540839c17`; `test_tickets.py` `e0f71de1219acd6735febff0e8dd1850f05391cf35191391d325eebafe8a5512`; independent evaluator `evaluate.py` `28dde0ecbaba048d3c6d1aebe0be3aa9b7df3474dca2e4a7d044f9c7f6d7ee2a`. The separate benchmark kit is not included in this PR.

## Acceptance and remaining work

| Criterion | Evidence state |
|---|---|
| T001-AC-01 | Proposed ADR and initial provenance documented; requires owner review and later pinned dependencies. |
| T001-AC-02 | Local prototype smoke passed for both candidates; no product or runtime claim. |
| T001-AC-03 | Partial: source/packaging and fixed-argv probe tested; stack selection, schemas, skill discovery, compiler/install/platform validation and owner review pending. |
| T001-AC-04 | Not run: no CI workflow yet; establish baseline positive/negative validator with pinned actions and verified required check after toolchain review. |
| T001-AC-05 | Not completed: define real registry commands/timeouts, supported runtime policy and narrowed approved subsequent scope. |
| T001-AC-06 | Baseline evaluator reproduced; full matched agent/framework comparison blocked by absence of separately authorized configured trials. |

Named foundation checks `doc-review` and `bootstrap-ci` **remain pending/not-run**; the comparison harness alone is not their implementation. Keep T001 open and T002 blocked. Independent human review of the proposed ADR and trust policy is required before the next slice.
