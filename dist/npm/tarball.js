import { existsSync, mkdtempSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, extname, join, resolve } from "node:path";
import pacote from "pacote";
function readPackageJson(packageRoot) {
    const packageJsonPath = join(packageRoot, "package.json");
    if (!existsSync(packageJsonPath)) {
        throw new Error(`No package.json found at ${packageJsonPath}`);
    }
    return JSON.parse(readFileSync(packageJsonPath, "utf8"));
}
function asRecord(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return {};
    }
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, String(item)]));
}
export async function materializePackageTarget(target) {
    const resolved = resolve(process.cwd(), target);
    if (existsSync(resolved) && statSync(resolved).isDirectory()) {
        const packageJson = readPackageJson(resolved);
        return {
            name: String(packageJson.name ?? basename(resolved)),
            version: packageJson.version ? String(packageJson.version) : undefined,
            scripts: asRecord(packageJson.scripts),
            dependencies: asRecord(packageJson.dependencies),
            repository: packageJson.repository,
            maintainers: [],
            source: "local",
            rootPath: resolved,
        };
    }
    const extractionRoot = mkdtempSync(join(tmpdir(), "safepack-"));
    await pacote.extract(target, extractionRoot);
    const manifest = await pacote.manifest(target, { fullMetadata: true });
    const packument = await pacote.packument(manifest.name, { fullMetadata: true });
    return {
        name: manifest.name,
        version: manifest.version,
        scripts: asRecord(manifest.scripts),
        dependencies: asRecord(manifest.dependencies),
        publishTime: manifest.time?.[manifest.version] ?? packument.time?.[manifest.version],
        repository: manifest.repository,
        maintainers: manifest.maintainers,
        tarballUrl: manifest.dist?.tarball,
        source: "registry",
        rootPath: extractionRoot,
    };
}
export function listPackageFiles(rootPath) {
    const files = [];
    const queue = [rootPath];
    while (queue.length > 0) {
        const current = queue.pop();
        for (const entry of readdirSync(current, { withFileTypes: true })) {
            if (entry.name === "node_modules" || entry.name === ".git")
                continue;
            const fullPath = join(current, entry.name);
            if (entry.isDirectory()) {
                queue.push(fullPath);
            }
            else if (entry.isFile()) {
                files.push(fullPath);
            }
        }
    }
    return files;
}
export function isTextLikeFile(filePath) {
    if (basename(filePath) === "package.json")
        return true;
    return TEXT_EXTENSIONS.has(extname(filePath).toLowerCase());
}
const TEXT_EXTENSIONS = new Set([".js", ".cjs", ".mjs", ".ts", ".json", ".txt", ".yml", ".yaml"]);
export { pacote };
