import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { isTextLikeFile, listPackageFiles } from "../npm/tarball.js";
import { SUSPICIOUS_PATTERNS } from "./file-patterns.js";
const LIFECYCLE_SCRIPTS = new Set(["preinstall", "install", "postinstall", "prepare"]);
export function analyzePackage(metadata, minimumPackageAgeHours = 24) {
    const evidence = [];
    const patternHits = new Map();
    for (const [scriptName, script] of Object.entries(metadata.scripts)) {
        if (LIFECYCLE_SCRIPTS.has(scriptName)) {
            evidence.push({
                ruleId: `install-script.${scriptName}`,
                severity: "high",
                score: 40,
                message: `Package declares ${scriptName} lifecycle script: ${script}`,
                location: "package.json:scripts",
                remediation: "Run only in quarantine or require manual approval.",
            });
        }
    }
    if (metadata.publishTime) {
        const ageHours = (Date.now() - new Date(metadata.publishTime).getTime()) / 1000 / 60 / 60;
        if (Number.isFinite(ageHours) && ageHours < minimumPackageAgeHours) {
            evidence.push({
                ruleId: "metadata.fresh-version",
                severity: "medium",
                score: 15,
                message: `Package version was published ${ageHours.toFixed(1)} hours ago.`,
                location: "registry:time",
                remediation: "Delay adoption or require manual review for fresh versions.",
            });
        }
    }
    for (const filePath of listPackageFiles(metadata.rootPath)) {
        if (!isTextLikeFile(filePath))
            continue;
        const content = readFileSync(filePath, "utf8");
        const location = relative(metadata.rootPath, filePath).replaceAll("\\", "/");
        for (const rule of SUSPICIOUS_PATTERNS) {
            if (rule.pattern.test(content)) {
                const hit = patternHits.get(rule.ruleId) ?? {
                    score: rule.score,
                    severity: rule.score >= 30 ? "high" : "medium",
                    message: rule.message,
                    remediation: rule.remediation,
                    locations: [],
                };
                hit.locations.push(location);
                patternHits.set(rule.ruleId, hit);
            }
            rule.pattern.lastIndex = 0;
        }
    }
    for (const [ruleId, hit] of patternHits.entries()) {
        const extraCount = Math.max(0, hit.locations.length - 1);
        evidence.push({
            ruleId,
            severity: hit.severity,
            score: hit.score,
            message: extraCount > 0 ? `${hit.message} (${hit.locations.length} files matched.)` : hit.message,
            location: extraCount > 0 ? `${hit.locations[0]} (+${extraCount} more)` : hit.locations[0],
            remediation: hit.remediation,
        });
    }
    return evidence;
}
