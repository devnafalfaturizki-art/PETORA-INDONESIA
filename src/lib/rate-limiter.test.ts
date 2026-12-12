import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limiter";

describe("createRateLimiter", () => {
  it("allows up to the limit and blocks afterward", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });

    expect(limiter.isLimited("user", 100)).toBe(false);
    expect(limiter.isLimited("user", 200)).toBe(false);
    expect(limiter.isLimited("user", 300)).toBe(true);
  });

  it("resets after the window", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000 });

    expect(limiter.isLimited("user", 100)).toBe(false);
    expect(limiter.isLimited("user", 200)).toBe(true);
    expect(limiter.isLimited("user", 1200)).toBe(false);
  });
});
