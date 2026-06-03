# Accepted-Risk Baseline

SafePack baselines let CI suppress findings that were already reviewed.

Use baselines for pull request gates, not for host installs.

```bash
safepack scan . --baseline safepack.baseline.json --strict
safepack gha audit .github/workflows --baseline safepack.baseline.json --strict
```

Baseline format:

```json
{
  "acceptedFindings": [
    {
      "ruleId": "lockfile.nonRegistrySource",
      "location": "package-lock.json:packages.node_modules/example",
      "reason": "Reviewed internal git dependency.",
      "expiresOn": "2026-07-01"
    }
  ]
}
```

Matching rules:

- `ruleId` is required.
- `reason` is required.
- `target` is optional and must match the report target exactly when present.
- `location` is optional and must match the evidence location exactly when present.
- `expiresOn` is optional. Expired entries do not suppress findings.

Accepted findings are removed from risk scoring, but SafePack adds `baseline.acceptedFinding` evidence so the report remains auditable.
