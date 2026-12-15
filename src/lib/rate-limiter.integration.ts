import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { consumeRateLimit } from "@/lib/rate-limiter";

const key = `integration:${Date.now()}`;

describe("consumeRateLimit database integration", () => {
  beforeAll(async () => {
    await prisma.rateLimitEntry.deleteMany({ where: { key } });
  });

  afterAll(async () => {
    await prisma.rateLimitEntry.deleteMany({ where: { key } });
    await prisma.$disconnect();
  });

  it("increments concurrent requests atomically", async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, () => consumeRateLimit(key, 10, 60_000)),
    );

    expect(results.filter((result) => result.limited)).toHaveLength(10);
  });
});
