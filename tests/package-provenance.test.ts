import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { materializePackageTarget } from "../src/npm/tarball.js";
import { inspectPackageProvenance, inspectSourceTags } from "../src/provenance/package-provenance.js";
import { buildRiskReport } from "../src/policy/policy.js";
import { defaultPolicy } from "../src/policy/default-policy.js";

describe("package provenance inspection", () => {
  it("reports source repository and tag candidates when metadata is present", async () => {
    const metadata = await materializePackageTarget(resolve("tests", "fixtures", "packages", "benign"));
    const evidence = inspectPackageProvenance(metadata);
    const ruleIds = evidence.map((item) => item.ruleId);

    expect(ruleIds).toContain("provenance.repositoryDeclared");
    expect(ruleIds).toContain("provenance.sourceTagCandidates");
    expect(evidence.find((item) => item.ruleId === "provenance.repositoryDeclared")?.message).toContain(
      "https://github.com/example/benign-fixture",
    );
  });

  it("warns when a package has no reviewable source repository", async () => {
    const metadata = await materializePackageTarget(resolve("tests", "fixtures", "packages", "postinstall"));
    const evidence = inspectPackageProvenance(metadata);
    const report = buildRiskReport("postinstall-fixture@1.0.0", evidence, defaultPolicy);

    expect(evidence.map((item) => item.ruleId)).toContain("provenance.repositoryMissing");
    expect(report.decision).toBe("warn");
  });

  it("confirms source tag candidates when a matching remote tag exists", async () => {
    const metadata = await materializePackageTarget(resolve("tests", "fixtures", "packages", "benign"));
    const evidence = await inspectSourceTags(metadata, {
      runner: async () => ({
        stdout: "abc123\trefs/tags/v1.0.0",
        exitCode: 0,
      }),
    });

    expect(evidence[0]?.ruleId).toBe("provenance.sourceTagFound");
  });

  it("warns when expected source tags are absent", async () => {
    const metadata = await materializePackageTarget(resolve("tests", "fixtures", "packages", "benign"));
    const evidence = await inspectSourceTags(metadata, {
      runner: async () => ({
        stdout: "abc123\trefs/tags/v0.9.0",
        exitCode: 0,
      }),
    });

    expect(evidence[0]?.ruleId).toBe("provenance.sourceTagMissing");
    expect(buildRiskReport("benign-fixture@1.0.0", evidence, defaultPolicy).decision).toBe("warn");
  });
});
