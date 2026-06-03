import { redactSensitiveText } from "../ai/redaction.js";
function severityToLevel(severity) {
    if (severity === "critical" || severity === "high")
        return "error";
    if (severity === "medium")
        return "warning";
    return "note";
}
function sarifLocation(item) {
    if (!item.location)
        return [];
    return [
        {
            physicalLocation: {
                artifactLocation: {
                    uri: item.location,
                },
            },
        },
    ];
}
export function renderSarif(report) {
    const rules = [...new Map(report.evidence.map((item) => [item.ruleId, item])).values()].map((item) => ({
        id: item.ruleId,
        name: item.ruleId,
        shortDescription: {
            text: item.message,
        },
        help: {
            text: item.remediation ?? "Review SafePack evidence.",
        },
    }));
    const sarif = {
        version: "2.1.0",
        $schema: "https://json.schemastore.org/sarif-2.1.0.json",
        runs: [
            {
                tool: {
                    driver: {
                        name: "SafePack",
                        semanticVersion: "0.1.0",
                        rules,
                    },
                },
                automationDetails: {
                    id: report.target,
                },
                results: report.evidence.map((item) => ({
                    ruleId: item.ruleId,
                    level: severityToLevel(item.severity),
                    message: {
                        text: item.message,
                    },
                    locations: sarifLocation(item),
                })),
            },
        ],
    };
    return redactSensitiveText(JSON.stringify(sarif, null, 2));
}
