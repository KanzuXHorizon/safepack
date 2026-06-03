import { resolve } from "node:path";
import { readLockfileEvidence, readLockfileSummary, readPackageLockPackages } from "../npm/lockfile-reader.js";
import { osvResultsToEvidence, queryOsvNpmPackages } from "../osv/osv-client.js";
import { auditNpmSignatures } from "../provenance/npm-signatures.js";
import { applyBaseline, loadBaseline } from "../policy/baseline.js";
import { loadPolicy } from "../policy/policy-loader.js";
import { buildRiskReport, exitCodeForReport } from "../policy/policy.js";
import { renderReport } from "../report/render-report.js";
export async function runScanCommand(path, options = {}) {
    const projectRoot = resolve(process.cwd(), path);
    const summaries = readLockfileSummary(path);
    const evidence = summaries.length === 0
        ? []
        : summaries.map((summary) => ({
            ruleId: `scan.${summary.type}`,
            severity: "low",
            score: 0,
            message: `Found ${summary.type} with approximately ${summary.packageCount} package entries.`,
            location: summary.path,
        }));
    evidence.push(...readLockfileEvidence(path));
    if (options.osv) {
        const packages = readPackageLockPackages(path);
        try {
            const osvResults = await queryOsvNpmPackages(packages);
            evidence.push({
                ruleId: "osv.queryCompleted",
                severity: "low",
                score: 0,
                message: `OSV queried ${packages.length} npm package version(s).`,
                remediation: "Review osv.knownVulnerability findings if present.",
            });
            evidence.push(...osvResultsToEvidence(packages, osvResults));
        }
        catch (error) {
            evidence.push({
                ruleId: "osv.queryFailed",
                severity: "medium",
                score: 10,
                message: error instanceof Error ? error.message : String(error),
                remediation: "Run again later or omit --osv for offline lockfile-only scanning.",
            });
        }
    }
    if (options.signatures) {
        evidence.push(...await auditNpmSignatures({
            cwd: projectRoot,
            includeAttestations: options.includeAttestations,
        }));
    }
    if (evidence.length === 0) {
        evidence.push({
            ruleId: "scan.noLockfile",
            severity: "medium",
            score: 10,
            message: "No supported lockfile found for project scan.",
            remediation: "Commit package-lock.json, pnpm-lock.yaml, or yarn.lock before relying on scan mode.",
        });
    }
    const report = buildRiskReport(path, applyBaseline(path, evidence, loadBaseline(process.cwd(), options.baseline)), loadPolicy(process.cwd(), options.policy));
    console.log(renderReport(report, options));
    return exitCodeForReport(report, Boolean(options.strict));
}
