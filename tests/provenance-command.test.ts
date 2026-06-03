import { afterEach, describe, expect, it, vi } from "vitest";
import { runProvenanceInspectCommand } from "../src/commands/provenance.js";

describe("provenance inspect command", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("emits JSON provenance evidence for a local package", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);

    const exitCode = await runProvenanceInspectCommand("./tests/fixtures/packages/benign", {
      json: true,
    });
    const output = JSON.parse(String(logSpy.mock.calls[0]?.[0])) as {
      decision: string;
      evidence: Array<{ ruleId: string }>;
    };

    expect(exitCode).toBe(0);
    expect(output.decision).toBe("allow");
    expect(output.evidence.map((item) => item.ruleId)).toContain("provenance.repositoryDeclared");
  });
});
