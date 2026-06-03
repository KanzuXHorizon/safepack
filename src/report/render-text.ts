import type { Evidence, RiskReport } from "./evidence.js";
import { redactSensitiveText } from "../ai/redaction.js";

function renderEvidence(item: Evidence): string {
  const location = item.location ? ` (${item.location})` : "";
  const remediation = item.remediation ? `\n    fix: ${item.remediation}` : "";
  return `  - [${item.severity}] ${item.ruleId}: ${item.message}${location}${remediation}`;
}

export function renderText(report: RiskReport): string {
  const lines = [
    `SafePack report: ${report.target}`,
    `Decision: ${report.decision.toUpperCase()} | Risk: ${report.riskLevel} | Score: ${report.score}`,
    "",
    "Evidence:",
  ];

  if (report.evidence.length === 0) {
    lines.push("  - No SafePack findings.");
  } else {
    lines.push(...report.evidence.map(renderEvidence));
  }

  lines.push("", "Next actions:", ...report.nextActions.map((action) => `  - ${action}`));
  return redactSensitiveText(lines.join("\n"));
}
