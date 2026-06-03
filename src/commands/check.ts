import { analyzePackage } from "../analyzers/static-analyzer.js";
import { analyzePackageMetadata } from "../analyzers/metadata-analyzer.js";
import { materializePackageTarget } from "../npm/tarball.js";
import { applyBaseline, loadBaseline } from "../policy/baseline.js";
import { loadPolicy } from "../policy/policy-loader.js";
import { buildRiskReport, exitCodeForReport } from "../policy/policy.js";
import { renderReport } from "../report/render-report.js";
import { runSandboxPackageInstall } from "../sandbox/docker-runner.js";
import type { RiskReport } from "../report/evidence.js";

export interface CheckOptions {
  json?: boolean;
  sarif?: boolean;
  strict?: boolean;
  policy?: string;
  sandbox?: boolean;
  baseline?: string;
}

export async function buildCheckReport(target: string, options: CheckOptions = {}): Promise<RiskReport> {
  const policy = loadPolicy(process.cwd(), options.policy);
  const metadata = await materializePackageTarget(target);
  const evidence = [
    ...analyzePackage(metadata, policy.minimumPackageAgeHours),
    ...analyzePackageMetadata(metadata),
  ];

  if (options.sandbox) {
    const sandbox = await runSandboxPackageInstall(metadata.rootPath);
    if (!sandbox.supported) {
      evidence.push({
        ruleId: "sandbox.dockerUnavailable",
        severity: "medium",
        score: 30,
        message: sandbox.warning ?? "Docker sandbox unavailable.",
        remediation: "Install Docker or run without --sandbox for static-only analysis.",
      });
    } else if (!sandbox.executed) {
      evidence.push({
        ruleId: "sandbox.executionSkipped",
        severity: "medium",
        score: 30,
        message: sandbox.warning ?? "Docker sandbox did not execute.",
        remediation: "Review Docker availability and sandbox configuration.",
      });
    } else if ((sandbox.exitCode ?? 0) !== 0) {
      evidence.push({
        ruleId: "sandbox.installFailed",
        severity: "high",
        score: 30,
        message: `Sandbox install exited with code ${sandbox.exitCode}.`,
        location: "docker:npm-install",
        remediation: "Review sandbox stdout/stderr before allowing host install.",
      });
    } else {
      evidence.push({
        ruleId: "sandbox.installCompleted",
        severity: "low",
        score: 0,
        message: "Docker sandbox install completed without a non-zero exit.",
        location: "docker:npm-install",
      });
    }
  }

  return buildRiskReport(target, applyBaseline(target, evidence, loadBaseline(process.cwd(), options.baseline)), policy);
}

export async function runCheckCommand(target: string, options: CheckOptions = {}): Promise<number> {
  const report = await buildCheckReport(target, options);
  console.log(renderReport(report, options));
  return exitCodeForReport(report, Boolean(options.strict));
}
