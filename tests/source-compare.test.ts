import { describe, expect, it } from "vitest";
import { comparePackageToSourceArtifact } from "../src/provenance/source-compare.js";
import { buildRiskReport } from "../src/policy/policy.js";
import { defaultPolicy } from "../src/policy/default-policy.js";

describe("source artifact comparison", () => {
  it("allows matching source artifact directories", async () => {
    const evidence = await comparePackageToSourceArtifact(
      "./tests/fixtures/packages/benign",
      "./tests/fixtures/packages/benign",
    );
    const report = buildRiskReport("benign", evidence, defaultPolicy);

    expect(evidence.map((item) => item.ruleId)).toContain("sourceCompare.artifactMatchesSource");
    expect(report.decision).toBe("allow");
  });

  it("blocks changed source artifact files", async () => {
    const evidence = await comparePackageToSourceArtifact(
      "./tests/fixtures/packages/diff-current",
      "./tests/fixtures/packages/diff-prev",
    );
    const report = buildRiskReport("diff-fixture", evidence, defaultPolicy);

    expect(evidence.map((item) => item.ruleId)).toContain("sourceCompare.artifactFilesMissingFromSource");
    expect(report.decision).toBe("block");
  });
});
