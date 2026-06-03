import { execa } from "execa";
import { buildCheckReport } from "./check.js";
import { exitCodeForReport } from "../policy/policy.js";
import { renderReport } from "../report/render-report.js";

export interface InstallOptions {
  json?: boolean;
  sarif?: boolean;
  strict?: boolean;
  dryRun?: boolean;
  sandbox?: boolean;
  allowRisk?: string;
  policy?: string;
}

export async function runInstallCommand(target: string, options: InstallOptions = {}): Promise<number> {
  const report = await buildCheckReport(target, options);
  const renderedReport =
    report.decision === "block"
      ? {
          ...report,
          nextActions: [
            ...report.nextActions,
            "SafePack host installs run npm install --ignore-scripts; use --dry-run to inspect without installing.",
          ],
        }
      : report;
  console.log(renderReport(renderedReport, options));

  const exitCode = exitCodeForReport(report, Boolean(options.strict));
  if (exitCode !== 0 && !options.allowRisk) {
    console.error("SafePack blocked host install. Re-run with --allow-risk <reason> only after review.");
    return exitCode;
  }

  if (options.dryRun) {
    console.log("Dry run: host install was not executed.");
    return 0;
  }

  await execa("npm", ["install", target, "--ignore-scripts"], { stdio: "inherit" });
  return 0;
}
