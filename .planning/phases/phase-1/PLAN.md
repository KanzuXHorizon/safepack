# Phase 1 PLAN: Working npm Quarantine CLI

## Objective

Create a working SafePack MVP that is useful from the first run: npm package check/install through quarantine, project scan, GitHub Actions audit, policy scoring, and explainable reports.

## Completion Criteria

- `npm test` passes.
- `npm run build` passes.
- `npm run typecheck` passes.
- `npm run lint` passes if linting is configured in Task 1.
- `node ./dist/cli.js --help` works.
- `safepack check <fixture>` reports risk reasons.
- high-risk fixture package is blocked by default policy.
- `safepack gha audit tests/fixtures/workflows` flags unsafe `pull_request_target`, cache, OIDC, and unpinned action patterns.
- README documents install, commands, and limitations.

## Execution-ready Decisions

These choices are locked for Phase 1 unless implementation proves them wrong:

- Runtime: Node.js 24+, npm 11+.
- Language: TypeScript.
- Test runner: Vitest.
- CLI parser: Commander.
- Validation: Zod.
- YAML parser: `yaml`.
- Process runner: `execa`.
- npm registry/tarball access: prefer `pacote`; fall back to registry HTTP only if needed.
- Archive extraction: `tar`.
- Temp directories: `tmp` or Node `fs.mkdtemp`.
- Package manager for this repo: npm.

Initial scripts expected in `package.json`:

```json
{
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint .",
    "smoke": "node ./dist/cli.js --help"
  }
}
```

If ESLint setup would slow Phase 1, keep `lint` out of the first commit and document the omission in `README.md`.

## CLI Contract

Exit codes:

- `0`: allowed or warning-only decision.
- `1`: policy block, invalid user input, or failed command.
- `2`: environment/tooling missing, such as Docker required but unavailable.
- `3`: scanner internal error.

Output modes:

- default text output for humans.
- `--json` emits a stable report shape for CI.
- `--strict` makes warn-level findings exit non-zero.

Minimum JSON report shape:

```json
{
  "target": "package-or-path",
  "decision": "allow | warn | block",
  "riskLevel": "low | medium | high | critical",
  "score": 0,
  "evidence": [
    {
      "ruleId": "install-script.postinstall",
      "severity": "high",
      "score": 40,
      "message": "Package declares postinstall script",
      "location": "package.json:scripts.postinstall"
    }
  ],
  "nextActions": []
}
```

## Policy Contract

Default policy should be stored in code and user overrides should load from `safepack.policy.json`.

Minimum schema:

```json
{
  "maxRiskScore": 60,
  "warnRiskScore": 30,
  "blockInstallScripts": true,
  "minimumPackageAgeHours": 24,
  "allowPackages": [],
  "denyPackages": [],
  "rules": {
    "githubActions.requirePinnedActions": "warn",
    "githubActions.releaseCacheWithOidc": "block"
  }
}
```

Policy decisions must stay deterministic. AI summaries may explain evidence but must not change the decision in Phase 1.

## Fixture Contract

Tests must not use live malicious packages. Create local fixtures for:

- benign npm package.
- package with `postinstall`.
- package using `child_process`.
- package referencing `.env`, `.npmrc`, or `.ssh`.
- package with encoded/minified suspicious payload.
- safe GitHub Actions workflow.
- unsafe `pull_request_target` workflow that checks out PR head.
- release workflow with `id-token: write` and dependency cache restore.
- workflow with third-party actions not pinned to full commit SHA.

## Safety Boundaries

- Never run an unknown package lifecycle script on the host.
- Never mount user home, `.ssh`, `.npmrc`, browser profile, or project `.env` into Docker sandbox.
- Never fetch or execute known live malware for tests.
- Never print secret-like values without redaction.
- Windows paths must be supported because the current workspace is on Windows/OneDrive.

## Implementation Tasks

### Task 1: Bootstrap TypeScript CLI

Files:

- `package.json`
- `tsconfig.json`
- `src/cli.ts`
- `src/commands/index.ts`
- `README.md`

Work:

- Initialize npm project metadata.
- Add CLI entrypoint.
- Implement commands: `check`, `install`, `scan`, `gha audit`, `policy explain`.
- Add basic help text and JSON output switch.
- Add test/build scripts.
- Add Windows-safe path handling tests for local fixtures.

Verification:

```bash
npm install
npm run build
npm run typecheck
node ./dist/cli.js --help
```

### Task 2: npm Resolver and Tarball Inspector

Files:

- `src/npm/registry.ts`
- `src/npm/tarball.ts`
- `src/npm/package-metadata.ts`
- `src/report/evidence.ts`
- `tests/npm-resolver.test.ts`

Work:

- Resolve package metadata with `npm view` or registry HTTP API.
- Download tarball to a temp quarantine directory.
- Extract package files without running scripts.
- Parse package manifest and dependency lists.
- Capture publish time, scripts, dependencies, repository, maintainers when available.

Verification:

```bash
npm test -- npm-resolver
```

### Task 3: Static Analyzer

Files:

- `src/analyzers/static-analyzer.ts`
- `src/analyzers/rules.ts`
- `src/analyzers/file-patterns.ts`
- `tests/fixtures/packages/*`
- `tests/static-analyzer.test.ts`

Work:

- Detect lifecycle scripts: `preinstall`, `install`, `postinstall`, `prepare`.
- Detect high-risk primitives: `child_process`, `eval`, `Function(`, PowerShell, curl/wget, encoded command strings.
- Detect references to `.env`, `.npmrc`, `.ssh`, token-like environment names, and home-directory secret paths.
- Detect suspicious package age and unexpected dependency additions when previous version data is available.
- Produce evidence objects with severity and explanation.

Verification:

```bash
npm test -- static-analyzer
```

