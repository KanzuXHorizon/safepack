import { z } from "zod";
import { severityRank, type Decision, type Evidence, type RiskLevel, type RiskReport } from "../report/evidence.js";

export const policySchema = z.object({
  maxRiskScore: z.number().int().nonnegative().default(60),
  warnRiskScore: z.number().int().nonnegative().default(30),
  blockInstallScripts: z.boolean().default(true),
  minimumPackageAgeHours: z.number().int().nonnegative().default(24),
  allowPackages: z.array(z.string()).default([]),
  denyPackages: z.array(z.string()).default([]),
  rules: z.record(z.string(), z.enum(["allow", "warn", "block"])).default({}),
});

export type SafePackPolicy = z.infer<typeof policySchema>;

function scoreToRiskLevel(score: number): RiskLevel {
  if (score >= 90) return "critical";
  if (score >= 60) return "high";
  if (score >= 30) return "medium";
  return "low";
}

function evidenceToRiskLevel(evidence: Evidence[]): RiskLevel {
  const maxSeverity = Math.max(0, ...evidence.map((item) => severityRank(item.severity)));
  if (maxSeverity >= 4) return "critical";
  if (maxSeverity >= 3) return "high";
  if (maxSeverity >= 2) return "medium";
  return "low";
}

function maxRiskLevel(left: RiskLevel, right: RiskLevel): RiskLevel {
  const order: RiskLevel[] = ["low", "medium", "high", "critical"];
  return order.indexOf(left) >= order.indexOf(right) ? left : right;
}

function packageNameFromTarget(target: string): string {
  const trimmed = target.trim();
  if (trimmed.startsWith("@")) {
    const versionSeparator = trimmed.indexOf("@", 1);
    return versionSeparator === -1 ? trimmed : trimmed.slice(0, versionSeparator);
  }

  const baseName = trimmed.replace(/^.*[\\/]/, "");
  const versionSeparator = baseName.indexOf("@");
  return versionSeparator === -1 ? baseName : baseName.slice(0, versionSeparator);
}

function decisionFromEvidence(target: string, evidence: Evidence[], policy: SafePackPolicy): Decision {
  const packageName = packageNameFromTarget(target);
  if (policy.denyPackages.includes(target) || policy.denyPackages.includes(packageName)) {
    return "block";
  }

  if (policy.allowPackages.includes(target) || policy.allowPackages.includes(packageName)) {
    return "allow";
  }

  if (policy.blockInstallScripts && evidence.some((item) => item.ruleId.startsWith("install-script."))) {
    return "block";
  }

  if (evidence.some((item) => policy.rules[item.ruleId] === "block")) {
    return "block";
  }

  const score = evidence.reduce((sum, item) => sum + item.score, 0);
  if (score >= policy.maxRiskScore) return "block";
  if (score >= policy.warnRiskScore || evidence.some((item) => policy.rules[item.ruleId] === "warn")) {
    return "warn";
  }
  return "allow";
}

export function buildRiskReport(target: string, evidence: Evidence[], policy: SafePackPolicy): RiskReport {
  const score = evidence.reduce((sum, item) => sum + item.score, 0);
  const decision = decisionFromEvidence(target, evidence, policy);
  const nextActions =
    decision === "block"
      ? ["Review the evidence before installing.", "Use --allow-risk only with a documented reason."]
      : decision === "warn"
        ? ["Review warnings before merging or installing."]
        : ["No blocking SafePack findings."];

  return {
    target,
    decision,
    riskLevel: maxRiskLevel(scoreToRiskLevel(score), evidenceToRiskLevel(evidence)),
    score,
    evidence,
    nextActions,
  };
}

export function exitCodeForReport(report: RiskReport, strict: boolean): number {
  if (report.evidence.some((item) => item.ruleId === "sandbox.dockerUnavailable")) return 2;
  if (report.evidence.some((item) => item.ruleId === "sandbox.executionSkipped")) return 2;
  if (report.decision === "block") return 1;
  if (strict && report.decision === "warn") return 1;
  return 0;
}
