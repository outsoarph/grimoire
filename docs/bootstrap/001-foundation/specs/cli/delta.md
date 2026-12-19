# Capability delta: cli

**Revision 2 · ADDED**. Grimoire framework baseline is greenfield (no verified executable behavior). These requirements represent the proposed v0.1 foundation scope; reconcile accepted behavior into living specs only upon final integration. Requirement text retains the matching v0.1 rows of the [technical specification](../../../../03-technical-specification.md); scenarios clarify observable acceptance. The reviewed delta governs this change, not a shipped claim.

## ADDED Requirements

### REQ-CLI-001 — Foundation requirement

Every Grimoire-owned public executable and skill identifier matches grim-<verb>; unknown commands or flags produce actionable errors.

- **Scenario S-001:** Given installed commands and skill identifiers, then all Grimoire-owned names match grim-<verb>; unknown commands and flags report actionable errors.

### REQ-CLI-002 — Foundation requirement

Consistent --help, --json, --repo, and where applicable --dry-run; stable output envelope and documented exit codes; noninteractive mode never blocks awaiting hidden input.

- **Scenario S-001:** Given supported flags and an invalid or blocked request in noninteractive mode, then return a documented exit code/envelope without hidden input; dry-run is nonmutating where applicable.

### REQ-CLI-003 — Foundation requirement

Skill installation backs up or refuses collisions, records version/hash manifest, supports safe upgrades, and leaves non-owned files untouched.

- **Scenario S-001:** Given existing non-owned or conflicting skill files, then preserve them by refusal or explicit backup; owned installs/upgrades record version and hash.

