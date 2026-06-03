import { describe, expect, it, vi } from "vitest";
import { osvResultsToEvidence, queryOsvNpmPackages } from "../src/osv/osv-client.js";
import type { LockedPackage } from "../src/npm/lockfile-reader.js";

const packages: LockedPackage[] = [
  {
    name: "left-pad",
    version: "1.0.0",
    path: "node_modules/left-pad",
    resolved: "https://registry.npmjs.org/left-pad/-/left-pad-1.0.0.tgz",
  },
];

describe("OSV client", () => {
  it("queries OSV batch endpoint with npm package versions", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({
      results: [
        {
          vulns: [
            {
              id: "GHSA-fixture",
              summary: "Fixture vulnerability",
            },
          ],
        },
      ],
    }), { status: 200 }));

    const results = await queryOsvNpmPackages(packages, {
      endpoint: "https://example.test/querybatch",
      fetchImpl,
    });

    expect(fetchImpl).toHaveBeenCalledOnce();
    const firstCall = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    const request = JSON.parse(String(firstCall[1].body));
    expect(request.queries[0]).toEqual({
      version: "1.0.0",
      package: {
        name: "left-pad",
        ecosystem: "npm",
      },
    });
    expect(results.get("left-pad@1.0.0")?.[0]?.id).toBe("GHSA-fixture");
  });

  it("turns known vulnerabilities into blocking evidence", () => {
    const evidence = osvResultsToEvidence(packages, new Map([
      [
        "left-pad@1.0.0",
        [
          {
            id: "GHSA-fixture",
            summary: "Fixture vulnerability",
          },
        ],
      ],
    ]));

    expect(evidence[0]?.ruleId).toBe("osv.knownVulnerability");
    expect(evidence[0]?.severity).toBe("high");
    expect(evidence[0]?.message).toContain("GHSA-fixture");
  });
});
