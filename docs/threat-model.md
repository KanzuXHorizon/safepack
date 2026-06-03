# Threat Model

## In Scope

- npm package versions with risky lifecycle scripts.
- package contents that reference secret paths, shell download tools, dynamic execution, or process spawning.
- fresh package versions that deserve extra review.
- GitHub Actions workflows that mix `pull_request_target`, checkout of fork-controlled code, dependency cache, and OIDC publishing permissions.
- unpinned action references.
- known npm vulnerabilities surfaced by OSV when `scan --osv` is enabled.
- artifact deltas between npm package versions, including new scripts, new dependencies, and large file changes.
- registry signature and npm provenance verification through the official npm CLI.

## Out of Scope for Phase 1

- Full malware reverse engineering.
- Detecting every obfuscated payload.
- Reproducible build verification.
- Sigstore/Cosign verification.
- PyPI, Docker, Maven, NuGet, and other ecosystems.
- Production policy server or dashboard.

## Boundary

Tests must use synthetic fixtures. Do not fetch or execute known live malware as part of demos, tests, or CI.
