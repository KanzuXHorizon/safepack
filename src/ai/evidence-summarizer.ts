import type { RiskReport } from "../report/evidence.js";
import { redactSensitiveText } from "./redaction.js";

export interface EvidenceSummarizer {
  summarize(report: RiskReport): Promise<string>;
}

export class DeterministicEvidenceSummarizer implements EvidenceSummarizer {
  async summarize(report: RiskReport): Promise<string> {
    const summary = `${report.decision.toUpperCase()} with ${report.evidence.length} finding(s), score ${report.score}.`;
    return redactSensitiveText(summary);
  }
}

