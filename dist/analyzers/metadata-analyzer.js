export function analyzePackageMetadata(metadata) {
    if (metadata.source !== "registry") {
        return [];
    }
    const evidence = [];
    if (!metadata.repository) {
        evidence.push({
            ruleId: "metadata.missingRepository",
            severity: "medium",
            score: 10,
            message: "Registry package metadata does not declare a source repository.",
            location: "registry:repository",
            remediation: "Review package provenance manually before adopting.",
        });
    }
    if (!metadata.publishTime) {
        evidence.push({
            ruleId: "metadata.missingPublishTime",
            severity: "medium",
            score: 10,
            message: "Registry package metadata does not include publish time for this version.",
            location: "registry:time",
            remediation: "Treat missing publish time as weak provenance evidence.",
        });
    }
    if ((metadata.maintainers?.length ?? 0) === 0) {
        evidence.push({
            ruleId: "metadata.missingMaintainers",
            severity: "medium",
            score: 10,
            message: "Registry package metadata does not list maintainers.",
            location: "registry:maintainers",
            remediation: "Review package identity before adopting.",
        });
    }
    if (metadata.tarballUrl && !metadata.tarballUrl.startsWith("https://registry.npmjs.org/")) {
        evidence.push({
            ruleId: "metadata.nonRegistryTarball",
            severity: "medium",
            score: 20,
            message: "Registry metadata points to a tarball outside the npm registry.",
            location: "registry:dist.tarball",
            remediation: "Verify alternate tarball source before installing.",
        });
    }
    return evidence;
}
