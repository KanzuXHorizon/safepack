import { materializePackageTarget } from "../npm/tarball.js";
import { applyBaseline, loadBaseline } from "../policy/baseline.js";
import { verifyBlobWithCosign } from "../provenance/cosign.js";
import { inspectPackageProvenance, inspectSourceTags } from "../provenance/package-provenance.js";
import { comparePackageToSourceArtifact } from "../provenance/source-compare.js";
import { loadPolicy } from "../policy/policy-loader.js";
import { buildRiskReport, exitCodeForReport } from "../policy/policy.js";
import { renderReport } from "../report/render-report.js";
export async function runProvenanceInspectCommand(target, options = {}) {
    const metadata = await materializePackageTarget(target);
    const evidence = [
        ...inspectPackageProvenance(metadata),
        ...(options.checkTags ? await inspectSourceTags(metadata) : []),
    ];
    const label = `${metadata.name}@${metadata.version ?? "unknown"}`;
    const report = buildRiskReport(label, applyBaseline(label, evidence, loadBaseline(process.cwd(), options.baseline)), loadPolicy(process.cwd(), options.policy));
    console.log(renderReport(report, options));
    return exitCodeForReport(report, Boolean(options.strict));
}
export async function runProvenanceCompareSourceCommand(target, options) {
    const evidence = applyBaseline(target, await comparePackageToSourceArtifact(target, options.source), loadBaseline(process.cwd(), options.baseline));
    const report = buildRiskReport(target, evidence, loadPolicy(process.cwd(), options.policy));
    console.log(renderReport(report, options));
    return exitCodeForReport(report, Boolean(options.strict));
}
export async function runProvenanceCosignCommand(artifactPath, options = {}) {
    const evidence = applyBaseline(artifactPath, await verifyBlobWithCosign(artifactPath, options), loadBaseline(process.cwd(), options.baseline));
    const report = buildRiskReport(artifactPath, evidence, loadPolicy(process.cwd(), options.policy));
    console.log(renderReport(report, options));
    return exitCodeForReport(report, Boolean(options.strict));
}
