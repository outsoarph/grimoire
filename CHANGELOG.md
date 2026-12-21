# Changelog

This file records draft changes. It does not announce a published package or release.

## 0.1.0-draft — release candidate blocked

### Included in the repository

- Local TypeScript/Node CLI commands for initialization, status, diagnostics, skill installation, and archive application against synthetic acceptance and verification fixtures.
- Synthetic greenfield and brownfield golden workflows, policy failure cases, and read-only CI checks.
- A fake runtime used by mission and isolation tests.

### Verification evidence

- The full local TypeScript test suite passed 129/129 tests under Node 24.24.0; its toolchain contract test used Python 3.12.16 and Git in a disposable container.
- GitHub Actions Bootstrap validation run [#55](https://github.com/outsoarph/grimoire/actions/runs/50723710165) passed `bootstrap-ci`, `contract`, and `golden` on main commit `b6b0d49db090ec87ca13c59b0b108399c63296cf`.
- Fake-runtime results are synthetic adapter contract evidence. They do not establish compatibility with Codex.

### Runtime and release status

The current `CodexRuntimeAdapter` reports unavailable and throws without starting a process. The registered `runtime-smoke` check returns `not-run` because no authorized configured runtime exists. No real Codex smoke or verifiable runtime receipt is available, so no Codex compatibility claim is made and release readiness remains blocked. The package stays private at `0.1.0-draft`; no tag or publication is authorized by this changelog.

## Initial public design baseline

This historical entry describes the first public design snapshot, not a software release.

- Adopted the Apache-2.0 license and public development direction.
- Established the initial architecture, technical specification, Constitution, command registry, schemas, and examples.
- Published the evidence-gated roadmap and foundation proposal.
- Documented contribution, conduct, security reporting, and third-party provenance expectations.
- Ratified the Constitution through the owner-reviewed foundation PR #2.
