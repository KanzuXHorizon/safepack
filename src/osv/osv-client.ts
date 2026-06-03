import type { Evidence } from "../report/evidence.js";
import type { LockedPackage } from "../npm/lockfile-reader.js";

export interface OsvVulnerability {
  id: string;
  summary?: string;
  aliases?: string[];
}

interface OsvBatchResponse {
  results?: Array<{
    vulns?: OsvVulnerability[];
  }>;
}

export interface OsvClientOptions {
  endpoint?: string;
  fetchImpl?: typeof fetch;
}

export async function queryOsvNpmPackages(
  packages: LockedPackage[],
  options: OsvClientOptions = {},
): Promise<Map<string, OsvVulnerability[]>> {
  if (packages.length === 0) {
    return new Map();
  }

  const endpoint = options.endpoint ?? "https://api.osv.dev/v1/querybatch";
  const fetchImpl = options.fetchImpl ?? fetch;
  const response = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      queries: packages.map((item) => ({
        version: item.version,
        package: {
          name: item.name,
          ecosystem: "npm",
        },
      })),
    }),
  });

  if (!response.ok) {
    throw new Error(`OSV query failed with HTTP ${response.status}`);
  }

  const body = (await response.json()) as OsvBatchResponse;
  const results = new Map<string, OsvVulnerability[]>();
  for (const [index, result] of (body.results ?? []).entries()) {
    const lockedPackage = packages[index];
    if (!lockedPackage) continue;
    results.set(`${lockedPackage.name}@${lockedPackage.version}`, result.vulns ?? []);
  }
  return results;
}

export function osvResultsToEvidence(
  packages: LockedPackage[],
  results: Map<string, OsvVulnerability[]>,
): Evidence[] {
  const evidence: Evidence[] = [];

  for (const lockedPackage of packages) {
    const key = `${lockedPackage.name}@${lockedPackage.version}`;
    const vulns = results.get(key) ?? [];
    for (const vuln of vulns) {
      evidence.push({
        ruleId: "osv.knownVulnerability",
        severity: "high",
        score: 40,
        message: `${key} is affected by ${vuln.id}${vuln.summary ? `: ${vuln.summary}` : ""}`,
        location: `package-lock.json:packages.${lockedPackage.path}`,
        remediation: "Upgrade, patch, replace, or explicitly accept the vulnerable dependency.",
      });
    }
  }

  return evidence;
}
