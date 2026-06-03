import { describe, expect, it } from "vitest";
import { verifyBlobWithCosign } from "../src/provenance/cosign.js";
import { buildRiskReport } from "../src/policy/policy.js";
import { defaultPolicy } from "../src/policy/default-policy.js";

describe("cosign verifier adapter", () => {
  it("reports successful blob verification", async () => {
    const evidence = await verifyBlobWithCosign("artifact.tgz", {
      runner: async () => ({ stdout: "Verified OK", exitCode: 0 }),
    });

    expect(evidence[0]?.ruleId).toBe("cosign.verifyBlobSucceeded");
    expect(buildRiskReport("artifact.tgz", evidence, defaultPolicy).decision).toBe("allow");
  });

  it("blocks failed blob verification", async () => {
    const evidence = await verifyBlobWithCosign("artifact.tgz", {
      runner: async () => ({ stdout: "", stderr: "signature mismatch", exitCode: 1 }),
    });

    expect(evidence[0]?.ruleId).toBe("cosign.verifyBlobFailed");
    expect(buildRiskReport("artifact.tgz", evidence, defaultPolicy).decision).toBe("block");
  });

  it("reports missing cosign verifier separately from signature failure", async () => {
    const evidence = await verifyBlobWithCosign("artifact.tgz", {
      runner: async () => ({ stdout: "", stderr: "cosign: command not found", exitCode: 1 }),
    });

    expect(evidence[0]?.ruleId).toBe("cosign.toolUnavailable");
    expect(buildRiskReport("artifact.tgz", evidence, defaultPolicy).decision).toBe("warn");
  });
});
