import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { relative } from "node:path";
import type { PackageMetadata } from "../npm/package-metadata.js";
import { listPackageFiles, materializePackageTarget, pacote } from "../npm/tarball.js";
import type { Evidence } from "../report/evidence.js";

export interface PackageSnapshot {
  spec: string;
  name: string;
  version?: string;
  rootPath: string;
  files: Map<string, string>;
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
}

export interface PackageDiffResult {
  current: PackageSnapshot;
  previous: PackageSnapshot;
  evidence: Evidence[];
}

function hashFile(filePath: string): string {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

export function snapshotFromMetadata(spec: string, metadata: PackageMetadata): PackageSnapshot {
  const files = new Map<string, string>();
  for (const filePath of listPackageFiles(metadata.rootPath)) {
    const relativePath = relative(metadata.rootPath, filePath).replaceAll("\\", "/");
    files.set(relativePath, hashFile(filePath));
  }

  return {
    spec,
    name: metadata.name,
    version: metadata.version,
    rootPath: metadata.rootPath,
    files,
    scripts: metadata.scripts,
    dependencies: metadata.dependencies,
  };
}

async function resolvePreviousSpec(name: string, currentVersion: string): Promise<string | undefined> {
  const packument = await pacote.packument(name, { fullMetadata: true });
  const timeEntries = Object.entries(packument.time ?? {})
    .filter(([version]) => !["created", "modified"].includes(version))
    .sort((left, right) => new Date(left[1]).getTime() - new Date(right[1]).getTime());
  const currentIndex = timeEntries.findIndex(([version]) => version === currentVersion);
  if (currentIndex > 0) {
    return `${name}@${timeEntries[currentIndex - 1]![0]}`;
  }

  const versions = Object.keys(packument.versions ?? {});
  const versionIndex = versions.indexOf(currentVersion);
  if (versionIndex > 0) {
    return `${name}@${versions[versionIndex - 1]}`;
  }

  return undefined;
}

function addedKeys(current: Record<string, string>, previous: Record<string, string>): string[] {
  return Object.keys(current).filter((key) => !(key in previous)).sort();
}

function changedKeys(current: Record<string, string>, previous: Record<string, string>): string[] {
  return Object.keys(current)
    .filter((key) => key in previous && current[key] !== previous[key])
    .sort();
}

function summarizeList(items: string[], max = 8): string {
  if (items.length <= max) return items.join(", ");
  return `${items.slice(0, max).join(", ")} (+${items.length - max} more)`;
}

export async function diffPackageArtifacts(currentSpec: string, previousSpec?: string): Promise<PackageDiffResult> {
  const currentMetadata = await materializePackageTarget(currentSpec);
  if (!currentMetadata.version) {
    throw new Error("Current package version could not be resolved.");
  }

  const resolvedPreviousSpec = previousSpec ?? await resolvePreviousSpec(currentMetadata.name, currentMetadata.version);
  if (!resolvedPreviousSpec) {
    throw new Error(`Could not resolve previous version for ${currentMetadata.name}@${currentMetadata.version}.`);
  }

  const previousMetadata = await materializePackageTarget(resolvedPreviousSpec);
  const current = snapshotFromMetadata(currentSpec, currentMetadata);
  const previous = snapshotFromMetadata(resolvedPreviousSpec, previousMetadata);
  const evidence: Evidence[] = [];

  const currentFiles = new Set(current.files.keys());
  const previousFiles = new Set(previous.files.keys());
  const addedFiles = [...currentFiles].filter((file) => !previousFiles.has(file)).sort();
  const removedFiles = [...previousFiles].filter((file) => !currentFiles.has(file)).sort();
  const changedFiles = [...currentFiles]
    .filter((file) => previousFiles.has(file) && current.files.get(file) !== previous.files.get(file))
    .sort();

  if (addedFiles.length > 0) {
    evidence.push({
      ruleId: "diff.addedFiles",
      severity: addedFiles.length > 25 ? "medium" : "low",
      score: addedFiles.length > 25 ? 20 : 5,
      message: `${addedFiles.length} file(s) were added: ${summarizeList(addedFiles)}`,
      location: "artifact:file-list",
      remediation: "Review newly added files before adopting this version.",
    });
  }

  if (removedFiles.length > 0) {
    evidence.push({
      ruleId: "diff.removedFiles",
      severity: "low",
      score: 5,
      message: `${removedFiles.length} file(s) were removed: ${summarizeList(removedFiles)}`,
      location: "artifact:file-list",
      remediation: "Check whether removed files are expected for this release.",
    });
  }

  if (changedFiles.length > 50) {
    evidence.push({
      ruleId: "diff.manyChangedFiles",
      severity: "medium",
      score: 20,
      message: `${changedFiles.length} files changed between versions.`,
      location: "artifact:file-list",
      remediation: "Large artifact diffs deserve manual review, especially for patch releases.",
    });
  }

  const addedScripts = addedKeys(current.scripts, previous.scripts);
  const changedScripts = changedKeys(current.scripts, previous.scripts);
  for (const script of addedScripts) {
    evidence.push({
      ruleId: `diff.addedScript.${script}`,
      severity: "high",
      score: 40,
      message: `Lifecycle/script field was added: ${script}=${current.scripts[script]}`,
      location: "package.json:scripts",
      remediation: "Treat newly added scripts as install-time risk until reviewed.",
    });
  }
  for (const script of changedScripts) {
    evidence.push({
      ruleId: `diff.changedScript.${script}`,
      severity: "high",
      score: 30,
      message: `Script changed: ${script}`,
      location: "package.json:scripts",
      remediation: "Review changed script behavior before adopting this version.",
    });
  }

  const addedDependencies = addedKeys(current.dependencies, previous.dependencies);
  if (addedDependencies.length > 0) {
    evidence.push({
      ruleId: "diff.addedDependencies",
      severity: "medium",
      score: 15,
      message: `Dependency entries were added: ${summarizeList(addedDependencies)}`,
      location: "package.json:dependencies",
      remediation: "Review newly added dependencies for takeover, typo, or install-script risk.",
    });
  }

  return {
    current,
    previous,
    evidence,
  };
}
