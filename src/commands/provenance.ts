import { materializePackageTarget } from "../npm/tarball.js";
import { applyBaseline, loadBaseline } from "../policy/baseline.js";
import { verifyBlobWithCosign } from "../provenance/cosign.js";
import { inspectPackageProvenance, inspectSourceTags } from "../provenance/package-provenance.js";
import { comparePackageToSourceArtifact } from "../provenance/source-compare.js";
import { loadPolicy } from "../policy/policy-loader.js";
import { buildRiskReport, exitCodeForReport } from "../policy/policy.js";
import { renderReport } from "../report/render-report.js";

export interface ProvenanceOptions {
  json?: boolean;
  sarif?: boolean;
  strict?: boolean;
  policy?: string;
  baseline?: string;
  checkTags?: boolean;
}

export async function runProvenanceInspectCommand(
  target: string,
  options: ProvenanceOptions = {},
): Promise<number> {
  const metadata = await materializePackageTarget(target);
  const evidence = [
    ...inspectPackageProvenance(metadata),
    ...(options.checkTags ? await inspectSourceTags(metadata) : []),
  ];
  const label = `${metadata.name}@${metadata.version ?? "unknown"}`;
  const report = buildRiskReport(
    label,
    applyBaseline(label, evidence, loadBaseline(process.cwd(), options.baseline)),
    loadPolicy(process.cwd(), options.policy),
  );
  console.log(renderReport(report, options));
  return exitCodeForReport(report, Boolean(options.strict));
}

export interface SourceCompareOptions extends ProvenanceOptions {
  source: string;
}

export async function runProvenanceCompareSourceCommand(
  target: string,
  options: SourceCompareOptions,
): Promise<number> {
  const evidence = applyBaseline(
    target,
    await comparePackageToSourceArtifact(target, options.source),
    loadBaseline(process.cwd(), options.baseline),
  );
  const report = buildRiskReport(target, evidence, loadPolicy(process.cwd(), options.policy));
  console.log(renderReport(report, options));
  return exitCodeForReport(report, Boolean(options.strict));
}

export interface CosignOptions extends ProvenanceOptions {
  signature?: string;
  bundle?: string;
  certificateIdentity?: string;
  certificateOidcIssuer?: string;
}

export async function runProvenanceCosignCommand(artifactPath: string, options: CosignOptions = {}): Promise<number> {
  const evidence = applyBaseline(
    artifactPath,
    await verifyBlobWithCosign(artifactPath, options),
    loadBaseline(process.cwd(), options.baseline),
  );
  const report = buildRiskReport(artifactPath, evidence, loadPolicy(process.cwd(), options.policy));
  console.log(renderReport(report, options));
  return exitCodeForReport(report, Boolean(options.strict));
}
