import { redactSensitiveText } from "./redaction.js";
export class DeterministicEvidenceSummarizer {
    async summarize(report) {
        const summary = `${report.decision.toUpperCase()} with ${report.evidence.length} finding(s), score ${report.score}.`;
        return redactSensitiveText(summary);
    }
}
