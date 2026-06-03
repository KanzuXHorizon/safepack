# SafePack State

## 2026-06-03

- Repo inspected by main agent and five subagents.
- Consensus: working tree is greenfield and contains no application code.
- User-provided seed context was supplied through the Codex session.
- Project direction selected: supply-chain firewall for npm plus GitHub Actions.
- Phase 1 selected as first implementation phase.

## Active Phase

Phase 1: Working npm Quarantine CLI.

## Known Blockers

- No existing source code to preserve.
- No package manager selected in repo yet.
- No remote repository configured.

## Decisions

- Start with CLI, not dashboard.
- Start with npm, not all ecosystems.
- Use deterministic policy as authority.
- Keep AI optional and advisory.
- Add GitHub Actions audit in MVP because TanStack-style failures are not caught by package reputation alone.

## Implementation Progress

### 2026-06-03 Phase 1 Wave 1/2 foundation

Completed:

- Bootstrapped Node 24 TypeScript CLI project.
- Added exact npm dependency lockfile.
- Added commands: `check`, `install`, `scan`, `gha audit`, `policy explain`.
- Added deterministic policy engine, JSON/text reports, and exit-code handling.
- Added local npm fixture static analyzer for install scripts, secret path references, child process usage, dynamic execution, shell download hints, and encoded payload hints.
- Added GitHub Actions audit for `pull_request_target`, checkout of PR head, OIDC plus dependency cache, and unpinned action refs.
- Added synthetic fixtures and Vitest tests.
- Added docs for threat model, policy, GHA audit, sandbox, AI, limitations, and release hygiene.
- Added pinned-SHA GitHub Actions CI workflow and verified SafePack's own GHA audit allows it.

Verification passed:

