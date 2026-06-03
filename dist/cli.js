#!/usr/bin/env node
import { Command } from "commander";
import { runCheckCommand, runDiffCommand, runGhaAuditCommand, runInstallCommand, runPolicyExplainCommand, runProvenanceCompareSourceCommand, runProvenanceCosignCommand, runProvenanceInspectCommand, runScanCommand, } from "./commands/index.js";
async function wrap(action) {
    try {
        process.exitCode = await action;
    }
    catch (error) {
        console.error(error instanceof Error ? error.message : String(error));
        process.exitCode = 3;
    }
}
const program = new Command();
program
    .name("safepack")
    .description("Local-first supply-chain firewall for npm packages and GitHub Actions workflows.")
    .version("0.1.0");
program
    .command("check")
    .argument("<target>", "npm package spec or local package directory")
    .option("--json", "emit JSON report")
    .option("--sarif", "emit SARIF report")
    .option("--strict", "exit non-zero for warnings")
    .option("--sandbox", "include Docker sandbox availability in the report")
    .option("--policy <path>", "policy file path")
    .option("--baseline <path>", "accepted-risk baseline file path")
    .action((target, options) => wrap(runCheckCommand(target, options)));
program
    .command("diff")
    .argument("<target>", "npm package spec for the current version")
    .option("--previous <spec>", "explicit previous npm package spec")
    .option("--json", "emit JSON report")
    .option("--sarif", "emit SARIF report")
    .option("--strict", "exit non-zero for warnings")
    .option("--policy <path>", "policy file path")
    .option("--baseline <path>", "accepted-risk baseline file path")
    .action((target, options) => wrap(runDiffCommand(target, options)));
program
    .command("install")
    .argument("<target>", "npm package spec")
    .option("--json", "emit JSON report")
    .option("--sarif", "emit SARIF report")
    .option("--strict", "exit non-zero for warnings")
    .option("--sandbox", "include Docker sandbox checks before host install")
    .option("--dry-run", "do not run host npm install")
    .option("--allow-risk <reason>", "override a block with a documented reason")
    .option("--policy <path>", "policy file path")
    .action((target, options) => wrap(runInstallCommand(target, options)));
program
    .command("scan")
    .argument("[path]", "project path", ".")
    .option("--json", "emit JSON report")
    .option("--sarif", "emit SARIF report")
    .option("--strict", "exit non-zero for warnings")
    .option("--osv", "query OSV for known npm vulnerabilities in package-lock.json")
    .option("--signatures", "run npm audit signatures and include provenance/signature evidence")
    .option("--include-attestations", "ask npm to include full attestation bundles in signature verification")
    .option("--policy <path>", "policy file path")
    .option("--baseline <path>", "accepted-risk baseline file path")
    .action((path, options) => wrap(runScanCommand(path, options)));
const gha = program.command("gha").description("GitHub Actions security checks");
gha
    .command("audit")
    .argument("[path]", "workflow file or directory", ".github/workflows")
    .option("--json", "emit JSON report")
    .option("--sarif", "emit SARIF report")
    .option("--strict", "exit non-zero for warnings")
    .option("--policy <path>", "policy file path")
    .option("--baseline <path>", "accepted-risk baseline file path")
    .action((path, options) => wrap(runGhaAuditCommand(path, options)));
const policy = program.command("policy").description("Policy helpers");
policy
    .command("explain")
    .option("--policy <path>", "policy file path")
    .action((options) => wrap(runPolicyExplainCommand(options.policy)));
const provenance = program.command("provenance").description("Package provenance and integrity checks");
provenance
    .command("inspect")
    .argument("<target>", "npm package spec or local package directory")
    .option("--json", "emit JSON report")
    .option("--sarif", "emit SARIF report")
    .option("--strict", "exit non-zero for warnings")
    .option("--policy <path>", "policy file path")
    .option("--baseline <path>", "accepted-risk baseline file path")
    .option("--check-tags", "check expected source tag candidates with git ls-remote")
    .action((target, options) => wrap(runProvenanceInspectCommand(target, options)));
provenance
    .command("compare-source")
    .argument("<target>", "npm package spec or local package directory")
    .requiredOption("--source <path>", "prepared source artifact directory to compare")
    .option("--json", "emit JSON report")
    .option("--sarif", "emit SARIF report")
    .option("--strict", "exit non-zero for warnings")
    .option("--policy <path>", "policy file path")
    .option("--baseline <path>", "accepted-risk baseline file path")
    .action((target, options) => wrap(runProvenanceCompareSourceCommand(target, options)));
provenance
    .command("cosign")
    .argument("<artifact>", "artifact path to verify with cosign verify-blob")
    .option("--signature <path>", "signature path")
    .option("--bundle <path>", "Sigstore bundle path")
    .option("--certificate-identity <identity>", "expected certificate identity")
    .option("--certificate-oidc-issuer <issuer>", "expected OIDC issuer")
    .option("--json", "emit JSON report")
    .option("--sarif", "emit SARIF report")
    .option("--strict", "exit non-zero for warnings")
    .option("--policy <path>", "policy file path")
    .option("--baseline <path>", "accepted-risk baseline file path")
    .action((artifact, options) => wrap(runProvenanceCosignCommand(artifact, options)));
await program.parseAsync();
