import { describe, expect, it } from "vitest";
import { redactSensitiveText } from "../src/ai/redaction.js";

describe("AI evidence redaction", () => {
  it("redacts common token, email, and private path shapes", () => {
    const fakeCredential = ["ghp", "abcdefghijklmnopqrstuvwxyz"].join("_");
    const input = `${fakeCredential} user@example.com C:\\Users\\Alice\\.ssh`;
    const output = redactSensitiveText(input);
    expect(output).not.toContain(fakeCredential);
    expect(output).not.toContain("user@example.com");
    expect(output).not.toContain("Alice");
  });

  it("does not redact npm package specs as emails", () => {
    const input = "diff-fixture@1.0.0..diff-fixture@1.0.1";

    expect(redactSensitiveText(input)).toBe(input);
  });
});
