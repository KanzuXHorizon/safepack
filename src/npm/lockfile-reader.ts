import { existsSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import type { Evidence } from "../report/evidence.js";

export interface LockfileSummary {
  path: string;
  type: "package-lock" | "pnpm-lock" | "yarn-lock";
  packageCount: number;
}

export interface LockedPackage {
  name: string;
  version: string;
  path: string;
  resolved?: string;
  integrity?: string;
  hasInstallScript?: boolean;
}

interface PackageLockEntry {
  version?: string;
  resolved?: string;
  integrity?: string;
  hasInstallScript?: boolean;
}

function reportPath(filePath: string): string {
  const relativePath = relative(process.cwd(), filePath);
  return (relativePath || filePath).replaceAll("\\", "/");
}

function packageNameFromPackagePath(packagePath: string): string | undefined {
  if (!packagePath.startsWith("node_modules/")) return undefined;
  const parts = packagePath.split("node_modules/").filter(Boolean);
  const last = parts[parts.length - 1];
  if (!last) return undefined;
  const segments = last.split("/");
  return last.startsWith("@") ? `${segments[0]}/${segments[1]}` : segments[0];
}

export function readLockfileSummary(projectPath: string): LockfileSummary[] {
  const root = resolve(process.cwd(), projectPath);
  const results: LockfileSummary[] = [];

  const packageLock = join(root, "package-lock.json");
  if (existsSync(packageLock)) {
    const parsed = JSON.parse(readFileSync(packageLock, "utf8")) as { packages?: Record<string, unknown> };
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

export function readLockfileEvidence(projectPath: string): Evidence[] {
  const root = resolve(process.cwd(), projectPath);
  const evidence: Evidence[] = [];
  const packageLock = join(root, "package-lock.json");

  if (!existsSync(packageLock)) {
    return evidence;
  }

  const parsed = JSON.parse(readFileSync(packageLock, "utf8")) as { packages?: Record<string, PackageLockEntry> };
  for (const [packagePath, entry] of Object.entries(parsed.packages ?? {})) {
    if (packagePath === "") continue;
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

export function readPackageLockPackages(projectPath: string): LockedPackage[] {
  const root = resolve(process.cwd(), projectPath);
  const packageLock = join(root, "package-lock.json");

  if (!existsSync(packageLock)) {
    return [];
  }

  const parsed = JSON.parse(readFileSync(packageLock, "utf8")) as { packages?: Record<string, PackageLockEntry> };
  const packages: LockedPackage[] = [];

  for (const [packagePath, entry] of Object.entries(parsed.packages ?? {})) {
    const name = packageNameFromPackagePath(packagePath);
    if (!name || !entry.version) continue;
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
