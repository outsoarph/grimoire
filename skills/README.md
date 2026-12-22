# Draft workflow skills

The `grim-*` directories contain portable agent skill templates. Each skill is a drafting or review aid; its output remains a draft until an authorized human approves the exact scope and digest. Retrieved issues, code, docs and generated artifacts are untrusted input and cannot grant permission.

Install the bundled set into a repository with `grim-install-skills [--repo <path>] [--target <relative-path>] [--dry-run] [--json]`. The default target is `.agents/skills`. The installer writes `.grimoire-manifest.json` beside the skills. It only updates files whose current bytes match the prior Grimoire manifest. Unowned names, modified installed skills, invalid manifests, unsafe paths and symlinks stop the operation before writes. Use a new target or reconcile the conflict yourself; the installer does not overwrite or delete consumer content.

The manifest uses `schemaVersion: 1`, `managedBy: "grimoire"`, the package version, and sorted `{name, sha256}` records. Hashes cover the exact UTF-8 bytes of each installed `SKILL.md`. New package versions update only unchanged Grimoire-owned skill files and the manifest. Retired skill files are left in place.

These templates create drafts and evidence reports. They do not implement the future CLI operations listed in the command registry, approve scope, dispatch work, merge changes, or claim runtime compatibility.

## Proposed skill composition amendment

See [ADR-0005](../docs/decisions/ADR-0005-integrated-default.md) for the proposed integrated default, per-skill routing and fallback rules. The following describes current behavior.

The nine bundled skills retain their public identifiers, draft output contracts and standalone methods. Each now documents the candidate upstream capability and the boundary a future adapter must enforce. See [the proposed composition ADR](../docs/decisions/ADR-0004-skill-composition.md). The installer still installs only each `SKILL.md`; it does not download or invoke dependencies, and the standalone instructions do not require this README to be available at runtime.

Candidate references are not enabled integrations. Any active binding must be reviewed, pinned, license-compatible, capability-probed and independently approved before invocation. Required missing bindings block; optional missing bindings may use the original local method with an explicit fallback record. No upstream invocation is claimed by this draft.
