import { execa } from "execa";
export function repositoryUrl(repository) {
    if (typeof repository === "string")
        return repository;
    if (!repository || typeof repository !== "object")
        return undefined;
    const url = repository.url;
    return typeof url === "string" ? url : undefined;
}
export function normalizeRepositoryUrl(url) {
    return url
        .replace(/^git\+/, "")
        .replace(/^git:\/\//, "https://")
        .replace(/^git@github\.com:/, "https://github.com/")
        .replace(/\.git$/, "");
}
export function versionTagCandidates(version) {
    return [`v${version}`, version];
}
async function defaultTagRunner(repoUrl) {
    const result = await execa("git", ["ls-remote", "--tags", repoUrl], {
        reject: false,
        timeout: 20_000,
    });
    return {
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
    };
}
export async function inspectSourceTags(metadata, options = {}) {
    const repoUrl = repositoryUrl(metadata.repository);
    if (!repoUrl || !metadata.version)
        return [];
    const normalized = normalizeRepositoryUrl(repoUrl);
    const candidates = versionTagCandidates(metadata.version);
    try {
        const result = await (options.runner ?? defaultTagRunner)(normalized);
        if (result.exitCode !== 0) {
            return [{
                    ruleId: "provenance.sourceTagLookupFailed",
                    severity: "medium",
                    score: 15,
                    message: result.stderr || `git ls-remote exited with ${result.exitCode}.`,
                    location: normalized,
                    remediation: "Verify the source repository and tag manually.",
                }];
        }
        const found = candidates.find((tag) => result.stdout.includes(`refs/tags/${tag}`));
        if (found) {
            return [{
                    ruleId: "provenance.sourceTagFound",
                    severity: "low",
                    score: 0,
                    message: `Source tag candidate exists: ${found}`,
                    location: normalized,
                }];
        }
        return [{
                ruleId: "provenance.sourceTagMissing",
                severity: "medium",
                score: 30,
                message: `No expected source tag candidate was found: ${candidates.join(", ")}`,
                location: normalized,
                remediation: "Treat missing release tags as weak source-to-artifact provenance.",
            }];
    }
    catch (error) {
        return [{
                ruleId: "provenance.sourceTagLookupFailed",
                severity: "medium",
                score: 15,
                message: error instanceof Error ? error.message : String(error),
                location: normalized,
                remediation: "Verify the source repository and tag manually.",
            }];
    }
}
export function inspectPackageProvenance(metadata) {
    const evidence = [];
    if (metadata.source === "registry") {
        evidence.push({
            ruleId: "provenance.registryArtifact",
            severity: "low",
            score: 0,
            message: metadata.tarballUrl
                ? `Registry tarball URL is present for ${metadata.name}@${metadata.version ?? "unknown"}.`
                : `Registry metadata was resolved for ${metadata.name}@${metadata.version ?? "unknown"}, but no tarball URL was exposed.`,
            location: metadata.tarballUrl ? "registry:dist.tarball" : "registry:metadata",
            remediation: metadata.tarballUrl ? undefined : "Treat missing tarball URL as weak provenance evidence.",
        });
    }
    else {
        evidence.push({
            ruleId: "provenance.localArtifact",
            severity: "medium",
            score: 10,
            message: "Target is a local package directory, so registry provenance cannot be inspected.",
            remediation: "Use an npm package spec to inspect registry metadata and published artifact signals.",
        });
    }
    const repoUrl = repositoryUrl(metadata.repository);
    if (!repoUrl) {
        evidence.push({
            ruleId: "provenance.repositoryMissing",
            severity: "medium",
            score: 20,
            message: "Package metadata does not declare a source repository.",
            location: "package.json:repository",
            remediation: "Prefer packages with a reviewable source repository and release tags.",
        });
    }
    else {
        const normalized = normalizeRepositoryUrl(repoUrl);
        evidence.push({
            ruleId: "provenance.repositoryDeclared",
            severity: "low",
            score: 0,
            message: `Package declares source repository: ${normalized}`,
            location: "package.json:repository",
        });
        if (metadata.version) {
            evidence.push({
                ruleId: "provenance.sourceTagCandidates",
                severity: "low",
                score: 0,
                message: `Expected source tag candidates: ${versionTagCandidates(metadata.version).join(", ")}`,
                location: normalized,
                remediation: "Verify one candidate exists and matches the published tarball before treating provenance as strong.",
            });
        }
    }
    const maintainerCount = metadata.maintainers?.length ?? 0;
    if (metadata.source === "registry" && maintainerCount === 0) {
        evidence.push({
            ruleId: "provenance.maintainersMissing",
            severity: "medium",
            score: 10,
            message: "Registry metadata did not expose package maintainers.",
            location: "registry:maintainers",
            remediation: "Treat missing maintainer metadata as weak identity evidence.",
        });
    }
    else if (maintainerCount > 0) {
        evidence.push({
            ruleId: "provenance.maintainersPresent",
            severity: "low",
            score: 0,
            message: `Registry metadata lists ${maintainerCount} maintainer(s).`,
            location: "registry:maintainers",
        });
    }
    evidence.push({
        ruleId: "provenance.confidenceNote",
        severity: "low",
        score: 0,
        message: "Provenance confidence is evidence-based, not a safety guarantee.",
        remediation: "Combine this report with diff, static analysis, sandbox results, OSV, and workflow audit evidence.",
    });
    return evidence;
}
