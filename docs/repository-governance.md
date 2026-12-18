# Repository governance baseline

**Observed:** 2026-12-19 · `outsoarph/grimoire`

The following GitHub repository settings were configured and verified through the administrator settings UI. This is a point-in-time operational record, not proof of the Grimoire framework's proposed runtime controls. No source or CLI is released.

## Default-branch protection

[grimoire-main-protection](https://github.com/outsoarph/grimoire/settings/rules/29927392) · Active, targets the default branch (`main` at configuration time).

- Pull requests required; one approving review required.
- Dismiss stale approvals when new commits are pushed.
- Require conversation resolution.
- Restrict branch deletion and block force pushes.
- No bypass actors.
- Retain GitHub's additional approval requirement for unattributed Copilot pull requests.

The constitution ratification specifically requires owner review and protected merge. Automated checks cannot substitute for a human approval. No agent should approve or merge its own proposal.

## Security and workflow settings

[Advanced Security](https://github.com/outsoarph/grimoire/settings/security_analysis):

- Private vulnerability reporting enabled.
- Dependency graph, Dependabot alerts and malware alerts enabled.
- Secret scanning and secret push protection enabled.
- Dependabot security update PRs are not enabled at this stage; alert monitoring is active.

[Actions](https://github.com/outsoarph/grimoire/settings/actions):

- Default workflow token scope is read-only for repository contents and packages.
- Workflows cannot create or approve pull requests.
- Approval required for external contributors' fork pull request workflows.
- Actions must be pinned to full-length commit SHAs.

## Pending before implementation

Create and validate deterministic CI workflows and required checks; configure code scanning when there is supported executable source. No non-existent status check or scanning tool is required by the ruleset. Review trusted execution, dependency policies, and technical specifications separately. Never treat the ability to merge a documentation PR as proof of runtime security or authorization to dispatch agents.

This record must be updated if repository settings change.
