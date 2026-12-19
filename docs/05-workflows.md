# 05 — Engineering workflows and operating model

**Status:** proposed operating model.

## Core lifecycle

```mermaid
stateDiagram-v2
  [*] --> Intake
  Intake --> Discovery
  Discovery --> Specification
  Specification --> SpecReview
  SpecReview --> Specification: changes requested
  SpecReview --> Ready: approved digest
  Ready --> Implementation
  Implementation --> Blocked: unmet prerequisite or risk
  Blocked --> Ready: resolved and revalidated
  Implementation --> Verification
  Verification --> Implementation: checks fail
  Verification --> HumanReview: evidence ready
  HumanReview --> Implementation: changes requested
  HumanReview --> Integration: accepted
  Integration --> Archive: final verified merge
  Archive --> [*]
```

Archive appears last as the authoritative state after integration; the archive file modifications are prepared within the final integration PR, not added after merge as an unrelated undocumented state.

## Workflow A — Greenfield

1. Owner states problem and success criteria in an intake document or issue.
2. Initialize project with empty baseline (declare no current capabilities) and a ratified constitution.
3. Explore domain, users, constraints; propose scope and define requirements/scenarios.
4. Design architecture and decisions; define plan and graph with vertical slices.
5. Validate artifacts, get human approval for risk and scope. In integrated/team mode, submit and review a spec PR before publishing tasks. Pin approved commit/digest.
6. Execute isolated tasks; trace evidence and integration dependencies. Do not assume all speculative architectural abstractions are required.
7. Validate and review. Prepare living specs and archive in final implementation/integration PR. Human acceptance/merge establishes new baseline.
8. Feed back review findings and update approved docs. New requests use normal brownfield change flow.

## Workflow B — Brownfield onboarding

1. Inspect repository tree, package manifests, CI, tests, data contracts, existing documentation and operational constraints.
2. Identify current capabilities, terminology, standards, known debt and gaps. Mark assumptions and unverified behavior; never infer authorization from a UI or file name.
3. Ask owner to resolve contradictions and approve baseline coverage. Unit tests/code/docs are evidence, not automatic product truth. Review baseline as a separate commit/PR.
4. For new feature/bug, reference baseline capability and modify requirement deltas, not copy all specs into every change.
5. Confirm affected dependencies and scope, migration/backward compatibility/test strategies. Continue through approval and execution.

## Workflow C — GitHub work management

**Intake origins:** Planning tools, local agents, humans, and work intake integrations (future) can propose requests. Not every product idea becomes executable work.

| Layer | Example | Canonical source |
|---|---|---|
| Product intake | #142 Add idempotent incoming support tickets | GitHub issue / discussion |
| Approved change | chg-... manifest and reviewed requirements | Git files |
| Engineering tasks | T001, T002 with dependencies and scope | tasks.json in approved revision |
| Work mirror | #150, #151 sub-issues | GitHub tracker IDs/status |
| Run attempt | run-... in isolated checkout | runtime/controller + receipts |
| Accepted change | implementation/integration PR with evidence | Git and CI |

Publish thin issues, not duplicate full specs. Issue body contains work key, task ID, parent link, approved commit permalink, requirements and exact execution scope, dependencies, appropriate acceptance/check refs. Do not paste secrets or private logs. Human comments are discussions; changing requirements triggers new revision and approval, then reconciliation.

Recommended project states: Intake, Discovery, Spec review, Ready, In progress, Blocked, Automated review, Human testing, Accepted, Integrated. The default Grimoire label catalog has stable IDs `grimoire`, `zero-blockers`, `overnight-ready`, `blocked`, `needs-decision`, `security`, and `agent-failed`, defined in the technical specification and distributed as `.github/labels.json`. Its display preset uses `📜 grimoire`, `✨ zero-blockers`, `🌙 overnight-ready`, `🕸️ blocked`, `🧭 needs-decision`, `🛡️ security`, and `⚠️ agent-failed`. Repositories may customize label names, colors, and descriptions, including emoji, while preserving built-in meanings. `zero-blockers` indicates that the task graph records no unresolved dependency blocker and does not by itself imply overnight eligibility. Labels remain UI hints, and an issue label alone never starts unapproved execution.

