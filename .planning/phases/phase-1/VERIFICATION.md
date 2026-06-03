# Phase 1 Verification Plan

## Minimum Local Loop

Run after implementation:

```bash
npm install
npm test
npm run typecheck
npm run build
node ./dist/cli.js --help
```

## Behavioral Smoke Tests

```bash
node ./dist/cli.js check ./tests/fixtures/packages/benign
node ./dist/cli.js check ./tests/fixtures/packages/postinstall
node ./dist/cli.js check ./tests/fixtures/packages/secret-paths --json
node ./dist/cli.js gha audit ./tests/fixtures/workflows
node ./dist/cli.js check ./tests/fixtures/packages/postinstall --strict
```

Expected:

- benign fixture is low risk.
- postinstall fixture is high or block.
- secret-path fixture has explicit evidence.
- unsafe workflow fixture reports `pull_request_target`, cache/OIDC, or unpinned-action risks.
- strict mode exits non-zero for warn/block according to policy.

## Optional Sandbox Loop

Run only if Docker is available:

```bash
docker version
node ./dist/cli.js check ./tests/fixtures/packages/postinstall --sandbox
```

Expected:

- sandbox uses a disposable container.
- no host home directory is mounted.
- report includes sandbox result or a clear unsupported warning.

## Security Review Gates

- Search source for accidental secret logging.
- Verify sandbox code does not mount `~`, `.ssh`, `.npmrc`, browser profiles, or project `.env`.
- Verify blocked install does not call host package manager.
- Verify GitHub Actions audit treats OIDC publish plus cache restore as high risk.
- Verify tests use synthetic fixtures, not live malicious packages.
- Verify reports redact token-like strings and private paths.
- Verify CI does not include publish credentials or release cache restore.

## CI Readiness Loop

When `.github/workflows/ci.yml` exists, inspect it before trusting it:

```bash
node ./dist/cli.js gha audit .github/workflows
```

Expected:

- CI workflow is low risk or findings are documented.
- There is no publish job in Phase 1.
- Any third-party action not pinned to full SHA is tracked as a known risk.

## Done Means

Phase 1 is complete only when the CLI can be built and run from a fresh checkout, and the documented fixtures demonstrate both npm package quarantine and GitHub Actions workflow audit.
