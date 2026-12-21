# v0.1.0-draft release readiness

**Status: blocked.** This is a draft release candidate record, not release approval.

- Review date: 2026-12-21
- T010 base: `b6b0d49db090ec87ca13c59b0b108399c63296cf` (T009 integration)
- Package version: `0.1.0-draft`, private; no release tag or package publication.

## Decision

Do not claim real Codex compatibility or treat v0.1 as release-ready. T010 requires an authorized, configured, successful disposable Codex smoke with verifiable receipts. The repository has no configured Codex launch for its adapter, so that mandatory smoke cannot run. The existing release scope stays blocked; removing the smoke requirement would need a separately reviewed scope revision.

## Stack and adapter

ADR-0003 selected TypeScript/Node.js and is integrated through [PR #13](https://github.com/outsoarph/grimoire/pull/13). The repository pins Node 24.24.0 for its bootstrap CI and records the CLI as native TypeScript source. Node's type stripping does not perform static type checking; no compiler-based type check or minimum-version/platform support matrix is established.

The implementation in `packages/runtime-codex/src/adapter.ts` identifies itself as `codex`, but `capabilities()` returns `available: false` with the reason that a bounded Codex launch is not configured. `start()` and `runChecks()` throw without starting a process. The registered `runtime-smoke` check is unavailable, and invoking `grim-check runtime-smoke` reports `not-run` with exit code 3.

`tests/runtime/mission.test.ts` and `tests/runtime/fake-runtime.ts` exercise a fake adapter, local isolation, gates, and explicit unavailable-runtime behavior. These tests are synthetic. They are not a Codex launch, provider receipt, or real-runtime compatibility result.

## v0.1 requirement coverage review

The current technical specification has 25 requirements targeted at v0.1. This is a coverage review, not a claim that the full product is complete. Passing automated evidence below is from the 129-test local run; partial and blocked items remain release gaps.

| Requirement | Review result | Evidence or gap |
|---|---|---|
| `REQ-CORE-001` | Automated coverage passes | Scaffold and golden tests cover greenfield/brownfield initialization, idempotency, dry-run, and preservation. |
| `REQ-CORE-002` | Automated coverage passes | Project-root, status, path, and schema tests cover local root discovery and invalid roots. |
| `REQ-CORE-003` | Partial | Draft artifact validation and skills exist; no configured model runtime executes proposal/spec/design/planning skills. |
| `REQ-CORE-004` | Automated coverage passes | Artifact tests cover baseline IDs, deltas, duplicate IDs, and invalid references. |
| `REQ-CORE-005` | Automated coverage passes | Artifact tests reject graph cycles, missing dependencies, unsafe scopes, and overlapping unordered tasks. |
| `REQ-CORE-006` | Automated coverage passes | Artifact and approval tests bind digest to files and reject stale approvals. |
| `REQ-CORE-007` | Automated coverage passes | Archive and golden tests cover dry-run, accepted application, unrelated spec preservation, conflicts, and recovery. |
| `REQ-CORE-008` | Automated coverage passes | Status and doctor tests cover machine-readable readiness, invalid config, and missing local/runtime capabilities. |
| `REQ-GOV-001` | Automated coverage passes | Approval and mission tests reject missing, invalid, stale, and unauthorized decisions. |
| `REQ-GOV-002` | Automated coverage passes | Approval tests bind reviewer, gate, scope, and evaluated commit. |
| `REQ-GOV-004` | Automated coverage passes | Policy tests deny production and destructive operations by default and require high-risk authorization. |
| `REQ-EXEC-001` | Fake-runtime coverage passes | Mission tests verify detached worktree isolation and scope enforcement; no actual Codex execution is established. |
| `REQ-EXEC-002` | Automated coverage passes | Mission tests validate task, digest, base, scope, checks, deadline, and budget bindings. |
| `REQ-EXEC-003` | Blocked | The Codex adapter is unavailable and the required real-runtime smoke has no receipt. |
| `REQ-QA-001` | Automated coverage passes | Registry and verification tests record passing, failed, and not-run checks against reviewed refs. |
| `REQ-QA-002` | Automated coverage passes | Verification tests reject out-of-scope changes, source-checkout execution, and missing test-first evidence. |
| `REQ-QA-003` | Automated coverage passes | Verification tests map criteria to evidence while keeping human acceptance pending. |
| `REQ-KNOW-001` | Automated coverage passes | Archive tests preserve history and reconcile an accepted delta into the living specification. |
| `REQ-KNOW-002` | Partial | Brownfield initialization preserves user files, but an evidence-backed existing-behavior inventory is not executed by a configured agent. |
| `REQ-KNOW-003` | Partial | Standards and ADRs are documented; automated project discovery and reviewed learning updates are not implemented. |
| `REQ-CLI-001` | Automated coverage passes | Package bins and skill names are checked for the `grim-*` prefix. |
| `REQ-CLI-002` | Automated coverage passes | CLI tests cover JSON envelopes, help/flag errors, dry-run, exit classes, and noninteractive failures. |
| `REQ-CLI-003` | Automated coverage passes | Skill installer tests cover manifest hashes, collisions, safe upgrades, and rollback. |
| `REQ-PORT-001` | Automated contract coverage passes | Core runtime contracts and fake adapters work without provider calls; real Codex behavior remains unverified. |
| `REQ-SEC-001` | Partial | Policy, verification, and archive tests cover secret redaction, path safety, fixed argv, and scope enforcement; filesystem permission behavior and cross-platform guarantees remain unverified. |

Requirements targeted at v0.2/v0.3 are outside this v0.1 review: `REQ-GOV-003`, `REQ-WORK-001` through `REQ-WORK-004`, `REQ-EXEC-004` through `REQ-EXEC-006`, `REQ-QA-004` through `REQ-QA-005`, `REQ-PORT-002`, and `REQ-SEC-002` through `REQ-SEC-003`.

## Verification evidence

| Evidence | Result | Limit |
|---|---|---|
| Full local suite, `node --test "tests/**/*.test.ts"` | 129 passed, 0 failed, under Node 24.24.0; Python 3.12.16 and Git available in the disposable container | Local test evidence; fake runtime only |
| Main Bootstrap validation run [#55](https://github.com/outsoarph/grimoire/actions/runs/50723710165) on `b6b0d49db090ec87ca13c59b0b108399c63296cf` | `bootstrap-ci`, `contract`, and `golden` all passed | Does not provide the missing runtime smoke or human release decision |
| `runtime-smoke` | `not-run`, exit code 3: no authorized configured runtime | Mandatory T010 gate remains blocked |
| `doc-review` | Manual check; no independent release review receipt | Owner and reviewer decisions remain pending |

## Requirement and acceptance review

| Item | Evidence and disposition |
|---|---|
| `REQ-EXEC-003` | Blocked for real Codex: adapter capabilities are unavailable and no runtime receipt exists. |
| `REQ-CLI-001` | The CLI package exposes `grim-*` executable names; the full suite includes public name and skill checks. |
| `REQ-CLI-003` | Skill installer and collision/upgrade tests pass in the full suite. |
| `REQ-PORT-001` | Core runtime contracts and fake adapter tests exist; real-provider operation is not established. |
| `T010-AC-01` | Draft changelog distinguishes fake-runtime tests from real Codex evidence; owner review remains pending. |
| `T010-AC-02` | Blocker is recorded; no real Codex compatibility claim is made. |
| `T010-AC-03` | Architecture, security, CI, and provenance evidence is summarized below. Final independent review and maintainer release decision are pending; the required smoke is not waived. |

## Architecture, security, and provenance

- The selected Node/TypeScript stack is documented in ADR-0003. The core uses runtime contracts and the Codex-specific package sits behind an adapter. Actual provider sandboxing, network denial, cancellation, and bounded execution are not available through the current Codex adapter.
- The bootstrap workflow uses full-SHA-pinned checkout/setup-node actions, read-only `contents` permissions, and `persist-credentials: false`. Its passing CI evidence covers the registered bootstrap, contract, and golden checks only.
- `package-lock.json` contains only the private root package and no external npm dependency graph. `THIRD_PARTY.md` reports no imported framework implementation. The T001 provenance record covers the offline prototype, not a complete release audit.
- Remaining provenance limits include the Node distribution license/notice audit, complete bundled action dependency review, compiler/schema dependency selection, installation shims, and platform coverage. No cross-platform support promise is made.

## Remaining release gates

1. Configure a disposable Codex runtime with reviewed capability, filesystem/network restrictions, cancellation, and bounded time/budget behavior.
2. Obtain explicit authorization for that smoke, run it only against synthetic disposable data, and retain a receipt bound to the exact reviewed commit and configuration.
3. Complete independent `doc-review` and security/provenance review. The maintainer then decides whether to approve release.

Until those gates pass, keep the package private and draft. Do not create a release tag or publish it.
