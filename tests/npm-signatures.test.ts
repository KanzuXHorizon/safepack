import { describe, expect, it } from "vitest";
import { auditNpmSignatures } from "../src/provenance/npm-signatures.js";
import { buildRiskReport } from "../src/policy/policy.js";
import { defaultPolicy } from "../src/policy/default-policy.js";

describe("npm signature/provenance audit adapter", () => {
  it("reports completed audit evidence", async () => {
    const evidence = await auditNpmSignatures({
      runner: async () => ({
        stdout: JSON.stringify({
          invalid: [],
          missing: [],
          verified: [{ name: "fixture", version: "1.0.0" }],
        }),
        exitCode: 0,
      }),
    });

    expect(evidence[0]?.ruleId).toBe("provenance.auditCompleted");
    expect(buildRiskReport("project", evidence, defaultPolicy).decision).toBe("allow");
  });

  it("blocks invalid signatures", async () => {
    const evidence = await auditNpmSignatures({
      runner: async () => ({
        stdout: JSON.stringify({
          invalid: [{ name: "bad-package", version: "1.0.0" }],
          missing: [],
        }),
        exitCode: 0,
      }),
    });

    expect(evidence.map((item) => item.ruleId)).toContain("provenance.invalidSignature");
    expect(buildRiskReport("project", evidence, defaultPolicy).decision).toBe("block");
  });

  it("warns on missing signatures", async () => {
    const evidence = await auditNpmSignatures({
      runner: async () => ({
        stdout: JSON.stringify({
          invalid: [],
          missing: [{ name: "unsigned-package", version: "1.0.0" }],
        }),
        exitCode: 0,
      }),
    });

    expect(evidence.map((item) => item.ruleId)).toContain("provenance.missingSignature");
    expect(buildRiskReport("project", evidence, defaultPolicy).decision).toBe("warn");
  });

  it("records npm verifier failures without throwing", async () => {
    const evidence = await auditNpmSignatures({
      runner: async () => ({
        stdout: "",
        stderr: "registry unavailable",
        exitCode: 1,
      }),
    });

    expect(evidence[0]?.ruleId).toBe("provenance.auditFailed");
  });

  it("records malformed npm verifier JSON without throwing", async () => {
    const evidence = await auditNpmSignatures({
      runner: async () => ({
        stdout: "not json",
        exitCode: 0,
      }),
    });

    expect(evidence[0]?.ruleId).toBe("provenance.auditParseFailed");
    expect(buildRiskReport("project", evidence, defaultPolicy).decision).toBe("warn");
  });
});
