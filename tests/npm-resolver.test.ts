import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { listPackageFiles, materializePackageTarget } from "../src/npm/tarball.js";

describe("npm package materialization", () => {
  it("reads local package metadata without running scripts", async () => {
    const target = resolve("tests", "fixtures", "packages", "postinstall");
    const metadata = await materializePackageTarget(target);

    expect(metadata.name).toBe("postinstall-fixture");
    expect(metadata.source).toBe("local");
    expect(metadata.scripts.postinstall).toBe("node install.js");
  });

  it("lists package files while skipping nested dependency folders", () => {
    const target = resolve("tests", "fixtures", "packages", "benign");
    const files = listPackageFiles(target).map((file) => file.replaceAll("\\", "/"));

    expect(files.some((file) => file.endsWith("/package.json"))).toBe(true);
    expect(files.some((file) => file.includes("/node_modules/"))).toBe(false);
  });
});

