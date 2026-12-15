import { describe, expect, it, vi, beforeEach } from "vitest";

const queryRaw = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: {
    $queryRaw: (...args: unknown[]) => queryRaw(...args),
  },
}));

import {
  consumeRateLimit,
  createRateLimiter,
  parseClientIp,
} from "./rate-limiter";

describe("parseClientIp", () => {
  it("extracts the first valid forwarded IP", () => {
    expect(parseClientIp("203.0.113.5, 10.0.0.1")).toBe("203.0.113.5");
  });

  it("rejects malformed proxy headers", () => {
    expect(parseClientIp("not-an-ip")).toBeNull();
    expect(parseClientIp(null)).toBeNull();
  });
});

describe("consumeRateLimit", () => {
  beforeEach(() => {
    queryRaw.mockReset();
  });

  it("creates an entry and allows requests under the limit", async () => {
    queryRaw.mockResolvedValue([
      { key: "k", count: 1, resetAt: new Date(Date.now() + 60000) },
    ]);
    const result = await consumeRateLimit("k", 2, 60000);
    expect(result.limited).toBe(false);
    expect(queryRaw).toHaveBeenCalledOnce();
  });

  it("blocks when count exceeds the limit", async () => {
    queryRaw.mockResolvedValue([
      { key: "k", count: 6, resetAt: new Date(Date.now() + 60000) },
    ]);
    const result = await consumeRateLimit("k", 5, 60000);
    expect(result.limited).toBe(true);
  });
});

describe("createRateLimiter", () => {
  it("exposes an async check", async () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000 });
    expect(typeof limiter.check).toBe("function");
  });
});
