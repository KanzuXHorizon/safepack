import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { parse } from "yaml";
function workflowFiles(inputPath) {
    const resolved = resolve(process.cwd(), inputPath);
    if (!existsSync(resolved)) {
        throw new Error(`Workflow path does not exist: ${inputPath}`);
    }
    if (statSync(resolved).isFile()) {
        return [resolved];
    }
    const files = [];
    const queue = [resolved];
    while (queue.length > 0) {
        const current = queue.pop();
        for (const entry of readdirSync(current, { withFileTypes: true })) {
            const fullPath = join(current, entry.name);
            if (entry.isDirectory()) {
                queue.push(fullPath);
            }
            else if (entry.isFile() && [".yml", ".yaml"].includes(extname(entry.name).toLowerCase())) {
                files.push(fullPath);
            }
        }
    }
    return files.sort();
}
export function loadWorkflows(inputPath) {
    return workflowFiles(inputPath).map((path) => {
        const document = parse(readFileSync(path, "utf8"));
        return { path, document: document ?? {} };
    });
}
