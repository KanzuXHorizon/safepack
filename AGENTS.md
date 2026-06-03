# SafePack Agent Instructions

SafePack is a supply-chain firewall project for package consumers and maintainers. Prefer repo-local instructions over global defaults.

## Working Rules

- Treat this as a security-sensitive developer tool.
- Do not run untrusted package install scripts on the host machine during analysis.
- Prefer sandboxed execution, deterministic fixtures, and offline tarball inspection.
- Keep secrets out of logs, reports, fixtures, and screenshots.
- Pin dependencies and GitHub Actions by exact versions or full commit SHAs where practical.
- Before editing, inspect existing GSD planning artifacts in `.planning/`.
- After changes, run the smallest useful verification loop listed in the active phase plan.

## Project Priorities

1. Build a working CLI before building a dashboard.
2. Support npm first; design analyzers so PyPI, Docker, and GitHub Actions can be added later.
3. Detect artifact behavior and provenance anomalies, not only reputation.
4. Keep policy decisions explainable with evidence and risk reasons.
5. Make every blocked install actionable: show why it was blocked and what command is safe to run next.

## Security Gates

- No host `npm install <unknown>` for test packages.
- Docker sandbox must run without mounting home directories, SSH keys, npm tokens, browser profiles, or production env files.
- Release and CI workflows must not restore untrusted caches in jobs with publish credentials or OIDC `id-token: write`.
- Any AI integration must be optional, redacted, auditable, and fail closed to deterministic rules.

