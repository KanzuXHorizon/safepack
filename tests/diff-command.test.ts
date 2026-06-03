import { afterEach, describe, expect, it, vi } from "vitest";
import { runDiffCommand } from "../src/commands/diff.js";

describe("diff command", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns block exit code for added install script diff", async () => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    const exitCode = await runDiffCommand("./tests/fixtures/packages/diff-current", {
      previous: "./tests/fixtures/packages/diff-prev",
      json: true,
    });

    expect(exitCode).toBe(1);
  });
});

