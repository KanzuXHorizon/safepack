import { execa } from "execa";
import type { Evidence } from "../report/evidence.js";

export interface NpmSignatureAuditOptions {
  cwd?: string;
  includeAttestations?: boolean;
  runner?: (args: string[], cwd: string) => Promise<{ stdout: string; stderr?: string; exitCode?: number }>;
}

interface NpmSignatureAuditJson {
  invalid?: unknown[];
  missing?: unknown[];
  verified?: unknown[];
}

function describeEntry(entry: unknown): string {
  if (typeof entry === "string") return entry;
  if (!entry || typeof entry !== "object") return "unknown package";
  const record = entry as Record<string, unknown>;
  const name = record.name ?? record.package ?? record.pkg ?? record.path;
  const version = record.version ? `@${record.version}` : "";
  return name ? `${String(name)}${version}` : JSON.stringify(entry).slice(0, 160);
}

async function defaultRunner(args: string[], cwd: string): Promise<{ stdout: string; stderr?: string; exitCode?: number }> {
  const result = await execa("npm", args, {
    cwd,
    reject: false,
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.exitCode,
  };
}

export async function auditNpmSignatures(options: NpmSignatureAuditOptions = {}): Promise<Evidence[]> {
  const cwd = options.cwd ?? process.cwd();
  const args = ["audit", "signatures", "--json"];
  if (options.includeAttestations) {
    args.push("--include-attestations");
  }
  const runner = options.runner ?? defaultRunner;
  const result = await runner(args, cwd);

  if ((result.exitCode ?? 0) !== 0) {
    return [
      {
        ruleId: "provenance.auditFailed",
        severity: "medium",
        score: 30,
        message: result.stderr || result.stdout || `npm audit signatures exited with ${result.exitCode}.`,
        remediation: "Run npm audit signatures manually with the latest npm CLI.",
      },
    ];
  }

  let parsed: NpmSignatureAuditJson;
  try {
    parsed = JSON.parse(result.stdout || "{}") as NpmSignatureAuditJson;
  } catch {
    return [
      {
        ruleId: "provenance.auditParseFailed",
        severity: "medium",
        score: 30,
        message: "npm audit signatures returned output that was not valid JSON.",
        remediation: "Run npm audit signatures manually with the latest npm CLI.",
      },
    ];
  }
  const invalid = parsed.invalid ?? [];
  const missing = parsed.missing ?? [];
  const verified = parsed.verified ?? [];
  const evidence: Evidence[] = [
    {
      ruleId: "provenance.auditCompleted",
      severity: "low",
      score: 0,
      message: `npm audit signatures completed: ${invalid.length} invalid, ${missing.length} missing, ${verified.length} verified attestation/signature item(s).`,
      location: "npm:audit-signatures",
    },
  ];

  for (const entry of invalid) {
    evidence.push({
      ruleId: "provenance.invalidSignature",
      severity: "critical",
      score: 80,
      message: `Invalid registry signature or provenance attestation: ${describeEntry(entry)}`,
      location: "npm:audit-signatures.invalid",
      remediation: "Do not use this dependency set until signature/provenance failure is resolved.",
    });
  }

  for (const entry of missing) {
    evidence.push({
      ruleId: "provenance.missingSignature",
      severity: "medium",
      score: 30,
      message: `Missing registry signature or provenance attestation: ${describeEntry(entry)}`,
      location: "npm:audit-signatures.missing",
      remediation: "Treat missing signatures as weak provenance evidence, not proof of compromise.",
    });
  }

  return evidence;
}
