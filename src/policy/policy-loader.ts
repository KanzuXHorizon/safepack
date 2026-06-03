import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defaultPolicy } from "./default-policy.js";
import { policySchema, type SafePackPolicy } from "./policy.js";

export function loadPolicy(cwd = process.cwd(), policyPath?: string): SafePackPolicy {
  const resolvedPath = policyPath ? resolve(cwd, policyPath) : resolve(cwd, "safepack.policy.json");
  if (!existsSync(resolvedPath)) {
    return defaultPolicy;
  }

  const raw = JSON.parse(readFileSync(resolvedPath, "utf8"));
  return policySchema.parse({
    ...defaultPolicy,
    ...raw,
    rules: {
      ...defaultPolicy.rules,
      ...(raw.rules ?? {}),
    },
  });
}

