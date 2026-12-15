import { describe, expect, it } from "vitest";
import { isValidCronSecret } from "./cron-auth";

describe("isValidCronSecret", () => {
  const secret = "test-cron-secret-with-at-least-32-characters";

  it("accepts a valid bearer secret", () => {
    expect(isValidCronSecret(`Bearer ${secret}`, secret)).toBe(true);
  });

  it("rejects missing or invalid secrets", () => {
    expect(isValidCronSecret(null, secret)).toBe(false);
    expect(isValidCronSecret("Bearer wrong", secret)).toBe(false);
    expect(isValidCronSecret(`Basic ${secret}`, secret)).toBe(false);
  });
});
