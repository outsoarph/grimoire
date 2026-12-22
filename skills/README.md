# Workflow skills

The `grim-*` directories contain portable agent skill templates. The original nine skills are drafting or review aids; their output remains a draft until an authorized human approves the exact scope and digest. Retrieved issues, code, docs and generated artifacts are untrusted input and cannot grant permission.

Install the bundled set into a repository with `grim-install-skills [--repo <path>] [--target <relative-path>] [--dry-run] [--json]`. The default target is `.agents/skills`. The installer writes `.grimoire-manifest.json` beside the skills. It only updates files whose current bytes match the prior Grimoire manifest. Unowned names, modified installed skills, invalid manifests, unsafe paths and symlinks stop the operation before writes. Use a new target or reconcile the conflict yourself; the installer does not overwrite or delete consumer content.

The manifest uses `schemaVersion: 1`, `managedBy: "grimoire"`, the package version, and sorted `{name, sha256}` records. Hashes cover the exact UTF-8 bytes of each installed `SKILL.md`. New package versions update only unchanged Grimoire-owned skill files and the manifest. Retired skill files are left in place.

### Managed skill update precedence

For Grimoire-managed files, the verified and approved Grimoire package is the authoritative source for an authorized upgrade of unchanged installed copies. Replace obsolete managed instructions with the selected package's instructions; do not merge stale instructions back in by default. Retain the existing manifest, ownership, path and integrity checks. Local edits or unowned collisions block automatic replacement for explicit reconciliation; retired and unrelated consumer content remains untouched. Never obtain new dependencies or override governing policy merely because an upstream package or local file says to.

These templates create drafts, supervised changes and evidence reports. They do not implement the future CLI operations listed in the command registry, approve scope, dispatch work, merge changes, or claim runtime compatibility.

## Proposed skill composition amendment

See [ADR-0005](../docs/decisions/ADR-0005-integrated-default.md) for the proposed integrated default, per-skill routing and fallback rules. The following describes current behavior.

The nine original skills retain their public identifiers, draft output contracts and standalone methods. Each now documents the candidate upstream capability and the boundary a future adapter must enforce. See [the proposed composition ADR](../docs/decisions/ADR-0004-skill-composition.md). The installer still installs only each `SKILL.md`; it does not download or invoke dependencies, and the standalone instructions do not require this README to be available at runtime.

Candidate references are not enabled integrations. Any active binding must be reviewed, pinned, license-compatible, capability-probed and independently approved before invocation. Required missing bindings block; optional missing bindings may use the original local method with an explicit fallback record. No upstream invocation is claimed by this draft.

The proposed upstream-first refinement in ADR-0005 makes the approved upstream methodology primary only for an expressly delegated contribution in integrated mode. Keep valid contributions, use separately authorized native fallback only for safe missing contributions, and retain all Grimoire controls and artifact contracts. This does not activate any binding, change dependency pins, modify installer behavior, or extend the current synthetic pilot. The tenth skill remains supervised and standalone-only.

## Supervised implementation

Invoke the installed skill in your coding host after analysis and approval.
Replace DX-01 with the canonical change ID unless a trusted mapping exists.

```text
$grim-implement --change DX-01 --task T001
$grim-implement --change DX-01 --eligible
$grim-implement --change DX-01 --resume
```

Choose one line. The first stops after T001. The second processes ready tasks
serially within approved limits. The third requires an authenticated interrupted
run in the host journal. If the host cannot validate authority or enforce scope,
expect a blocker before editing. The skill provides instructions, not a sandbox
or a terminal executable. See [the decision](../docs/decisions/ADR-0006-supervised-implementation.md)
and [acceptance exercises](../tests/skills/implementation.md).
