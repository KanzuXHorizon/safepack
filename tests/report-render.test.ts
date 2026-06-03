import { describe, expect, it } from "vitest";
import { renderJson } from "../src/report/render-json.js";
import { renderSarif } from "../src/report/render-sarif.js";
import { renderText } from "../src/report/render-text.js";
import type { RiskReport } from "../src/report/evidence.js";

const fakeCredential = ["ghp", "abcdefghijklmnopqrstuvwxyz"].join("_");

const report: RiskReport = {
  target: "C:\\Users\\Alice\\project",
  decision: "warn",
  riskLevel: "medium",
  score: 10,
  evidence: [
    {
      ruleId: "test.redaction",
      severity: "medium",
      score: 10,
      message: `found ${fakeCredential} for user@example.com`,
      location: "C:\\Users\\Alice\\.npmrc",
    },
  ],
  nextActions: ["Review locally."],
};

describe("report rendering", () => {
  it("redacts sensitive values in JSON reports", () => {
    const output = renderJson(report);

    expect(output).not.toContain(fakeCredential);
    expect(output).not.toContain("user@example.com");
    expect(output).not.toContain("Alice");
  });

  it("redacts sensitive values in text reports", () => {
    const output = renderText(report);

    expect(output).not.toContain(fakeCredential);
    expect(output).not.toContain("user@example.com");
    expect(output).not.toContain("Alice");
  });

  it("renders SARIF reports with SafePack rules", () => {
    const output = JSON.parse(renderSarif(report)) as {
      version: string;
      runs: Array<{ results: Array<{ ruleId: string }> }>;
    };

    expect(output.version).toBe("2.1.0");
    expect(output.runs[0]?.results[0]?.ruleId).toBe("test.redaction");
  });
});
