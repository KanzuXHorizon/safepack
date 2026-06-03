import { execa } from "execa";
import type { Evidence } from "../report/evidence.js";

export interface CosignVerifyOptions {
  signature?: string;
  bundle?: string;
  certificateIdentity?: string;
  certificateOidcIssuer?: string;
  runner?: (args: string[]) => Promise<{ stdout: string; stderr?: string; exitCode?: number }>;
}

async function defaultRunner(args: string[]): Promise<{ stdout: string; stderr?: string; exitCode?: number }> {
  const result = await execa("cosign", args, { reject: false });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.exitCode,
  };
}

export async function verifyBlobWithCosign(artifactPath: string, options: CosignVerifyOptions = {}): Promise<Evidence[]> {
  const args = ["verify-blob", artifactPath];
  if (options.signature) args.push("--signature", options.signature);
  if (options.bundle) args.push("--bundle", options.bundle);
  if (options.certificateIdentity) args.push("--certificate-identity", options.certificateIdentity);
  if (options.certificateOidcIssuer) args.push("--certificate-oidc-issuer", options.certificateOidcIssuer);

  try {
    const result = await (options.runner ?? defaultRunner)(args);
    if ((result.exitCode ?? 0) === 0) {
      return [{
        ruleId: "cosign.verifyBlobSucceeded",
        severity: "low",
        score: 0,
        message: "Cosign verify-blob completed successfully.",
        location: artifactPath,
      }];
    }

    const output = result.stderr || result.stdout || `cosign verify-blob exited with ${result.exitCode}.`;
    if (/not recognized|command not found|enoent/i.test(output)) {
      return [{
        ruleId: "cosign.toolUnavailable",
        severity: "medium",
        score: 30,
        message: output,
        remediation: "Install cosign or omit Cosign verification for this run.",
      }];
    }

    return [{
      ruleId: "cosign.verifyBlobFailed",
      severity: "high",
      score: 60,
      message: output,
      location: artifactPath,
      remediation: "Do not trust this artifact signature until verification succeeds with expected identity constraints.",
    }];
  } catch (error) {
    return [{
      ruleId: "cosign.toolUnavailable",
      severity: "medium",
      score: 30,
      message: error instanceof Error ? error.message : String(error),
      remediation: "Install cosign or omit Cosign verification for this run.",
    }];
  }
}
