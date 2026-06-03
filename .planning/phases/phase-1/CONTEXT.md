# Phase 1 Context

## Phase Goal

Build the first working SafePack MVP: a local TypeScript CLI that can inspect npm packages before install, run risky installs in Docker quarantine, score risk with deterministic policy, scan an existing project, and audit GitHub Actions workflows for cache/OIDC/pull_request_target risks.

## Product Contract

The CLI must let a user run:

```bash
safepack check zod
safepack check lodash@4.17.21 --json
safepack install zod
safepack scan .
safepack gha audit .github/workflows
```

The MVP is successful when SafePack can block a fixture package with a malicious-looking install script and flag a fixture GitHub Actions workflow with a TanStack-shaped cache/OIDC trust-boundary risk.

## Architecture Constraints

- TypeScript and Node.js CLI.
- Docker sandbox for behavior checks.
- No dashboard in Phase 1.
- Deterministic policy engine.
- AI adapters designed as interfaces only unless trivial advisory output is needed.
- No host install of untrusted packages.

## Suggested Repo Shape

```text
package.json
tsconfig.json
src/
  cli.ts
  commands/
  npm/
  analyzers/
  sandbox/
  policy/
  report/
  gha/
tests/
  fixtures/
docs/
  threat-model.md
```

## Phase 1 Non-goals

- Full source rebuild verification.
- PyPI or Docker ecosystem support.
- Cloud backend.
- Web dashboard.
- Automatic remediation commits.

