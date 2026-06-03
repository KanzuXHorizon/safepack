import { afterEach, describe, expect, it, vi } from "vitest";
import { execa } from "execa";
import { runInstallCommand } from "../src/commands/install.js";

vi.mock("execa", () => ({
  execa: vi.fn(async () => ({ exitCode: 0 })),
}));

describe("safe install command", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.mocked(execa).mockClear();
  });

  it("does not proceed to host install when policy blocks", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const exitCode = await runInstallCommand("./tests/fixtures/packages/postinstall", {
      dryRun: true,
      json: true,
    });
    const report = JSON.parse(String(logSpy.mock.calls[0]?.[0])) as { nextActions: string[] };

    expect(exitCode).toBe(1);
    expect(report.nextActions).toContain(
      "SafePack host installs run npm install --ignore-scripts; use --dry-run to inspect without installing.",
    );
  });

  it("allows dry-run for benign package without host install", async () => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);

    const exitCode = await runInstallCommand("./tests/fixtures/packages/benign", {
      dryRun: true,
    });

    expect(exitCode).toBe(0);
  });

  it("runs allowed host installs with lifecycle scripts disabled", async () => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);

    const exitCode = await runInstallCommand("./tests/fixtures/packages/benign");

    expect(exitCode).toBe(0);
    expect(execa).toHaveBeenCalledWith(
      "npm",
      ["install", "./tests/fixtures/packages/benign", "--ignore-scripts"],
      { stdio: "inherit" },
    );
  });

  it("keeps lifecycle scripts disabled when a block is explicitly overridden", async () => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);

    const exitCode = await runInstallCommand("./tests/fixtures/packages/postinstall", {
      allowRisk: "reviewed fixture risk",
    });

    expect(exitCode).toBe(0);
    expect(execa).toHaveBeenCalledWith(
      "npm",
      ["install", "./tests/fixtures/packages/postinstall", "--ignore-scripts"],
      { stdio: "inherit" },
    );
  });
});
