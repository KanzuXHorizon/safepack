import { describe, expect, it } from "vitest";
import { applyBaseline, loadBaseline } from "../src/policy/baseline.js";
import type { Evidence } from "../src/report/evidence.js";

describe("accepted-risk baseline", () => {
  it("suppresses matching active findings and records an audit note", () => {
    const evidence: Evidence[] = [
      {
        ruleId: "lockfile.installScript",
        severity: "high",
        score: 30,
        message: "install script",
        location: "package-lock.json:packages.node_modules/native-risk",
      },
    ];
    const baseline = {
      acceptedFindings: [
        {
          ruleId: "lockfile.installScript",
          location: "package-lock.json:packages.node_modules/native-risk",
          reason: "Reviewed native package.",
        },
      ],
    };

    const result = applyBaseline("project", evidence, baseline);

    expect(result).toHaveLength(1);
    expect(result[0]?.ruleId).toBe("baseline.acceptedFinding");
    expect(result[0]?.score).toBe(0);
  });

  it("loads baseline files from disk", () => {
    const baseline = loadBaseline(
      process.cwd(),
      "tests/fixtures/projects/lock-risk/safepack.baseline.json",
    );

    expect(baseline?.acceptedFindings).toHaveLength(3);
  });
});
