import { describe, expect, it } from "vitest";
import { buildRiskReport, exitCodeForReport } from "../src/policy/policy.js";
import { defaultPolicy } from "../src/policy/default-policy.js";
import type { Evidence } from "../src/report/evidence.js";

describe("policy engine", () => {
  it("allows empty evidence", () => {
    const report = buildRiskReport("benign", [], defaultPolicy);
    expect(report.decision).toBe("allow");
    expect(exitCodeForReport(report, false)).toBe(0);
  });

  it("blocks install scripts by default", () => {
    const evidence: Evidence[] = [
      {
        ruleId: "install-script.postinstall",
        severity: "high",
        score: 40,
        message: "postinstall",
      },
    ];
    const report = buildRiskReport("fixture", evidence, defaultPolicy);
    expect(report.decision).toBe("block");
    expect(report.riskLevel).toBe("high");
    expect(exitCodeForReport(report, false)).toBe(1);
  });

  it("supports strict warning exit behavior", () => {
    const evidence: Evidence[] = [
      {
        ruleId: "metadata.fresh-version",
        severity: "medium",
        score: 35,
        message: "fresh",
      },
    ];
    const report = buildRiskReport("fixture", evidence, defaultPolicy);
    expect(report.decision).toBe("warn");
    expect(exitCodeForReport(report, true)).toBe(1);
  });

  it("matches scoped package names in deny policy entries", () => {
    const report = buildRiskReport("@scope/risky@1.2.3", [], {
      ...defaultPolicy,
      denyPackages: ["@scope/risky"],
    });

    expect(report.decision).toBe("block");
  });

  it("matches scoped package names in allow policy entries", () => {
    const evidence: Evidence[] = [
      {
        ruleId: "metadata.fresh-version",
        severity: "medium",
        score: 35,
        message: "fresh",
      },
    ];
    const report = buildRiskReport("@scope/reviewed@1.2.3", evidence, {
      ...defaultPolicy,
      allowPackages: ["@scope/reviewed"],
    });

    expect(report.decision).toBe("allow");
  });

  it("returns environment exit code for missing requested sandbox", () => {
    const evidence: Evidence[] = [
      {
        ruleId: "sandbox.dockerUnavailable",
        severity: "medium",
        score: 30,
        message: "Docker unavailable",
      },
    ];
    const report = buildRiskReport("fixture", evidence, defaultPolicy);
    expect(report.decision).toBe("warn");
    expect(exitCodeForReport(report, false)).toBe(2);
  });
});