The Zero-Blocker Ticket Contract is a future GitHub/runtime capability. Overnight pickup requires a self-contained spec with acceptance criteria and target files, deterministic verification commands, a single-repository scope without database migrations, authentication/billing, infrastructure or secret changes, and the `overnight-ready` label with `needs-decision`, `blocked`, and `security` absent. Recheck every condition at pickup. If any check fails at runtime, skip the ticket, post a concise issue comment with the reason when the authorized provider integration is available, and continue without waiting for a human. Start with one ticket at a time during an operator-configured overnight window. Run each ticket on an isolated branch and sandbox with bounded verification retries, then open a draft PR with commands run, results, assumptions, and unverified cases. Hard stops include timeout, repeated verification failure, protected-path changes, and budget limits. Apply `agent-failed` on a hard stop when the provider integration is authorized. CI and CODEOWNERS remain merge gates, and agent PRs never auto-merge. Actual label application, ticket selection, comments, scheduling, and execution are deferred beyond T002.

## Workflow D — Asynchronous Codex engineering

MVP: manual approved mission handoff to local Codex. v0.2: configured GitHub/Codex integration may invoke a cloud task or action and record state when available. v0.3: worker service processes a persistent queue.

**Illustrative daily cycle** (not a promised schedule or SLA):
- Daytime: humans and specification agents clarify and approve change bundles.
- Evening: review eligible graph; authorize scopes/budgets and dispatch.
- Overnight: workers claim independent eligible tasks; start isolated checkouts from approved refs; TDD/checks and bounded retries; prepare PRs with evidence. Unresolved material ambiguity, security or budget stops the worker.
- Morning: humans inspect CI and test preview if infrastructure exists, review diff/spec and approve/request changes. Tasks are re-run only after authorized corrections. Main merge is protected and human-governed.

### Execution lease policy (v0.3)

Use transactional uniqueness per work key + approved revision; claim and renew with fencing token, expiration timestamp; release only through terminal receipt or expiry reconciliation. Workers must check token before writes/external effects; stale workers can't publish a valid receipt, even if they eventually finish. Remote APIs may not offer full idempotency; use operation keys, reconciliation, and explicit uncertainty. No assumption exactly-once delivery. Set max concurrent workers per repo/project, per-run time, retry and cost policies; backoff on outage.

Dependency waves select topologically ready tasks whose known write scopes do not overlap; if overlapping, order or approve safe integration plan. Do not parallelize migration and competing schema edits. Use integration base updated after accepted prerequisites. If main advanced materially, re-evaluate impact/rebase and stale approvals as needed.

## Workflow E — Bug, refactor, spike

| Kind | Minimum artifact bundle | Special gate |
|---|---|---|
| Bug | Reproduction, expected behavior, constraint, regression acceptance, small design/plan and task | Reproduce or explain infeasible repro; regression check |
| Refactor | Preserved behavior, code map, design tradeoff, scope and verification task | No unapproved user-visible change or unrelated churn |
| Feature | Proposal, spec delta/scenarios, design/plan, DAG | business and technical approval |
| Spike | Question, timebox, evidence/report task, exit criteria | Research only; no production implementation |

Risk levels low/medium/high/critical scale depth and approver role, not whether basic gates apply. Critical/high security, money, permissions, payroll, production data, irreversible schema operations and major architectural changes require appropriate human approval and explicit constraints.

## Definition of Ready

- Valid change manifest, full pinned base and immutable identity.
- Agreed clear objective, explicit relevant requirements and out-of-scope.
- Design/risk and verification strategy sufficient for scope.
- Valid task graph with dependencies, acceptance references and write scopes.
- No material unknowns; required policy and checks configured.
- Trusted approval matches current digest and appropriate risk.
- Task deps integrated and eligible, runtime capabilities and budget sufficient.

## Definition of Done

At task level: approved scope implemented, regression/test evidence fresh, acceptance mapped, scope diff valid, independent review evidence and authorized acceptance at tested ref, integrated into designated branch. At change level: all required tasks integrated, behavior and spec deltas reconciled, final PR reviewed/accepted/merged, archive present, tracker status synchronized or pending reconciliation clearly reported. A blocked or partially verified attempt is never Done.
