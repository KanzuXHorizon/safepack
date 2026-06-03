import { describe, expect, it } from "vitest";
import { analyzePackageMetadata } from "../src/analyzers/metadata-analyzer.js";
import type { PackageMetadata } from "../src/npm/package-metadata.js";

describe("registry metadata analyzer", () => {
  it("flags weak registry provenance signals", () => {
    const metadata: PackageMetadata = {
      name: "fixture",
      version: "1.0.0",
      scripts: {},
      dependencies: {},
      source: "registry",
      rootPath: ".",
      tarballUrl: "https://example.test/fixture.tgz",
    };

    const ruleIds = analyzePackageMetadata(metadata).map((item) => item.ruleId);
    expect(ruleIds).toContain("metadata.missingRepository");
    expect(ruleIds).toContain("metadata.missingPublishTime");
    expect(ruleIds).toContain("metadata.missingMaintainers");
    expect(ruleIds).toContain("metadata.nonRegistryTarball");
  });

  it("does not flag local fixture packages", () => {
    const metadata: PackageMetadata = {
      name: "fixture",
      version: "1.0.0",
      scripts: {},
      dependencies: {},
      source: "local",
      rootPath: ".",
    };

    expect(analyzePackageMetadata(metadata)).toEqual([]);
  });
});

