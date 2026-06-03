# Artifact Diff

`safepack diff <pkg@version>` compares one npm package artifact against the previous published version.

You can also pass an explicit baseline:

```bash
safepack diff zod@4.1.13 --previous zod@4.1.12
```

Current checks:

- added files.
- removed files.
- large changed-file count.
- newly added scripts.
- changed scripts.
- newly added dependencies.

Artifact diff is meant to catch suspicious release deltas, especially when a package is published through a legitimate maintainer or CI path. It does not prove the package was built from source, and it does not replace full provenance or reproducible build verification.

