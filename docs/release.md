# Release Hygiene

SafePack should not publish packages in Phase 1.

Future release workflows must:

- avoid restoring untrusted dependency caches in publish jobs.
- treat `id-token: write` as sensitive.
- pin third-party actions to full commit SHAs where practical.
- run SafePack's own `gha audit` before release.

