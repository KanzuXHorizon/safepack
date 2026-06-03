# Research: SafePack Supply-chain Firewall

Date: 2026-06-03

## Inputs

- User-provided product seed in pasted attachment.
- Repo inspection by main agent and subagents.
- Current public sources for recent npm and GitHub Actions supply-chain incidents.

## Local Evidence

The repo is empty except `.git` and `.serena`. There is no source, manifest, README, tests, or docs. Planning therefore treats SafePack as greenfield.

Subagent consensus:

- GSD researcher: bootstrap project/GSD artifacts first.
- Code explorer: no architecture can be mapped yet.
- Security reviewer: security requirements must be designed before code.
- E2E verifier: no app commands exist; create verification loops in plan.
- Architect: use a vertical MVP and avoid overbuilding.

## Current Public Evidence

Microsoft reported that on March 31, 2026, malicious Axios versions `1.14.1` and `0.30.4` injected `plain-crypto-js@4.2.1`, which used install-time behavior to retrieve RAT payloads. This validates SafePack Layer 1: tarball inspection, dependency delta analysis, lifecycle-script detection, sandbox install, and fresh-version policy.

Source: https://www.microsoft.com/en-us/security/blog/2026/04/01/mitigating-the-axios-npm-supply-chain-compromise/

Endor Labs described a May 11, 2026 TanStack incident where 84 malicious versions across 42 packages were published with valid provenance from a legitimate workflow chain. The reported chain involved `pull_request_target`, cache poisoning across a fork/base trust boundary, and OIDC token extraction from runner memory. This validates SafePack Layer 2 and 3: artifact integrity and GitHub Actions audit, not only package reputation.

Source: https://www.endorlabs.com/learn/how-a-misconfigured-ci-workflow-became-an-npm-supply-chain-compromise

GitHub's Actions hardening docs recommend pinning third-party actions to full-length commit SHAs to make action references immutable. This supports a `gha audit` rule for unpinned actions.

Source: https://docs.github.com/en/actions/reference/security/secure-use

npm trusted publishing docs show OIDC publishing needs `id-token: write` and explicitly set `package-manager-cache: false` in the GitHub Actions example. This supports a release-workflow rule that treats OIDC plus cache restore as high risk unless intentionally justified.

Source: https://docs.npmjs.com/trusted-publishers/

OSV-Scanner can scan project source and lockfiles for known dependency vulnerabilities. This should be integrated as a known-vulnerability signal, but not treated as sufficient for zero-day malicious releases.

Source: https://google.github.io/osv-scanner/usage/scan-source

Sigstore/Cosign can verify signatures and attestations for supported artifacts. SafePack should use this as an evidence source, while making clear that a valid signature/provenance can still be produced by a compromised legitimate workflow.

Source: https://docs.sigstore.dev/cosign/verifying/verify/

## Product Inference

SafePack is most useful if it combines three layers:

1. Consumer install protection: quarantine installs, static artifact analysis, behavior capture, fresh-version delay, policy gates.
2. Artifact integrity protection: tarball diffs, source/tag comparison, provenance and signature evidence.
3. Maintainer CI protection: GitHub Actions audit for pwn-request, cache, OIDC, unpinned actions, and release-job risk.

## Key Risk Rules for MVP

- Block if package has install lifecycle scripts and policy disallows them.
- Warn or block if package version is newer than configured minimum age.
- Warn if a dependency was newly added in a patch release.
- Block if tarball contains obvious secret path access patterns such as `.npmrc`, `.ssh`, or `.env`.
- Block if static content uses high-risk primitives such as `child_process`, `eval`, encoded command execution, or suspicious PowerShell/curl chains.
- High risk if GitHub Actions workflow uses `pull_request_target` and checks out PR head code.
- High risk if release workflow restores dependency cache before OIDC trusted publishing.
- Warn if actions are not pinned to full commit SHA.

## AI Research Note

AI can help explain ambiguous evidence to humans, especially with large diffs or minified code. It must not be the authority for blocking decisions in the core product. The MVP should expose an interface that can later support local LLMs or Google Vertex, but initial scoring should remain deterministic and testable.

