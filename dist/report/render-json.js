import { redactSensitiveText } from "../ai/redaction.js";
export function renderJson(report) {
    return redactSensitiveText(JSON.stringify(report, null, 2));
}
