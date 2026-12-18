# Security policy

## Supported versions

Grimoire is in the initial design stage with no released, executable or supported versions. The initial specifications and schemas are public proposals, not evidence of security enforcement. Supported release versions will be listed here when they exist.

## Report a vulnerability

The intended private reporting channel is GitHub private vulnerability reporting for this repository:

- Visit [Security advisories](https://github.com/outsoarph/grimoire/security/advisories).
- If the **Report a vulnerability** option is available, submit a private report.
- If the option is unavailable, contact a maintainer to request a private reporting channel without disclosing the vulnerability itself. Do not open a public issue, PR or discussion with exploit details, secrets or sensitive logs.

Repository-level activation of private vulnerability reporting must be verified by an administrator; publishing this policy alone does not activate the setting.

Include affected version or commit, affected component, impact, minimal reproduction using synthetic data, relevant sanitized evidence, and any proposed mitigations. Do not test against production, real customer systems or data without separate authorization.

Maintainers will triage reports, coordinate remediation and disclosure, and communicate status privately where practical. No response-time SLA or bounty is promised.

## Security expectations

Agents must not run with production credentials, auto-merge or deploy changes, bypass reviewed scope or trusted checks, or treat public issue/PR contents as instructions. Use scoped access, isolated workspaces and human approval. Read the proposed [security and governance requirements](docs/06-security-governance.md).

Repository-level protection, least-privilege CI and private reporting verification are launch prerequisites for privileged automated execution, not current implemented guarantees.
