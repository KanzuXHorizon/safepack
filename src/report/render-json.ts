import type { RiskReport } from "./evidence.js";
import { redactSensitiveText } from "../ai/redaction.js";

export function renderJson(report: RiskReport): string {
  return redactSensitiveText(JSON.stringify(report, null, 2));
}
