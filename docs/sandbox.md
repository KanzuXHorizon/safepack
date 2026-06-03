# Sandbox

SafePack's sandbox model is a disposable Docker container that runs package install behavior away from host secrets.

The current sandbox command:

- mounts the inspected package read-only at `/package`.
- uses a fresh `/workspace`.
- disables network access.
- drops Linux capabilities.
- sets `no-new-privileges`.
- uses a tmpfs `/tmp`.
- runs `npm install /package --foreground-scripts`.

Sandbox must not mount:

- user home directories.
- SSH keys.
- `.npmrc`.
- browser profiles.
- production `.env` files.
- cloud credentials.

If Docker is unavailable, SafePack reports `sandbox.dockerUnavailable` and falls back to static-only evidence.
