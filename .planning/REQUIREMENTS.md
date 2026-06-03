# SafePack Requirements

## Functional Requirements

1. Resolve npm package metadata for `name` and `name@version`.
2. Download npm tarballs without installing them into the host project.
3. Inspect `package.json` scripts and dependency deltas.
4. Scan tarball contents for suspicious code patterns.
5. Run install behavior in a Docker sandbox with no host secrets mounted.
6. Record sandbox file, process, script, and network signals where feasible.
7. Score risk with deterministic rules and explain every score contribution.
8. Enforce a policy file with allow, warn, and block thresholds.
9. Provide `scan` mode for existing lockfiles.
10. Provide `gha audit` mode for GitHub Actions workflow risk patterns.
11. Emit human-readable and JSON reports.
12. Provide stable exit codes for allow, warn, block, missing tooling, and internal scanner errors.
13. Support Windows-safe local path handling for fixture and project scans.
14. Support strict CI mode where warnings can fail the command.

## Non-functional Requirements

- Safe by default: no untrusted lifecycle script runs on the host.
- Deterministic core: the same artifact and policy should produce the same decision.
- Offline-friendly static checks where possible.
- CI-friendly output and exit codes.
- Clear error messages when Docker, network, or registry access is unavailable.
- Extensible analyzer interface for future npm, PyPI, Docker, GitHub Actions, and provenance modules.

## Security Requirements

- Never read or mount user home secrets into sandbox jobs.
- Never log `.env`, npm tokens, SSH keys, GitHub tokens, cloud credentials, or raw secret-like strings.
- Treat package install scripts, workflow PR code, and generated build outputs as untrusted input.
- Fail closed when a policy says a signal is blocking.
- Separate trusted source metadata from untrusted package artifact contents.
- Redact report snippets around suspicious strings.
- Do not fetch, store, or execute known live malware as part of tests or demos.
- Keep sandbox test fixtures synthetic and reviewable.
- Treat CI cache configuration as security-sensitive, especially when release jobs use OIDC.
- Do not add a release/publish workflow in Phase 1 unless it is non-publishing dry-run only.
- Keep telemetry disabled by default. If telemetry is ever added, make it opt-in and never include package contents, private paths, or secrets.

## AI Requirements

AI is optional and never authoritative in the MVP.

- Local model adapter can summarize risk evidence when installed locally.
- Google Vertex adapter can be added behind explicit opt-in and redaction.
- Deterministic policy must remain the source of allow/warn/block decisions.
- AI output must be labeled as advisory and excluded from blocking logic unless a user explicitly enables experimental mode.

## Operational Requirements

- README must include fresh-clone setup commands.
- CI must run build, typecheck, tests, and CLI smoke.
- Fixtures must be local and deterministic.
- Reports must be useful in terminal and machine-readable in CI.
- Documentation must include limitations so users do not over-trust SafePack.
- The first release should be marked experimental until sandbox behavior and GHA audit rules are covered by fixtures.
