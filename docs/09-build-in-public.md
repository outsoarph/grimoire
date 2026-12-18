# 09 — Build in public

**Status:** Public development direction and Apache-2.0 approved by the project owner on 2026-12-19. Implementation and technical ratification remain pending.

**Organization:** [outsoarph](https://github.com/outsoarph)  
**Repository:** [outsoarph/grimoire](https://github.com/outsoarph/grimoire)

Grimoire documents its engineering journey through public specification proposals, reviews, task graphs, implementation, test evidence, decisions and reconciled living specifications. Evidence includes unsuccessful experiments and limitations, not only announcements.

| Publish after review | Keep private or redact |
|---|---|
| Core source and public documentation | Customer code, confidential plans, data and credentials |
| Proposed and approved specifications, ADRs and roadmap | Private planning instructions, discussions and internal operational details |
| Sanitized issues, tasks, PRs, release notes and examples | Raw agent transcripts, sensitive logs and privileged runner configuration |
| Synthetic benchmark fixtures, methods, measured results and limitations | Vulnerability details before responsible disclosure |

The repository uses [Apache-2.0](../LICENSE). Review provenance and applicable licenses before incorporating any upstream material. See [THIRD_PARTY.md](../THIRD_PARTY.md).

## Public engineering workflow

1. Capture a public-safe request in an issue.
2. Discuss scope, submit a proposed specification or ADR and obtain maintainer review.
3. Publish implementation tasks only from validated, approved definitions; retain dependency edges.
4. Implement on scoped branches with reviewed, least-privilege CI.
5. Report current evidence and limitations. Human acceptance and protected integration remain distinct from automated checks.
6. Reconcile living specifications and archive the change; update release notes.

GitHub Issues and Projects track work, but specifications remain canonical in Git. A public issue, label, comment or PR never authorizes privileged agents, data disclosure or deployment.

## Launch controls

- Adopt a license, sanitize repository files and preserve the distinction between draft specifications and implemented behavior.
- Publish contribution, conduct, security and roadmap documents.
- Verify private vulnerability reporting with an administrator.
- Configure protected main, required reviews and deterministic CI checks before implementation. Use least-privilege workflow tokens and never run privileged jobs from unreviewed forks.
- Ratify the constitution and relevant ADRs; review the foundation change before creating implementation issues.
- Publish only measured and appropriately constrained benchmark results; no static audit is a runtime comparison.
- Document supported release versions and package distribution once CLI compatibility is verified.
