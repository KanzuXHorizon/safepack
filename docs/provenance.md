# Provenance and Registry Signatures

SafePack uses the official npm verifier for project-level signature and provenance checks:

```bash
safepack scan . --signatures
```

Internally this runs:

```bash
npm audit signatures --json
```

To request full attestation bundles from npm:

```bash
safepack scan . --signatures --include-attestations
```

Important limits:

- Valid provenance does not prove a package is non-malicious.
- Missing provenance does not prove compromise.
- A compromised trusted workflow can still produce valid-looking provenance.
- SafePack treats signatures/provenance as one evidence layer alongside static analysis, artifact diff, lockfile scan, OSV, sandbox behavior, and GitHub Actions audit.

Official npm docs describe this flow in `npm audit signatures` and npm provenance documentation.

## Package Provenance Inspection

Use `provenance inspect` for a package-level provenance report:

```bash
safepack provenance inspect zod@4.1.13 --json
safepack provenance inspect zod@4.1.13 --check-tags --json
```

This reports:

- whether registry artifact metadata was resolved.
- whether a source repository is declared.
- likely source tag candidates such as `v1.2.3` and `1.2.3`.
- maintainer metadata presence when registry metadata exposes it.
- an explicit confidence note.

This command does not yet prove source-to-tarball reproducibility. Treat tag candidates as the next thing to verify, not as proof.

## Source Artifact Comparison

Use `compare-source` when you have a prepared source/build artifact directory to compare with the published package:

```bash
safepack provenance compare-source zod@4.1.13 --source ./prepared-zod-artifact --json
```

SafePack compares file paths and SHA-256 hashes without running build scripts. Raw source repositories often contain extra files; strongest confidence comes from comparing against a controlled build output directory.

## Cosign Adapter

Use `cosign` when you have a blob signature or bundle:

```bash
safepack provenance cosign ./artifact.tgz --signature ./artifact.tgz.sig --certificate-identity "https://github.com/org/repo/.github/workflows/release.yml@refs/heads/main" --certificate-oidc-issuer "https://token.actions.githubusercontent.com"
```

If `cosign` is not installed, SafePack reports `cosign.toolUnavailable` instead of treating it as a signature mismatch.
