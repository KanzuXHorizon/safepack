import type { RiskReport } from "./evidence.js";
import { renderJson } from "./render-json.js";
import { renderSarif } from "./render-sarif.js";
import { renderText } from "./render-text.js";

export interface ReportRenderOptions {
  json?: boolean;
  sarif?: boolean;
}

export function renderReport(report: RiskReport, options: ReportRenderOptions = {}): string {
  if (options.sarif) return renderSarif(report);
  if (options.json) return renderJson(report);
  return renderText(report);
}
