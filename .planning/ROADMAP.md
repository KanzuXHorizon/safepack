# SafePack Roadmap

## Phase 1: Working npm Quarantine CLI

Goal: Build a usable local CLI that checks and optionally installs npm packages through static analysis, Docker quarantine, policy scoring, and GitHub Actions audit.

Deliverables:

- TypeScript CLI skeleton.
- npm package resolver and tarball inspector.
- Static analyzer for lifecycle scripts, suspicious imports, obfuscation, secret path references, and recent publish signals.
- Docker sandbox runner for quarantine installs.
- Policy engine and explainable report model.
- `scan` for lockfile/project dependency checks.
- `gha audit` for workflow risks around `pull_request_target`, cache, OIDC, and unpinned actions.
- Tests and fixtures for benign and malicious package shapes.

Verification:

- Unit tests pass.
- Build passes.
- CLI help works.
- Fixture package with postinstall is blocked.
- Fixture workflow with PR target plus release cache restore is high risk.

## Phase 2: Artifact Integrity and Provenance

Goal: Detect releases that look legitimate at registry level but diverge from source or expected provenance.

Deliverables:

- npm tarball diff against previous safe version.
- source tag lookup and build-from-source experiment.
- npm provenance inspection.
- Sigstore/Cosign verification adapter for supported artifacts.
- report section for provenance limits and confidence.

## Phase 3: CI and PR Gate

Goal: Make SafePack useful in real repositories.

Deliverables:

- GitHub Action wrapper.
- PR comment report.
- baseline file for accepted risks.
- SARIF or JSON artifact output.
- optional OSV-Scanner integration for known vulnerabilities.

## Phase 4: Multi-ecosystem Expansion

Goal: Extend beyond npm while preserving the quarantine model.

Deliverables:

- PyPI package analyzer.
- Docker image digest/signature policy.
- GitHub Actions dependency graph scanner.
- project dashboard prototype if CLI usage proves useful.

## Phase 5: Optional AI Risk Assistant

Goal: Use AI to summarize evidence and help humans review ambiguous packages, without replacing deterministic gates.

Deliverables:

- local model adapter.
- Google Vertex adapter.
- prompt redaction and evidence-only context builder.
- strict audit logging.

