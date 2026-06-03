import { describe, expect, it } from "vitest";
import { buildDockerSandboxArgs } from "../src/sandbox/docker-runner.js";

describe("Docker sandbox args", () => {
  it("uses read-only package mount and does not mount host secrets", () => {
    const args = buildDockerSandboxArgs("C:\\Users\\Example\\project\\fixture", {
      image: "node:test",
    });
    const joined = args.join(" ");

    expect(args).toContain("--network");
    expect(args).toContain("none");
    expect(args).toContain("--cap-drop");
    expect(args).toContain("ALL");
    expect(args).toContain("no-new-privileges");
    expect(args).toContain("C:\\Users\\Example\\project\\fixture:/package:ro");
    expect(joined).not.toContain(".ssh");
    expect(joined).not.toContain(".npmrc");
    expect(joined).not.toContain(".env");
    expect(joined).not.toContain(":/root");
    expect(joined).not.toContain(":/home");
  });
});