### Task 4: Policy Engine and Reports

Files:

- `src/policy/policy.ts`
- `src/policy/default-policy.ts`
- `src/policy/policy-loader.ts`
- `src/report/risk-report.ts`
- `src/report/render-text.ts`
- `src/report/render-json.ts`
- `safepack.policy.json`
- `tests/policy.test.ts`

Work:

- Define risk levels: low, medium, high, block.
- Convert evidence into scores and final decision.
- Support user policy overrides.
- Print clear reasons and next actions.
- Return useful exit codes: allow = 0, warn = 0 by default, block = non-zero.

Verification:

```bash
npm test -- policy
node ./dist/cli.js check ./tests/fixtures/packages/postinstall --json
```

### Task 5: Docker Sandbox Runner

Files:

- `src/sandbox/docker-runner.ts`
- `src/sandbox/sandbox-result.ts`
- `src/sandbox/network-log.ts`
- `tests/sandbox.test.ts`
- `docs/sandbox.md`

Work:

- Run package install inside a disposable Docker container.
- Do not mount host home, SSH, npm credentials, browser profiles, or project secrets.
- Use a temp working directory.
- Capture stdout/stderr, lifecycle script execution, exit code, and basic network/process indicators where feasible.
- Make Docker absence a clear warning, not a crash.

Verification:

```bash
npm test -- sandbox
node ./dist/cli.js check ./tests/fixtures/packages/postinstall --sandbox
```

### Task 6: Safe Install Flow

Files:

- `src/commands/install.ts`
- `src/npm/install-planner.ts`
- `src/npm/package-manager.ts`
- `tests/install-command.test.ts`

Work:

- `safepack install <pkg>` runs check first.
- If policy allows, install with the selected package manager.
- If policy blocks, do not run host install.
- Support `--dry-run`, `--json`, and `--allow-risk <reason>`.

Verification:

```bash
npm test -- install-command
```

### Task 7: Project Scan

Files:

- `src/commands/scan.ts`
- `src/npm/lockfile-reader.ts`
- `tests/scan-command.test.ts`

Work:

- Read `package-lock.json`, `pnpm-lock.yaml`, and `yarn.lock` when present.
- Report risky resolved packages and known metadata anomalies.
- Design OSV integration boundary but keep it optional if not available.

Verification:

```bash
npm test -- scan-command
```

### Task 8: GitHub Actions Audit

Files:

- `src/gha/workflow-loader.ts`
- `src/gha/workflow-rules.ts`
- `src/commands/gha-audit.ts`
- `tests/fixtures/workflows/*`
- `tests/gha-audit.test.ts`

Work:

- Parse workflow YAML.
- Detect `pull_request_target`.
- Flag checkout of PR head or fork-controlled refs under `pull_request_target`.
- Flag release jobs with `id-token: write`.
- Flag cache restore/save in publish jobs or cross-trust-boundary cache patterns.
- Flag unpinned third-party actions that are not full-length commit SHAs.
- Explain each finding in language a maintainer can act on.

Verification:

```bash
npm test -- gha-audit
node ./dist/cli.js gha audit tests/fixtures/workflows
```

### Task 9: AI Adapter Seam and Evidence Redaction

Files:

- `src/ai/evidence-summarizer.ts`
- `src/ai/redaction.ts`
- `tests/ai-redaction.test.ts`
- `docs/ai.md`

Work:

- Define an interface for optional risk summaries.
- Implement redaction helpers for tokens, env-like secrets, emails, and private paths.
- Do not call local models or Vertex in Phase 1 unless all deterministic checks are complete.
- Document how local/Vertex adapters can be added later.

Verification:

```bash
npm test -- ai-redaction
```

### Task 10: Repository CI and Release Hygiene

Files:

- `.github/workflows/ci.yml`
- `.gitignore`
- `.npmignore` or package `files` allowlist
- `docs/release.md`

Work:

- Add CI for build, typecheck, tests, and smoke command.
- Avoid cache restore in any future release/publish job unless explicitly reviewed.
- Pin third-party actions to full commit SHA where practical; if a tag is used temporarily, document it as a known risk.
- Make package publish impossible in Phase 1 unless explicitly configured later.

Verification:

```bash
npm run build
npm run typecheck
npm test
npm run smoke
```

### Task 11: Documentation and Threat Model

Files:

- `README.md`
- `docs/threat-model.md`
- `docs/limitations.md`
- `docs/policy.md`
- `docs/gha-audit.md`

Work:

- Document what SafePack catches and does not catch.
- Explain Axios-shaped package compromise and TanStack-shaped CI compromise as design cases.
- Document safe sandbox behavior.
- Document how AI can be added later without changing deterministic decisions.
- Document legal/ethical boundary: fixtures only, no live malware fetching or execution.

Verification:

```bash
npm run build
npm test
```

## Suggested Work Waves

Wave 1:

- Task 1
- Task 2
- Task 4 data model skeleton

Wave 2:

- Task 3
- Task 8
- Task 9 redaction seam
- Task 11 initial docs

Wave 3:

- Task 5
- Task 6
- Task 7
- Task 10
- final docs and verification

## Risk Register

- Docker behavior tracing can become too broad. Keep Phase 1 simple and document limits.
- Live registry tests can be flaky. Prefer local fixtures for CI and a small manual smoke against real packages.
- AI summary can distract from deterministic policy. Keep it out of Phase 1 implementation unless all core checks are done.
- GitHub Actions YAML parsing has edge cases. Start with common patterns and report unknowns conservatively.

## Plan Checker Notes

This plan achieves the phase goal because it creates a full vertical slice from command input to artifact inspection, policy decision, sandbox behavior, and CI workflow audit. It also includes tests and documentation for the exact incident classes that motivated the product.
