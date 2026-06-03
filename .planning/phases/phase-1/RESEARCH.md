# Phase 1 Research

## Why This Phase

The current repo has no code. A practical first phase must create a working CLI skeleton and enough detection logic to demonstrate real utility against modern supply-chain shapes.

## Evidence-backed Design Choices

1. npm first.
   The user seed and current incidents focus on npm. npm also exposes metadata and tarballs that are easy to inspect before host install.

2. Docker quarantine is core.
   The product value is not just "audit known CVEs". It is preventing untrusted lifecycle scripts from touching the host.

3. GitHub Actions audit belongs in MVP.
   TanStack-style incidents show that legitimate OIDC publishing and provenance can still be abused when cache and PR trust boundaries are wrong.

4. Provenance is evidence, not absolute truth.
   Phase 2 should inspect provenance and source reproducibility, but Phase 1 should already avoid treating "published by trusted workflow" as safe by itself.

5. AI is advisory only.
   Local or Vertex AI can summarize evidence later. Phase 1 should create a clean evidence model first.

## Existing Tools to Integrate Later

- OSV-Scanner for known vulnerability checks.
- Sigstore/Cosign for signature and attestation verification.
- OpenSSF Scorecard or Socket-style signals for package/repo posture.

Do not block Phase 1 on these integrations. Build adapter boundaries and keep the first implementation local and testable.

## Fixture Strategy

Create local test fixtures instead of pulling live malicious packages:

- benign package with no scripts.
- package with `postinstall`.
- package with `child_process`.
- package with `.env` or `.npmrc` string references.
- package with minified/encoded payload-like content.
- workflow with safe `pull_request`.
- workflow with unsafe `pull_request_target` plus checkout of PR head.
- workflow with release OIDC and cache restore.