- `npm audit --audit-level=high`
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run smoke`
- `node ./dist/cli.js check ./tests/fixtures/packages/benign`
- `node ./dist/cli.js check ./tests/fixtures/packages/postinstall --json`
- `node ./dist/cli.js gha audit ./tests/fixtures/workflows --json`
- `node ./dist/cli.js gha audit .github/workflows --strict`
- `node ./dist/cli.js scan . --json`

Still incomplete:

- Docker sandbox execution was later verified after Docker Desktop was started.
- Remote npm package extraction is implemented through `pacote` and covered by local deterministic tests plus live smoke checks.
- Safe install flow has dedicated dry-run/block tests and later gained `--ignore-scripts` host install hardening.
- Lockfile scan flags package-lock entries with install scripts, non-registry sources, and missing integrity metadata.
- Build-from-source verification and deeper Sigstore/Cosign linkage remain future Phase 2 work.

### 2026-06-03 Phase 1 hardening continuation

Completed:

- Replaced Docker sandbox placeholder with a real Docker runner contract:
  - read-only package mount at `/package`.
  - network disabled.
  - Linux capabilities dropped.
  - `no-new-privileges` enabled.
  - npm cache isolated under `/tmp`.
- Added sandbox safety tests for Docker command arguments.
- Added `install --sandbox` option.
- Added install command tests for blocked package and benign dry-run behavior.
- Improved `scan` to inspect `package-lock.json` package entries:
  - `lockfile.installScript`
  - `lockfile.nonRegistrySource`
  - `lockfile.missingIntegrity`
- Added lockfile risk fixture and scan test.
- Corrected sandbox missing-tool exit behavior to return exit code `2`.

Verification passed:

- `npm run typecheck`
- `npm test` (7 files, 14 tests)
- `npm run build`
- `npm audit --audit-level=high`
- `npm run smoke`
- `node ./dist/cli.js gha audit .github/workflows --strict`
- `node ./dist/cli.js scan ./tests/fixtures/projects/lock-risk --json`
- `node ./dist/cli.js check ./tests/fixtures/packages/benign --sandbox --json` returned exit `2` as expected because Docker daemon was unavailable.

### 2026-06-03 Phase 1 OSV and metadata continuation

Completed:

- Added OSV batch API adapter for npm package/version queries.
- Added `scan --osv`.
- Added OSV completion evidence so reports show the API path ran even when no vulnerabilities are returned.
- Added OSV client tests with mocked `fetch`.
- Added registry metadata analyzer for weak provenance signals.
- Fixed `pacote` ESM import shape and validated live remote package materialization.
- Aggregated repeated static analyzer pattern hits per rule to avoid noisy false-positive score explosions.
- Added npm resolver tests for local package metadata and file listing.
- Added `docs/osv.md`.
- Added `.planning/phases/phase-1/COMPLETION-AUDIT.md`.

Verification passed:

- `npm audit --audit-level=high`
- `npm run typecheck`
- `npm test` (11 files, 21 tests)
- `npm run build`
- `npm run smoke`
- `node ./dist/cli.js check zod@4.1.13 --json` returned allow with one aggregated medium finding.
- `node ./dist/cli.js scan . --osv --json` completed OSV path and reported lockfile lifecycle-script evidence.
- `node ./dist/cli.js gha audit .github/workflows --strict`
- `node ./dist/cli.js check ./tests/fixtures/packages/postinstall --json`

### 2026-06-03 Phase 2-lite artifact diff continuation

Completed:

- Added `safepack diff <pkg@version>`.
- Added `--previous <spec>` support.
- Implemented artifact snapshots with SHA-256 file hashes.
- Added automatic previous-version resolution by npm packument publish time when `--previous` is omitted.
- Added evidence for:
  - added files.
  - removed files.
  - large changed-file counts.
  - added scripts.
  - changed scripts.
  - added dependencies.
- Added artifact diff docs.
- Added local diff fixtures, diff analyzer tests, and diff command tests.
- Added live smoke against `zod@4.1.13` vs `zod@4.1.12`.

Verification passed:

- `npm audit --audit-level=high`
- `npm run typecheck`
- `npm test` (13 files, 23 tests)
- `npm run build`
- `npm run smoke`
- `node ./dist/cli.js diff ./tests/fixtures/packages/diff-current --previous ./tests/fixtures/packages/diff-prev --json` returned block.
- `node ./dist/cli.js diff zod@4.1.13 --previous zod@4.1.12 --json` returned allow with review evidence.
- `node ./dist/cli.js gha audit .github/workflows --strict`

### 2026-06-03 npm signatures/provenance continuation

Completed:

- Added `scan --signatures`.
- Added `--include-attestations` passthrough for npm signature verification.
- Implemented wrapper for the official `npm audit signatures --json` verifier.
- Added evidence for:
  - `provenance.auditCompleted`
  - `provenance.invalidSignature`
  - `provenance.missingSignature`
  - `provenance.auditFailed`
- Added npm signature/provenance tests with mocked verifier output.
- Added `docs/provenance.md`.
- Updated README, limitations, and threat model docs.

Verification passed:

- `npm run typecheck`
- `npm test` (14 files, 27 tests)
- `npm run build`
- `node ./dist/cli.js scan . --signatures --json`
- `node ./dist/cli.js scan . --osv --signatures --json`
- `npm audit --audit-level=high`
- `npm run smoke`

### 2026-06-03 Phase 1 hardening audit continuation

Completed:

- Changed `safepack install` host installs to run `npm install --ignore-scripts` by default.
- Added install tests proving lifecycle scripts stay disabled for allowed installs and explicit risk overrides.
- Fixed policy package-name matching for scoped npm package specs such as `@scope/name@1.2.3`.
- Redacted report rendering for JSON and text outputs.
- Changed lockfile scan summary locations from absolute paths to workspace-relative report paths.
- Tightened email redaction so npm package specs are not accidentally redacted.
- Made malformed `npm audit signatures --json` output produce warning evidence instead of an internal scanner error.
- Updated README to reflect the runnable MVP status and SafePack-managed install behavior.

Verification passed:

- `npm test` (15 files, 35 tests)
- `npm run typecheck`
- `npm run build`
- `npm audit --audit-level=high`
- `npm run smoke`
- `node ./dist/cli.js gha audit .github/workflows --strict`
- `node ./dist/cli.js install ./tests/fixtures/packages/postinstall --dry-run --json` returned block with safe-install next action.
- `node ./dist/cli.js scan ./tests/fixtures/projects/lock-risk --json` returned block with relative lockfile location.
- `docker version --format "Client={{.Client.Version}} Server={{.Server.Version}}"` returned `Client=29.4.2 Server=29.4.2`.
- `node ./dist/cli.js check ./tests/fixtures/packages/benign --sandbox --json` returned allow with `sandbox.installCompleted`.
- `node ./dist/cli.js check ./tests/fixtures/packages/postinstall --sandbox --json` returned block with `install-script.postinstall` and `sandbox.installCompleted`.

### 2026-06-03 Phase 2/3 provenance and CI gate continuation

Completed:

- Added `safepack provenance inspect <target>`.
- Added package provenance evidence for:
  - registry/local artifact source.
  - declared source repository.
  - expected source tag candidates.
  - maintainer metadata presence.
  - explicit confidence limits.
- Added accepted-risk baseline support with audited `baseline.acceptedFinding` evidence.
- Added `--baseline <path>` to CI-facing report commands: `check`, `diff`, `scan`, `gha audit`, and `provenance inspect`.
- Added SARIF output support through `--sarif`.
- Added docs for provenance inspection, CI gates, SARIF output, and accepted-risk baselines.

Verification passed:

- `npm test` (18 files, 42 tests)
- `npm run typecheck`
- `npm run build`
- `npm audit --audit-level=high`
- `npm run smoke`
- `node ./dist/cli.js gha audit .github/workflows --strict`
- `node ./dist/cli.js check ./tests/fixtures/packages/benign --sandbox --json`
- `node ./dist/cli.js provenance inspect ./tests/fixtures/packages/benign --json`
- `node ./dist/cli.js scan ./tests/fixtures/projects/lock-risk --baseline ./tests/fixtures/projects/lock-risk/safepack.baseline.json --strict --json`
- `node ./dist/cli.js gha audit ./tests/fixtures/workflows --sarif` emitted SARIF 2.1.0 with 6 results and returned block exit code `1`.

### 2026-06-03 Phase 2 completion adapters and ERP scan

Completed:

- Added source tag lookup via `provenance inspect --check-tags` using `git ls-remote --tags`.
- Added `provenance compare-source <target> --source <path>` for source/build artifact SHA-256 comparison without running build scripts.
- Added optional `provenance cosign <artifact>` adapter around `cosign verify-blob`.
- Classified missing Cosign tooling as `cosign.toolUnavailable` instead of signature mismatch.
- Fixed `scan --signatures` to execute npm signature verification in the scanned project directory.
- Scanned `E:\OneDrive - Horizon Organization\Documents\GitHub\wms-epe-fast-erp` with SafePack.

Verification passed:

- `npm test` (20 files, 49 tests)
- `npm run typecheck`
- `npm run build`
- `npm audit --audit-level=high`
- `npm run smoke`
- `provenance compare-source` match and mismatch smoke tests.
- `provenance cosign ./package.json --json` returned `cosign.toolUnavailable` warning because Cosign is not installed.

ERP scan summary:

- `frontend` static check: block, critical, score 120.
- `frontend` lockfile scan: block, critical, score 90.
- `frontend --osv`: no additional known vulnerabilities beyond lockfile install-script findings.
- `frontend --signatures`: npm audit signatures completed with 0 invalid, 0 missing, 0 verified items.
- `.github/workflows` audit: block, critical, score 345 due to 23 unpinned GitHub Action references.
