import { existsSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
function reportPath(filePath) {
    const relativePath = relative(process.cwd(), filePath);
    return (relativePath || filePath).replaceAll("\\", "/");
}
function packageNameFromPackagePath(packagePath) {
    if (!packagePath.startsWith("node_modules/"))
        return undefined;
    const parts = packagePath.split("node_modules/").filter(Boolean);
    const last = parts[parts.length - 1];
    if (!last)
        return undefined;
    const segments = last.split("/");
    return last.startsWith("@") ? `${segments[0]}/${segments[1]}` : segments[0];
}
export function readLockfileSummary(projectPath) {
    const root = resolve(process.cwd(), projectPath);
    const results = [];
    const packageLock = join(root, "package-lock.json");
    if (existsSync(packageLock)) {
        const parsed = JSON.parse(readFileSync(packageLock, "utf8"));
        results.push({
            path: reportPath(packageLock),
            type: "package-lock",
            packageCount: Object.keys(parsed.packages ?? {}).length,
        });
    }
    const pnpmLock = join(root, "pnpm-lock.yaml");
    if (existsSync(pnpmLock)) {
        results.push({
            path: reportPath(pnpmLock),
            type: "pnpm-lock",
            packageCount: readFileSync(pnpmLock, "utf8").split("\n  /").length - 1,
        });
    }
    const yarnLock = join(root, "yarn.lock");
    if (existsSync(yarnLock)) {
        results.push({
            path: reportPath(yarnLock),
            type: "yarn-lock",
            packageCount: readFileSync(yarnLock, "utf8").split("\n\n").filter(Boolean).length,
        });
    }
    return results;
}
export function readLockfileEvidence(projectPath) {
    const root = resolve(process.cwd(), projectPath);
    const evidence = [];
    const packageLock = join(root, "package-lock.json");
    if (!existsSync(packageLock)) {
        return evidence;
    }
    const parsed = JSON.parse(readFileSync(packageLock, "utf8"));
    for (const [packagePath, entry] of Object.entries(parsed.packages ?? {})) {
        if (packagePath === "")
            continue;
        const location = `package-lock.json:packages.${packagePath}`;
        if (entry.hasInstallScript) {
            evidence.push({
                ruleId: "lockfile.installScript",
                severity: "high",
                score: 30,
                message: `Locked package ${packagePath} declares install lifecycle scripts.`,
                location,
                remediation: "Review lifecycle scripts before allowing dependency updates.",
            });
        }
        if (entry.resolved && !entry.resolved.startsWith("https://registry.npmjs.org/")) {
            evidence.push({
                ruleId: "lockfile.nonRegistrySource",
                severity: "medium",
                score: 20,
                message: `Locked package ${packagePath} resolves outside the npm registry.`,
                location,
                remediation: "Verify git, file, tarball, or alternate-registry dependencies explicitly.",
            });
        }
        if (entry.resolved?.startsWith("https://registry.npmjs.org/") && !entry.integrity) {
            evidence.push({
                ruleId: "lockfile.missingIntegrity",
                severity: "medium",
                score: 15,
                message: `Locked registry package ${packagePath} is missing integrity metadata.`,
                location,
                remediation: "Regenerate the lockfile with integrity hashes.",
            });
        }
    }
    return evidence;
}
export function readPackageLockPackages(projectPath) {
    const root = resolve(process.cwd(), projectPath);
    const packageLock = join(root, "package-lock.json");
    if (!existsSync(packageLock)) {
        return [];
    }
    const parsed = JSON.parse(readFileSync(packageLock, "utf8"));
    const packages = [];
    for (const [packagePath, entry] of Object.entries(parsed.packages ?? {})) {
        const name = packageNameFromPackagePath(packagePath);
        if (!name || !entry.version)
            continue;
        packages.push({
            name,
            version: entry.version,
            path: packagePath,
            resolved: entry.resolved,
            integrity: entry.integrity,
            hasInstallScript: entry.hasInstallScript,
        });
    }
    return packages;
}
