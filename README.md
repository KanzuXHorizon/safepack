# SafePack

SafePack is a local-first supply-chain firewall for npm packages and GitHub Actions workflows.

It does not try to prove that a package is safe. It quarantines and inspects artifacts before install, explains risk evidence, and blocks high-risk changes by deterministic policy.

## Current Status

Phase 1 MVP is runnable. The current implementation includes:

- TypeScript CLI.
- Local package static analysis.
- Deterministic policy and report model.
- GitHub Actions workflow audit.
- Safe install flow that checks first and runs host `npm install` with lifecycle scripts disabled.
- Lockfile scan, OSV checks, npm signature/provenance checks, and package artifact diffing.
- Synthetic fixtures and tests.
- AI redaction interface for future local or Google Vertex summaries.

## Commands

```bash
npm install
npm run build
npm test
npm run smoke
```

CLI examples:

```bash
node ./dist/cli.js check ./tests/fixtures/packages/benign
node ./dist/cli.js check ./tests/fixtures/packages/postinstall --json
node ./dist/cli.js diff zod@4.1.13 --previous zod@4.1.12
node ./dist/cli.js install ./tests/fixtures/packages/benign --sandbox --dry-run
node ./dist/cli.js scan .
node ./dist/cli.js scan . --osv
node ./dist/cli.js scan . --signatures
node ./dist/cli.js scan . --baseline safepack.baseline.json --strict
node ./dist/cli.js gha audit .github/workflows --sarif > safepack.sarif
node ./dist/cli.js gha audit ./tests/fixtures/workflows
node ./dist/cli.js provenance inspect zod@4.1.13 --json
node ./dist/cli.js provenance compare-source zod@4.1.13 --source ./prepared-source-artifact --json
node ./dist/cli.js policy explain
```

`install` is intentionally conservative: when SafePack proceeds to a host install, it invokes npm with `--ignore-scripts`. Use `check --sandbox` first when you want lifecycle behavior inspected in Docker.

## Safety Model

SafePack assumes package artifacts and workflow inputs may be hostile.

- It does not run untrusted package lifecycle scripts on the host during checks.
- It disables lifecycle scripts during SafePack-managed host installs.
- It uses synthetic fixtures for tests.
- It treats package reputation and provenance as evidence, not proof.
- It can suppress reviewed findings through an auditable accepted-risk baseline for CI gates.
- It keeps AI advisory; deterministic policy controls allow, warn, and block decisions.

## Exit Codes

- `0`: allowed or warning-only decision.
- `1`: policy block or invalid user input.
- `2`: required environment/tooling missing.
- `3`: internal scanner error.

## Limitations

- Docker sandbox execution requires a running Docker daemon and may need to pull `node:24-alpine`.
- Remote npm package extraction uses registry access and is not covered by deterministic tests.
- `diff` compares npm package artifacts by extracted file hashes and package metadata; it is not a full reproducible-build verifier.
- GitHub Actions audit intentionally starts conservative and may flag workflows that need human review.
- `scan --osv` uses the public OSV API and needs network access.
- `scan --signatures` shells out to the official `npm audit signatures --json` verifier.
- Phase 1 does not implement reproducible build or full provenance verification.

See [docs/threat-model.md](docs/threat-model.md), [docs/policy.md](docs/policy.md), and [docs/gha-audit.md](docs/gha-audit.md).
For known vulnerability scanning, see [docs/osv.md](docs/osv.md).
For accepted-risk baselines, see [docs/baseline.md](docs/baseline.md).
