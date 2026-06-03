# Policy

SafePack uses deterministic policy to decide `allow`, `warn`, or `block`.

Default policy lives in code. User overrides can be placed in `safepack.policy.json`.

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

AI summaries may explain findings in future phases, but they must not change policy decisions in Phase 1.

