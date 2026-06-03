# SafePack Project Context

## One-line Goal

SafePack is a local-first supply-chain firewall for npm and GitHub Actions that quarantines package installs, explains risk, and blocks unsafe dependency changes before they reach a developer machine or CI pipeline.

## Current Repo State

As of 2026-06-03, the workspace at `E:\OneDrive - Horizon Organization\Documents\SafePack` is a greenfield Git repo. It has no application source, no tracked files, no package manifest, and no remote. The only discovered project metadata is `.serena/`.

This means the first useful deliverable is not a refactor. It is a real project bootstrap and Phase 1 implementation plan.

## Product Problem

Developers and small teams cannot reliably tell whether a package version, GitHub Action, or release artifact has become malicious at the exact moment they install or publish it. Traditional scanners catch known CVEs, but recent attacks show that malicious releases can be published through legitimate maintainer accounts or legitimate CI/OIDC workflows.

SafePack should reduce blast radius by assuming the artifact may be hostile until it has passed quarantine checks.

## Primary Users

- Solo developers and small teams installing npm dependencies.
- Maintainers who publish npm packages with GitHub Actions.
- Security-conscious teams that need a lightweight PR gate before adopting new dependencies.

## MVP Scope

The first working MVP supports:

- `safepack check <pkg[@version]>`
- `safepack install <pkg[@version]>`
- `safepack scan`
- `safepack gha audit`
- Local policy file.
- Static tarball inspection.
- Docker-based sandbox install.
- Risk report with allow, warn, or block decision.

## Out of Scope for MVP

- Commercial dashboard.
- Enterprise policy server.
- Multi-language package manager support.
- Full malware reverse engineering.
- AI-only decision making.
- Perfect reproducible builds for every package.

## Success Definition

SafePack is useful when it can catch or meaningfully warn on attacks shaped like:

- A popular package receives a malicious dependency or install hook.
- A package version is published very recently and changes risky metadata.
- A GitHub Actions workflow mixes `pull_request_target`, cache restore/save, and publish/OIDC permissions across trust boundaries.
- A release job restores a cache before trusted publishing.

