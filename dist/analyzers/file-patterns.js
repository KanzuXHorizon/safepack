export const TEXT_FILE_EXTENSIONS = new Set([
    ".cjs",
    ".js",
    ".json",
    ".mjs",
    ".ts",
    ".txt",
    ".yaml",
    ".yml",
]);
export const SUSPICIOUS_PATTERNS = [
    {
        ruleId: "code.child-process",
        pattern: /\bchild_process\b|\bexecSync\b|\bspawnSync\b/g,
        score: 30,
        message: "Package content references process execution primitives.",
        remediation: "Review why install-time or package code needs to spawn commands.",
    },
    {
        ruleId: "code.eval",
        pattern: /\beval\s*\(|new\s+Function\s*\(/g,
        score: 30,
        message: "Package content references dynamic code execution.",
        remediation: "Avoid packages that rely on eval-like execution unless reviewed.",
    },
    {
        ruleId: "code.network-shell",
        pattern: /\b(curl|wget|powershell|Invoke-WebRequest)\b/g,
        score: 25,
        message: "Package content references shell-based network download tools.",
        remediation: "Review for downloader behavior before installing.",
    },
    {
        ruleId: "secret-path.env",
        pattern: /\.env\b|\.npmrc\b|\.ssh\b|id_rsa|GITHUB_TOKEN|NPM_TOKEN/g,
        score: 35,
        message: "Package content references sensitive local secret paths or token names.",
        remediation: "Do not allow this package to run outside a sandbox without review.",
    },
    {
        ruleId: "code.encoded-payload",
        pattern: /fromCharCode|atob\s*\(|Buffer\.from\s*\([^)]*["']base64["']/g,
        score: 20,
        message: "Package content contains encoded-payload indicators.",
        remediation: "Inspect decoded behavior before trusting this package.",
    },
];
