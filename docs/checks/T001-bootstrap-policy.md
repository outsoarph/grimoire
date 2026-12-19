# T001 bootstrap verification policy (review candidate)

**Status:** Maintainer selected TypeScript / Node.js on 2026-12-19. Implementation and policy are proposed in PR #13 for independent review. The ratified constitution and reviewed foundation change remain canonical. This is not a normative Grimoire runtime approval engine.

## Work identity and limits

- Work item: [T001](https://github.com/outsoarph/grimoire/issues/3), high risk; revision 2 foundation base `9463705c6d31b85cacf3a209603af399b9aa6de6`, manual review fingerprint `sha256:702e202192cd0bccbb7628ad67338f25915a5d7ed51dab7c8b26ceaa3e9146d9`.
- Prior scoped T001 authorization and subsequent explicit stack selection permit interactive prototype, registry and baseline CI preparation on the T001 branch. No release, merge, main edit, runtime dispatch, production credentials or paid external trial is authorized.
- Actual bootstrap execution is local Node 24.24.0 and proposed GitHub-hosted Ubuntu 24.04 CI. No npm dependency installations, third-party schema package, TypeScript compiler or product package initialization. Native TypeScript execution strips types; it is not static type checking.
- Required check state is never conferred by an issue label, issue commands, arbitrary command text or the bootstrap review fingerprint. Independent humans review exact code, workflow, scope and evidence. The registry is repository-controlled code; running it does not sandbox untrusted source or establish authorization.

## Check registry

Canonical bootstrap registry: [scripts/bootstrap/check-registry.ts](../../scripts/bootstrap/check-registry.ts). The runner selects only these identifiers and executes fixed argv with the current Node executable, no shell, minimal child environment, repository root derived from runner location, 30-second per-step timeout and bounded captured output. It stops on first failed/unavailable step and does not echo raw child output. Direct trusted test commands can display detailed synthetic diagnostics. This is a bootstrap implementation, not the final local verification API.

| ID | State and evidence |
|---|---|
| `bootstrap-ci` | Fixed sequence: Node test runner for unit tests, Node test runner for contract tests (including offline Node/Python prototype and SIGTERM-ignoring Git timeout regression), fixed foundation validator. |
| `unit` | Initial tests for manifest/graph and check registry; extend beside approved core code. |
| `contract` | Initial positive and intentionally tampered baseline child-process tests, then actual foundation manifest validation. |
| `doc-review` | Manual independent reviewer acceptance; non-executable. |
| `golden` | Unavailable until T009 implements the actual fixture and reviewed runnable definition. |
| `runtime-smoke` | Unavailable until configured authorized runtime exists and capability, timeout, scope and budget are reviewed. |

The internal runner exits 0 for completed successful checks, 1 for a failed/timed-out check, 2 for unknown IDs/invalid invocation, 3 for manual or unavailable checks. Missing, failing and not-run required checks cannot establish readiness. The validator tests reviewed file byte hashes and manifest digest, required review input coverage, task identity, dependencies, cycle, allowed check IDs, scope path syntax, uniqueness of requirements and acceptance IDs. It intentionally does not implement comprehensive draft JSON Schema validation, impact analysis, full scope containment, trusted approval enforcement or product spec reconciliation.

## Workflow and supply chain

Proposed job: `.github/workflows/bootstrap.yml`, workflow **Bootstrap validation**, job **bootstrap-ci**. Trigger only ordinary pull requests and main pushes. Use hosted disposable runner, five-minute job timeout, `contents: read`, no repository secrets, no deploy, no package publication, no privileged fork trigger, checkout credentials not persisted, automatic package caching disabled. Setup pins Node to the tested version. No shell interpolation of user-controlled event text. CI prints the actually checked-out ref (may be the PR merge ref), Node version, registry receipts, and named positive/negative fixture outcomes.

Pinned official action metadata and top-level MIT license notices inspected from the following exact repositories/commits on 2026-12-19:

- [actions/checkout](https://github.com/actions/checkout/tree/d23441a48e516b6c34aea4fa41551a30e30af803) — `d23441a48e516b6c34aea4fa41551a30e30af803`, Node 24 action; action metadata and [MIT license](https://github.com/actions/checkout/blob/d23441a48e516b6c34aea4fa41551a30e30af803/LICENSE).
- [actions/setup-node](https://github.com/actions/setup-node/tree/249970729cb0ef3589644e2896645e5dc5ba9c38) — `249970729cb0ef3589644e2896645e5dc5ba9c38`, Node 24 action; action metadata and [MIT license](https://github.com/actions/setup-node/blob/249970729cb0ef3589644e2896645e5dc5ba9c38/LICENSE).

Both are pinned to full commit hashes resolved from upstream v6 refs. Neither action is redistributed as Grimoire source; no complete audit of bundled dependency source or binary runtime distribution is claimed. Reviewed action changes require pin and provenance review; actual runner-provisioned Node binaries are not independently pinned by checksum in this bootstrap. The existing repository rules about external fork approval and SHA-pinned actions remain in effect.

## Before T002

1. Independent human review of the draft, actual GitHub check runs, action trust and rollback plan; approve and protect-merge only after review.
2. Administrator configures the actual successful `bootstrap-ci` status check as required on main; verify rule coverage independently. Do not add required checks based on invented names or before verifying execution.
3. Review/revise bound task scope and check policy digest before T002. Candidate Node-only write scope: `packages/cli/**`, `packages/core/**`, `templates/**`, `tests/scaffold/**`, `schemas/**`, root `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.base.json`, `.gitignore`, `tests/contract/**`, `.github/workflows/**`. Remove Python and competing package-manager paths from the *future reviewed* graph, not by silent edit. If T002 must extend the bootstrap registry/tests, explicitly add the narrow `scripts/bootstrap/**` and `tests/bootstrap/**` paths to that revised approved scope before editing. Select compiler/schema dependencies only after pin, integrity and license review.
4. Separate explicit high-risk T002 authorization and reviewed base/scope/policy digest. If any bound content changes, use reviewed new revision and fingerprint.
5. T001 remains open until all its acceptance criteria and admin gates have evidence. No release or runtime compatibility claim.

Rollback: do not merge a failing proposal. If a merged workflow is later defective, propose a reviewed corrective or revert PR; coordinate the administrator's verified check configuration through governance rather than bypassing it.
