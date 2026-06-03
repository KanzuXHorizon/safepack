import { auditWorkflows } from "../gha/workflow-rules.js";
import { loadWorkflows } from "../gha/workflow-loader.js";
import { applyBaseline, loadBaseline } from "../policy/baseline.js";
import { loadPolicy } from "../policy/policy-loader.js";
import { buildRiskReport, exitCodeForReport } from "../policy/policy.js";
import { renderReport } from "../report/render-report.js";

export interface GhaAuditOptions {
  json?: boolean;
  sarif?: boolean;
  strict?: boolean;
  policy?: string;
  baseline?: string;
}

export async function runGhaAuditCommand(path: string, options: GhaAuditOptions = {}): Promise<number> {
  const policy = loadPolicy(process.cwd(), options.policy);
  const workflows = loadWorkflows(path);
  const evidence = auditWorkflows(workflows);
  const report = buildRiskReport(path, applyBaseline(path, evidence, loadBaseline(process.cwd(), options.baseline)), policy);
  console.log(renderReport(report, options));
  return exitCodeForReport(report, Boolean(options.strict));
}
