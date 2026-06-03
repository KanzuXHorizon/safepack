import type { SafePackPolicy } from "./policy.js";

export const defaultPolicy: SafePackPolicy = {
  maxRiskScore: 60,
  warnRiskScore: 30,
  blockInstallScripts: true,
  minimumPackageAgeHours: 24,
  allowPackages: [],
  denyPackages: [],
  rules: {
    "githubActions.requirePinnedActions": "warn",
    "githubActions.releaseCacheWithOidc": "block",
  },
};

