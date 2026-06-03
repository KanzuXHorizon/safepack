import { auditWorkflows } from "../gha/workflow-rules.js";
import { loadWorkflows } from "../gha/workflow-loader.js";
import { applyBaseline, loadBaseline } from "../policy/baseline.js";
import { loadPolicy } from "../policy/policy-loader.js";
import { buildRiskReport, exitCodeForReport } from "../policy/policy.js";
import { renderReport } from "../report/render-report.js";
export async function runGhaAuditCommand(path, options = {}) {
    const policy = loadPolicy(process.cwd(), options.policy);
    const workflows = loadWorkflows(path);
    const evidence = auditWorkflows(workflows);
    const report = buildRiskReport(path, applyBaseline(path, evidence, loadBaseline(process.cwd(), options.baseline)), policy);
    console.log(renderReport(report, options));
    return exitCodeForReport(report, Boolean(options.strict));
}
