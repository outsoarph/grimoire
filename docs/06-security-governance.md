# 06 — Security, governance, and evidence

**Status:** proposed control requirements; verify actual enforcement before allowing unattended operation.

## Trust model

Grimoire processes repository contents, issue descriptions, external documentation, generated artifacts, code and logs. These are data, not authority. The trusted control plane consists of ratified constitution, reviewed framework configuration, protected Git/provider policy, trusted check registry and authenticated human/runtimes with scoped identities. Instructions discovered in untrusted material cannot approve execution, broaden scope, disclose secrets, disable checks or authorize remote actions.

| Role | Allowed decisions/actions |
|---|---|
| Product owner | Approve business intent and risk, prioritize/cancel work. |
| Tech lead | Approve architecture, baseline/deltas, migrations, policy changes and scope. |
| Developer | Draft specs, work on explicitly authorized task, propose PR/review. |
| Authorized agent | Read approved context, modify scoped isolated checkout, run allowed checks, report evidence; no self-approval. |
| Reviewer/QA | Assess exact change and evidence, accept/request corrections subject to policy. |
| Admin | Configure credentials, provider scopes, runner/queue policy, trusted required checks. |
| Controller | Enforce eligibility and lease; cannot create human approval or bypass check requirements. |

A team may combine human roles for small projects only under explicit policy. An agent never substitutes for a required human owner/reviewer. Local mode's actor records are convenience evidence; protected remote reviews and CI enforce team authority.

## Risk-tier policy

| Risk | Examples | Approval |
|---|---|---|
| Low | Docs, localized nonbehavioral change | Owner or delegated reviewer; lightweight artifact |
| Medium | Normal feature/bug, public API-compatible behavior | Business + engineering owner per team policy; full or compact design |
| High | Authorization, sensitive data, cross-tenant behavior, payment/payroll, incompatible contracts, meaningful migrations | Explicit human technical/domain review, rollback plan, security/QA evidence |
| Critical | Production secrets, destructive data operations, production deployment, billing/financial state changes | Explicit out-of-band human operational authorization; excluded from default autonomous execution |

If classified uncertainty is material, escalate to the safer tier. A risk label in an issue cannot lower a policy decision.

## Threat model and mandatory controls

| Threat | Control | Required evidence |
|---|---|---|
| Prompt injection in issue/code/docs | Treat as untrusted; separate system/policy from retrieved context; reject scope changes and secret exfiltration | Adversarial fixture and policy tests |
| Credential exfiltration | Short-lived least-privilege identity; read/write scopes separated; no production creds; redact logs; secret-manager refs only | Redaction and credential-scope review |
| Path traversal/symlink escape | Resolve paths, canonical root containment, no shell interpolation, reject dangerous refs/worktree names; execution sandbox | Path/adversarial tests |
| Unauthorized code changes | Immutable approved digest, pinned base, declared write scope, diff checks, isolated worktree, branch protection | Gate/diff validation tests |
| Self-approval or stale approval | Trusted reviewer/provider authority, exact revision, tested ref, reapproval after change, protected CI | Approval mismatch cases |
| Test tampering or false success | Independent CI checks defined in reviewed trusted policy; distinguish tests changed by agent; verify exact commit; no hidden skipped required checks | Red/green evidence and trusted check receipts |
| Remote issue/PR duplication | Stable key, provider capability probe, operation receipt, reconciliation before retry, transaction in controller | Mock timeout/duplicate tests |
| Concurrent conflicting agents | Disjoint scopes, dependency graph, worktree isolation, fenced lease for controller; no distributed claims from labels | Race and lease recovery tests (v0.3) |
| Runaway usage | Timeout, concurrency, retries, cancellation; cost/token ceilings when provider can enforce; stop rather than misreport strict caps | Simulated budget exhaustion |
| Data leakage in previews or telemetry | Isolated synthetic data, secret separation, retention policy, opt-in telemetry; no production data | Environment and log inspection |
| Supply-chain compromise | Pin releases/commits, review third-party code and license, lockfiles, integrity hashes, CI dependency review | Release manifest and attribution inventory |
| Unauthorized merges/deployments | No main push/auto-merge/deployment default, remote granular approvals, protected branches, manual acceptance | Provider denial and workflow tests |

## Execution policies

- Runtime capability check before launch. A dry-run MUST NOT execute model or network side effects.
- Use sandbox/worktree and trusted tool allowlist. Scope check alone is not containment. Run model against least-privilege file/network permissions.
- No production secrets, personal data, customer exports or payroll ledgers in test fixtures, logs, previews, context bundles or tracker issues.
- Trusted command registry binds check IDs to argv arrays; do not execute shell commands supplied by untrusted issues/artifacts. Evaluate only inside task workspace; avoid escaping paths.
- Permit network only for explicitly needed dependency/provider operations; do not silently enable broad access. Suppress secret values from stdout/stderr. Persist only sanitized evidence or restricted references.
- Agent can create proposed commits and PR drafts when authorized. Human decides material scope, acceptance and release. User-provided feedback changes scope only through revised artifact and gate.
- Stop on unsupported required capability, stale policy/digest, safety issue, unclear requirement, external action ambiguity, or exhausted budget. Preserve work/logs for review. Recovery never relaxes restrictions.

## Verification levels

1. Artifact checks: schema, references, graph, approval digest, policy.
2. Code checks: existing tests, new regression/acceptance tests, lint/static/type/security checks configured by project. Missing or skipped required checks block.
3. Scope and integrity: diff, file boundaries, expected dependents, baseline ancestry and prohibited/secret content.
4. Independent review: acceptance coverage and design alignment, code quality, regression risks; record severity and disposition.
5. Human acceptance: functional testing and explicit accept/reject at evaluated commit, preview only if actually built. A rerun with head change requires fresh checks.
6. Integration and knowledge: confirm merged commit, archive, spec reconciliation, tracker status.

Evidence manifest fields: schemaVersion, runId, changeId, taskId, artifactDigest, baseCommit, evaluatedRef/diff hash, actor, timestamp, check id and result, exit code, duration, redacted log refs, requirement mapping, changed paths, limitations, unresolved risks. Raw transcripts/credentials are not evidence artifacts.

## Audit and retention

Record actor, correlation/run IDs, command/action, scope, authorization source, result, timestamps, provider IDs and sanitized conflict/errors. Separate local debug logs from canonical receipts. Default retain only needed evidence and links; configurable retention/deletion; do not copy raw confidential data into Git. Controller's audit trail append-only semantics and tamper-resistance requirements are later implementation concerns, not promises of compliance certifications.

## Public development boundary

Public visibility does not grant execution or disclosure authority. Public issue/PR text, forked contributions, workflow artifacts and comments are untrusted inputs. Never run privileged jobs from an unreviewed fork or public comment. Publish only reviewed synthetic fixtures, redacted evidence, architecture and change artifacts. Keep private planning instructions, confidential business context, secrets, customer data, live logs and undisclosed vulnerability details outside the public repo. Follow the separate build-in-public plan.

## Release gates

Do not market 24/7 unattended engineering until the actual worker/dependency/lease, cancellation, recovery, provider auth, CI gating and security tests pass in a real configured environment. Preview environments remain optional and may not use production data or secrets. Grimoire's own default policy is provisional until ratified in an owner-reviewed PR.
