# GitHub Actions Audit

SafePack audits workflow YAML for supply-chain patterns that are risky for maintainers.

Current rules:

- `githubActions.pullRequestTarget`: workflow uses `pull_request_target`.
- `githubActions.pullRequestTargetCheckoutHead`: `pull_request_target` workflow checks out PR head code.
- `githubActions.releaseCacheWithOidc`: job combines OIDC `id-token: write` with dependency cache usage.
- `githubActions.requirePinnedActions`: action reference is not pinned to a full commit SHA.

These rules are intentionally conservative. A finding means "review this trust boundary", not "this repository is compromised."

