# Foundation baseline

**Mode:** greenfield framework implementation; existing public planning repository. **Pinned base:** `3874d70c9b23817731079027d122b88bf13a7f17` (constitution ratification merge, PR #1).

The base contains public documentation, proposed specifications, schema drafts, synthetic examples and governance settings documentation. There is no verified installed CLI, skill pack, local execution adapter or framework feature behavior. For this initial framework change, the living behavior catalog is explicitly empty. The draft technical specification is a design target, not a living baseline.

The original bootstrap directory is the canonical initial framework change bundle, not a second consumer change. Keep the existing public roadmap links stable during the bootstrapping phase. The future consumer artifact layout is `.grimoire/changes/<change-id>/`; migrate this bootstrap bundle only through a separately reviewed change once self-hosting is demonstrated. Do not maintain parallel copies.

The protected constitution is ratified. Repository settings are recorded in [repository governance](../../repository-governance.md). The proposed architecture and technical specification are relevant to the v0.1 design target; later-release behavior is explicitly out of scope. No execution receipt or runtime capability is inferred.
