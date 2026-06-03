import { renderJson } from "./render-json.js";
import { renderSarif } from "./render-sarif.js";
import { renderText } from "./render-text.js";
export function renderReport(report, options = {}) {
    if (options.sarif)
        return renderSarif(report);
    if (options.json)
        return renderJson(report);
    return renderText(report);
}
