import { describe, expect, it, vi } from "vitest";
import { runScanCommand } from "../src/commands/scan.js";

describe("scan command OSV mode", () => {
  it("prints OSV completion evidence when API returns no vulnerabilities", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({
      results: [
        {
          vulns: [],
        },
      ],
    }), { status: 200 })) as unknown as typeof fetch;
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      const exitCode = await runScanCommand("tests/fixtures/projects/lock-risk", {
        json: true,
        osv: true,
      });
      const output = String(logSpy.mock.calls[0]?.[0]);
      expect(exitCode).toBe(1);
      expect(output).toContain("osv.queryCompleted");
    } finally {
      globalThis.fetch = originalFetch;
      logSpy.mockRestore();
    }
  });
});

