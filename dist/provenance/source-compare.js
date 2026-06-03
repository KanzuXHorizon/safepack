import { materializePackageTarget } from "../npm/tarball.js";
import { snapshotFromMetadata } from "../diff/package-diff.js";
function summarizeList(items, max = 8) {
    if (items.length <= max)
        return items.join(", ");
    return `${items.slice(0, max).join(", ")} (+${items.length - max} more)`;
}
export async function comparePackageToSourceArtifact(target, sourcePath) {
    const currentMetadata = await materializePackageTarget(target);
    const sourceMetadata = await materializePackageTarget(sourcePath);
    const current = snapshotFromMetadata(target, currentMetadata);
    const source = snapshotFromMetadata(sourcePath, sourceMetadata);
    const evidence = [
        {
            ruleId: "sourceCompare.scope",
            severity: "low",
            score: 0,
            message: "Compared published/package artifact files with a caller-provided source artifact directory without running build scripts.",
            remediation: "Provide a prepared build output directory for stronger source-to-artifact confidence.",
        },
    ];
    if (current.name !== source.name) {
        evidence.push({
            ruleId: "sourceCompare.nameMismatch",
            severity: "high",
            score: 35,
            message: `Package names differ: artifact=${current.name}, source=${source.name}.`,
            location: "package.json:name",
            remediation: "Verify the source directory corresponds to the inspected package.",
        });
    }
    if (current.version && source.version && current.version !== source.version) {
        evidence.push({
            ruleId: "sourceCompare.versionMismatch",
            severity: "medium",
            score: 15,
            message: `Package versions differ: artifact=${current.version}, source=${source.version}.`,
            location: "package.json:version",
            remediation: "Compare against the exact source tag or prepared artifact for this version.",
        });
    }
    const currentFiles = new Set(current.files.keys());
    const sourceFiles = new Set(source.files.keys());
    const missingFromSource = [...currentFiles].filter((file) => !sourceFiles.has(file)).sort();
    const extraInSource = [...sourceFiles].filter((file) => !currentFiles.has(file)).sort();
    const changedFiles = [...currentFiles]
        .filter((file) => sourceFiles.has(file) && current.files.get(file) !== source.files.get(file))
        .sort();
    if (missingFromSource.length > 0) {
        evidence.push({
            ruleId: "sourceCompare.artifactFilesMissingFromSource",
            severity: "high",
            score: 40,
            message: `${missingFromSource.length} artifact file(s) were not present in source artifact: ${summarizeList(missingFromSource)}`,
            location: "artifact:file-list",
            remediation: "Review generated or injected files before trusting source-to-artifact linkage.",
        });
    }
    if (changedFiles.length > 0) {
        evidence.push({
            ruleId: "sourceCompare.changedFiles",
            severity: "high",
            score: 40,
            message: `${changedFiles.length} common file(s) differ by SHA-256: ${summarizeList(changedFiles)}`,
            location: "artifact:file-hash",
            remediation: "Rebuild from source in a controlled environment or inspect file diffs manually.",
        });
    }
    if (extraInSource.length > 0) {
        evidence.push({
            ruleId: "sourceCompare.extraSourceFiles",
            severity: "low",
            score: 0,
            message: `${extraInSource.length} source-only file(s) were present: ${summarizeList(extraInSource)}`,
            location: "source:file-list",
            remediation: "Source trees often contain files not published to npm; review only if unexpected.",
        });
    }
    if (missingFromSource.length === 0 && changedFiles.length === 0) {
        evidence.push({
            ruleId: "sourceCompare.artifactMatchesSource",
            severity: "low",
            score: 0,
            message: "Published/package artifact files all exist in the source artifact with matching SHA-256 hashes.",
            location: "artifact:file-hash",
        });
    }
    return evidence;
}
