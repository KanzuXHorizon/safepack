import { diffPackageArtifacts } from "../diff/package-diff.js";
import { applyBaseline, loadBaseline } from "../policy/baseline.js";
import { loadPolicy } from "../policy/policy-loader.js";
import { buildRiskReport, exitCodeForReport } from "../policy/policy.js";
import { renderReport } from "../report/render-report.js";

export interface DiffOptions {
  json?: boolean;
  sarif?: boolean;
  strict?: boolean;
  previous?: string;
  policy?: string;
  baseline?: string;
}

export async function runDiffCommand(target: string, options: DiffOptions = {}): Promise<number> {
  const diff = await diffPackageArtifacts(target, options.previous);
  const label = `${diff.previous.name}@${diff.previous.version ?? "unknown"}..${diff.current.name}@${diff.current.version ?? "unknown"}`;
  const evidence = applyBaseline(label, diff.evidence, loadBaseline(process.cwd(), options.baseline));
  const report = buildRiskReport(label, evidence, loadPolicy(process.cwd(), options.policy));
  console.log(renderReport(report, options));
  return exitCodeForReport(report, Boolean(options.strict));
}
