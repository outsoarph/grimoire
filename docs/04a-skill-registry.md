# Skill registry additions

This supplements the [foundation registry](04-command-registry.md) without changing its reviewed snapshot.

| Command | Type | Release | Purpose / input | Output and gate |
|---|---|---|---|---|
| grim-implement | S | draft | --change with exactly one of --task, --eligible, --resume | [Supervised engineering changes and evidence](../skills/README.md#supervised-implementation) within approved scope |

## Upstream-first composition (proposed refinement)

The proposed upstream-first composition refinement ([ADR-0005](decisions/ADR-0005-integrated-default.md)) changes no command name, flag, artifact schema or installer collision behavior. For managed skill upgrades, package precedence is limited to unchanged owned files; for delegated methodology, precedence is limited to reviewed, authorized contributions. No dependency activation is implied.
