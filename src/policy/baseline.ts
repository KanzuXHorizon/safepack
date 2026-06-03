import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import type { Evidence } from "../report/evidence.js";

const baselineEntrySchema = z.object({
  ruleId: z.string().min(1),
  target: z.string().optional(),
  location: z.string().optional(),
  reason: z.string().min(1),
  expiresOn: z.string().optional(),
});

const baselineSchema = z.object({
  acceptedFindings: z.array(baselineEntrySchema).default([]),
});

export type SafePackBaseline = z.infer<typeof baselineSchema>;

function isExpired(expiresOn?: string): boolean {
  if (!expiresOn) return false;
  const expiry = new Date(`${expiresOn}T23:59:59.999Z`).getTime();
  return Number.isFinite(expiry) && expiry < Date.now();
}

function matchesEntry(target: string, evidence: Evidence, entry: SafePackBaseline["acceptedFindings"][number]): boolean {
  if (entry.ruleId !== evidence.ruleId) return false;
  if (entry.target && entry.target !== target) return false;
  if (entry.location && entry.location !== evidence.location) return false;
  if (isExpired(entry.expiresOn)) return false;
  return true;
}

export function loadBaseline(cwd = process.cwd(), baselinePath?: string): SafePackBaseline | undefined {
  if (!baselinePath) return undefined;
  const resolvedPath = resolve(cwd, baselinePath);
  if (!existsSync(resolvedPath)) {
    throw new Error(`Baseline path does not exist: ${baselinePath}`);
  }

  return baselineSchema.parse(JSON.parse(readFileSync(resolvedPath, "utf8")));
}

export function applyBaseline(target: string, evidence: Evidence[], baseline?: SafePackBaseline): Evidence[] {
  if (!baseline || baseline.acceptedFindings.length === 0) return evidence;

  const remaining: Evidence[] = [];
  const accepted: Evidence[] = [];

  for (const item of evidence) {
    const matched = baseline.acceptedFindings.find((entry) => matchesEntry(target, item, entry));
    if (matched) {
      accepted.push({
        ruleId: "baseline.acceptedFinding",
        severity: "low",
        score: 0,
        message: `Accepted ${item.ruleId}: ${matched.reason}`,
        location: item.location,
        remediation: matched.expiresOn ? `Acceptance expires on ${matched.expiresOn}.` : undefined,
      });
    } else {
      remaining.push(item);
    }
  }

  return [...remaining, ...accepted];
}
