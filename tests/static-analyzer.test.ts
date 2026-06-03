import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { analyzePackage } from "../src/analyzers/static-analyzer.js";
import { materializePackageTarget } from "../src/npm/tarball.js";
import { buildRiskReport } from "../src/policy/policy.js";
import { defaultPolicy } from "../src/policy/default-policy.js";

async function analyzeFixture(name: string) {
  const target = resolve("tests", "fixtures", "packages", name);
  const metadata = await materializePackageTarget(target);
  return analyzePackage(metadata);
}

describe("static package analyzer", () => {
  it("keeps benign fixtures low risk", async () => {
    const evidence = await analyzeFixture("benign");
    const report = buildRiskReport("benign", evidence, defaultPolicy);
    expect(report.decision).toBe("allow");
  });

  it("detects postinstall lifecycle scripts", async () => {
    const evidence = await analyzeFixture("postinstall");
    expect(evidence.map((item) => item.ruleId)).toContain("install-script.postinstall");
    expect(buildRiskReport("postinstall", evidence, defaultPolicy).decision).toBe("block");
  });

  it("detects secret path references", async () => {
    const evidence = await analyzeFixture("secret-paths");
    expect(evidence.some((item) => item.ruleId === "secret-path.env")).toBe(true);
  });

  it("detects child process usage", async () => {
    const evidence = await analyzeFixture("child-process");
    expect(evidence.some((item) => item.ruleId === "code.child-process")).toBe(true);
  });
});

