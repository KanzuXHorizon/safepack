# CI Gate

SafePack commands support strict mode for CI:

```bash
safepack check zod@4.1.13 --strict
safepack scan . --osv --signatures --strict
safepack gha audit .github/workflows --strict
```

Use `--baseline` for reviewed findings:

```bash
safepack scan . --baseline safepack.baseline.json --strict
```

Use `--sarif` when a CI platform can ingest SARIF:

```bash
safepack gha audit .github/workflows --sarif > safepack.sarif
```

SARIF output is available on:

- `check`
- `diff`
- `install`
- `scan`
- `gha audit`
- `provenance inspect`

Do not use baselines as install approval. Baselines are for audited CI gates; SafePack-managed host installs still run npm with lifecycle scripts disabled.
