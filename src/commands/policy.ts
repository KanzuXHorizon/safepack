import { loadPolicy } from "../policy/policy-loader.js";

export function runPolicyExplainCommand(policyPath?: string): number {
  console.log(JSON.stringify(loadPolicy(process.cwd(), policyPath), null, 2));
  return 0;
}

