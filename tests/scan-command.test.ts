import { describe, expect, it } from "vitest";
import { readLockfileEvidence, readLockfileSummary } from "../src/npm/lockfile-reader.js";
import { buildRiskReport } from "../src/policy/policy.js";
import { defaultPolicy } from "../src/policy/default-policy.js";
import { applyBaseline, loadBaseline } from "../src/policy/baseline.js";

describe("scan command lockfile evidence", () => {
  it("summarizes package-lock and flags risky entries", () => {
    const projectPath = "tests/fixtures/projects/lock-risk";
    const summaries = readLockfileSummary(projectPath);
    const evidence = readLockfileEvidence(projectPath);
    const ruleIds = evidence.map((item) => item.ruleId);

    expect(summaries[0]?.type).toBe("package-lock");
    expect(summaries[0]?.path).toBe("tests/fixtures/projects/lock-risk/package-lock.json");
    expect(ruleIds).toContain("lockfile.installScript");
    expect(ruleIds).toContain("lockfile.nonRegistrySource");
    expect(ruleIds).toContain("lockfile.missingIntegrity");
    expect(buildRiskReport(projectPath, evidence, defaultPolicy).decision).toBe("block");
  });

  it("applies accepted-risk baseline entries to lockfile findings", () => {
    const projectPath = "tests/fixtures/projects/lock-risk";
    const evidence = readLockfileEvidence(projectPath);
    const baseline = loadBaseline(process.cwd(), `${projectPath}/safepack.baseline.json`);
    const report = buildRiskReport(projectPath, applyBaseline(projectPath, evidence, baseline), defaultPolicy);

    expect(report.decision).toBe("allow");
    expect(report.evidence.map((item) => item.ruleId)).toContain("baseline.acceptedFinding");
  });
});
