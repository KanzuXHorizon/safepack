import { execa } from "execa";
export function buildDockerSandboxArgs(packageRoot, options = {}) {
    const image = options.image ?? "node:24-alpine";
    return [
        "run",
        "--rm",
        "--network",
        "none",
        "--cap-drop",
        "ALL",
        "--security-opt",
        "no-new-privileges",
        "--memory",
        "512m",
        "--cpus",
        "1",
        "--tmpfs",
        "/tmp:rw,noexec,nosuid,size=128m",
        "-e",
        "HOME=/tmp",
        "-e",
        "npm_config_cache=/tmp/npm-cache",
        "-v",
        `${packageRoot}:/package:ro`,
        "-w",
        "/workspace",
        image,
        "sh",
        "-lc",
        "npm init -y >/dev/null 2>&1 && npm install /package --foreground-scripts --ignore-scripts=false",
    ];
}
export async function checkDockerAvailable() {
    try {
        await execa("docker", ["version", "--format", "{{.Server.Version}}"]);
        return true;
    }
    catch {
        return false;
    }
}
export async function runSandboxPackageInstall(packageRoot, options = {}) {
    const supported = await checkDockerAvailable();
    if (!supported) {
        return {
            supported: false,
            executed: false,
            warning: "Docker is not available; sandbox behavior checks were skipped.",
        };
    }
    const command = buildDockerSandboxArgs(packageRoot, options);
    try {
        const result = await execa("docker", command, {
            timeout: options.timeoutMs ?? 30_000,
            reject: false,
        });
        return {
            supported: true,
            executed: true,
            exitCode: result.exitCode,
            stdout: result.stdout,
            stderr: result.stderr,
            command,
            packageRoot,
        };
    }
    catch (error) {
        return {
            supported: true,
            executed: false,
            warning: error instanceof Error ? error.message : String(error),
            command,
            packageRoot,
        };
    }
}
