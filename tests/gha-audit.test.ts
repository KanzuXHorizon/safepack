import { describe, expect, it } from "vitest";
import { loadWorkflows } from "../src/gha/workflow-loader.js";
import { auditWorkflows } from "../src/gha/workflow-rules.js";
import { buildRiskReport } from "../src/policy/policy.js";
import { defaultPolicy } from "../src/policy/default-policy.js";

describe("GitHub Actions audit", () => {
  it("flags pull_request_target checkout head and release cache/OIDC risks", () => {
    const workflows = loadWorkflows("tests/fixtures/workflows");
    const evidence = auditWorkflows(workflows);
    const ruleIds = evidence.map((item) => item.ruleId);

    expect(ruleIds).toContain("githubActions.pullRequestTarget");
    expect(ruleIds).toContain("githubActions.pullRequestTargetCheckoutHead");
    expect(ruleIds).toContain("githubActions.releaseCacheWithOidc");
    expect(ruleIds).toContain("githubActions.requirePinnedActions");

    const report = buildRiskReport("tests/fixtures/workflows", evidence, defaultPolicy);
    expect(report.decision).toBe("block");
  });
});

