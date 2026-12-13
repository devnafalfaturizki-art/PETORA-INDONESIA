import { describe, expect, it, vi, beforeEach } from "vitest";

const findUnique = vi.fn();
const update = vi.fn();
const create = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: {
    rateLimitEntry: {
      findUnique: (...args: unknown[]) => findUnique(...args),
      update: (...args: unknown[]) => update(...args),
      create: (...args: unknown[]) => create(...args),
    },
  },
}));

import { cleanupRateLimitEntries, consumeRateLimit, createRateLimiter, parseClientIp } from "./rate-limiter";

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
    findUnique.mockReset();
    update.mockReset();
    create.mockReset();
  });

  it("creates an entry and allows requests under the limit", async () => {
    findUnique.mockResolvedValue(null);
    create.mockResolvedValue({ key: "k", count: 1, resetAt: new Date(Date.now() + 60000) });
    const result = await consumeRateLimit("k", 2, 60000);
    expect(result.limited).toBe(false);
  });

  it("blocks when count exceeds the limit", async () => {
    findUnique.mockResolvedValue({ key: "k", count: 5, resetAt: new Date(Date.now() + 60000) });
    update.mockResolvedValue({ key: "k", count: 6, resetAt: new Date(Date.now() + 60000) });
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
