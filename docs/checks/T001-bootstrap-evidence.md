# T001 bootstrap local verification evidence

**Date:** 2026-12-19. **Status:** Initial local verification only, pending independent review and GitHub Actions evidence. Raw logs and private project context are not published.

Base: `9463705c6d31b85cacf3a209603af399b9aa6de6` (foundation PR #2 merge); review fingerprint `sha256:702e202192cd0bccbb7628ad67338f25915a5d7ed51dab7c8b26ceaa3e9146d9`. Reviewed files copied from the actual pinned remote revision into isolated scratch and their byte hashes verified; new T001 source layered on the snapshot. This is not a full local Git clone or a normative runtime receipt.

Environment: Linux x86-64, Node 24.24.0, Git 2.56.1. No external runtime execution, no npm dependency installations, no production access, no workflow token or settings changes in local tests.

| Check | Observed local result |
|---|---|
| Test-first before registry/validator source | Exit 1, missing modules, expected red stage |
| `node --test tests/bootstrap/*.test.ts` | 11/11 pass (9 initial unit + 2 contract) |
| Positive foundation baseline CLI | Exit 0, 29 bound files, 10 tasks, matching review fingerprint |
| Intentionally tampered disposable baseline | Exit 1 (expected rejection), test harness passed |
| `node scripts/bootstrap/grim-check.ts bootstrap-ci` | Exit 0, all three steps passed |
| `grim-check.ts unit` | Exit 0, one step passed |
| `grim-check.ts contract` | Exit 0, both steps passed |
| `grim-check.ts golden` and `runtime-smoke` | Exit 3, explicit not-run |
| Manual review / unknown check / extra argv | Tested exit 3/2/2 respectively |

Manifest traversal, duplicate paths, stale digest, missing bound file, symlink, unknown dependency, dependency cycle, duplicate task, unknown check ID, unsafe write scope, duplicate acceptance ID and stale revision were covered by negative assertions. The earlier paired Node/Python prototype and synthetic benchmark evidence is preserved in [T001-spike-evidence.md](T001-spike-evidence.md).

These local test outcomes do not prove full product JSON Schema compatibility, TSC compilation, runtime isolation, independent human review, CI policy correctness, actual remote run success or a release. Record an exact evaluated GitHub ref and workflow run before asserting remote CI evidence. Actual GitHub required-check configuration is a separate administrator gate.
