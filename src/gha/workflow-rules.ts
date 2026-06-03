import { relative } from "node:path";
import type { Evidence } from "../report/evidence.js";
import type { LoadedWorkflow } from "./workflow-loader.js";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function hasPullRequestTarget(onValue: unknown): boolean {
  if (typeof onValue === "string") return onValue === "pull_request_target";
  if (Array.isArray(onValue)) return onValue.includes("pull_request_target");
  return Object.prototype.hasOwnProperty.call(asRecord(onValue), "pull_request_target");
}

function hasIdTokenWrite(workflow: Record<string, unknown>, job: Record<string, unknown>): boolean {
  const jobPermissions = asRecord(job.permissions);
  const workflowPermissions = asRecord(workflow.permissions);
  return jobPermissions["id-token"] === "write" || workflowPermissions["id-token"] === "write";
}

function isFullShaActionRef(uses: string): boolean {
  const ref = uses.split("@")[1];
  return /^[a-f0-9]{40}$/i.test(ref ?? "");
}

function isExternalAction(uses: string): boolean {
  return !uses.startsWith("./") && !uses.startsWith("docker://");
}

function stepUsesCache(step: Record<string, unknown>): boolean {
  const uses = String(step.uses ?? "");
  if (/actions\/cache@/i.test(uses)) return true;
  const withBlock = asRecord(step.with);
  return Object.prototype.hasOwnProperty.call(withBlock, "cache");
}

function checkoutUsesPullRequestHead(step: Record<string, unknown>): boolean {
  const uses = String(step.uses ?? "");
  if (!/actions\/checkout@/i.test(uses)) return false;
  const withBlock = asRecord(step.with);
  return Object.values(withBlock).some((value) => /pull_request\.head|github\.head_ref/i.test(String(value)));
}

export function auditWorkflow(workflow: LoadedWorkflow): Evidence[] {
  const evidence: Evidence[] = [];
  const document = workflow.document;
  const workflowLocation = relative(process.cwd(), workflow.path).replaceAll("\\", "/");
  const pullRequestTarget = hasPullRequestTarget(document.on);
  const jobs = asRecord(document.jobs);

  for (const [jobName, jobValue] of Object.entries(jobs)) {
    const job = asRecord(jobValue);
    const steps = asArray(job.steps).map(asRecord);
    const idTokenWrite = hasIdTokenWrite(document, job);
    const hasCache = steps.some(stepUsesCache);

    if (pullRequestTarget) {
      evidence.push({
        ruleId: "githubActions.pullRequestTarget",
        severity: "high",
        score: 35,
        message: "Workflow uses pull_request_target, which runs with elevated trust for fork-triggered events.",
        location: `${workflowLocation}:on`,
        remediation: "Use pull_request for untrusted code or ensure no fork-controlled code executes.",
      });
    }

    if (pullRequestTarget && steps.some(checkoutUsesPullRequestHead)) {
      evidence.push({
        ruleId: "githubActions.pullRequestTargetCheckoutHead",
        severity: "critical",
        score: 60,
        message: "pull_request_target workflow checks out PR head code.",
        location: `${workflowLocation}:jobs.${jobName}.steps`,
        remediation: "Do not execute fork-controlled code in pull_request_target workflows.",
      });
    }

    if (idTokenWrite && hasCache) {
      evidence.push({
        ruleId: "githubActions.releaseCacheWithOidc",
        severity: "critical",
        score: 60,
        message: "Job combines OIDC id-token write permission with dependency cache usage.",
        location: `${workflowLocation}:jobs.${jobName}`,
        remediation: "Avoid restoring untrusted caches in publish/OIDC jobs.",
      });
    }

    for (const [index, step] of steps.entries()) {
      const uses = String(step.uses ?? "");
      if (!uses || !isExternalAction(uses) || isFullShaActionRef(uses)) continue;
      evidence.push({
        ruleId: "githubActions.requirePinnedActions",
        severity: "medium",
        score: 15,
        message: `Action reference is not pinned to a full commit SHA: ${uses}`,
        location: `${workflowLocation}:jobs.${jobName}.steps.${index}`,
        remediation: "Pin third-party actions to a full-length commit SHA for immutability.",
      });
    }
  }

  return evidence;
}

export function auditWorkflows(workflows: LoadedWorkflow[]): Evidence[] {
  return workflows.flatMap(auditWorkflow);
}

