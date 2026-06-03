# OSV Integration

`scan --osv` queries the public OSV API for known vulnerabilities in npm packages from `package-lock.json`.

SafePack sends only package name, ecosystem, and version:

```json
{
  "queries": [
    {
      "version": "1.0.0",
      "package": {
        "name": "left-pad",
        "ecosystem": "npm"
      }
    }
  ]
}
```

OSV evidence is useful for known vulnerability detection. It is not enough for fresh malicious releases, maintainer account takeovers, CI cache poisoning, or compromised trusted publishing flows.

Use OSV as one signal alongside static artifact analysis, sandbox behavior, lockfile policy, and GitHub Actions audit.

