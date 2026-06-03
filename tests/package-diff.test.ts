import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { diffPackageArtifacts } from "../src/diff/package-diff.js";
import { buildRiskReport } from "../src/policy/policy.js";
import { defaultPolicy } from "../src/policy/default-policy.js";

describe("package artifact diff", () => {
  it("flags added scripts and dependencies between local package artifacts", async () => {
    const current = resolve("tests", "fixtures", "packages", "diff-current");
    const previous = resolve("tests", "fixtures", "packages", "diff-prev");
    const diff = await diffPackageArtifacts(current, previous);
    const ruleIds = diff.evidence.map((item) => item.ruleId);

    expect(ruleIds).toContain("diff.addedScript.postinstall");
    expect(ruleIds).toContain("diff.addedDependencies");
    expect(ruleIds).toContain("diff.addedFiles");
    expect(buildRiskReport("diff", diff.evidence, defaultPolicy).decision).toBe("block");
  });
});

