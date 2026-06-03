export type Severity = "low" | "medium" | "high" | "critical";

export type Decision = "allow" | "warn" | "block";

export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface Evidence {
  ruleId: string;
  severity: Severity;
  score: number;
  message: string;
  location?: string;
  remediation?: string;
}

export interface RiskReport {
  target: string;
  decision: Decision;
  riskLevel: RiskLevel;
  score: number;
  evidence: Evidence[];
  nextActions: string[];
}

export function severityRank(severity: Severity): number {
  switch (severity) {
    case "critical":
      return 4;
    case "high":
      return 3;
    case "medium":
      return 2;
    case "low":
      return 1;
  }
}

