import { prisma } from "@/lib/db";

export type RateLimitResult = {
  limited: boolean;
  retryAfterMs: number;
};

const IP_REGEX = /^(?:(?:\d{1,3}\.){3}\d{1,3}|\[?[0-9a-fA-F:]+\]?)$/;

export function isValidIp(value: string): boolean {
  return IP_REGEX.test(value.trim());
}

/**
 * Extracts the client IP from proxy headers. Only well-formed entries in
 * X-Forwarded-For are trusted; otherwise the request is treated as
 * coming from an untrusted source ("unknown").
 */
export function parseClientIp(value: string | null): string | null {
  if (!value) return null;
  const first = value.split(",")[0]?.trim();
  if (!first || !isValidIp(first)) return null;
  return first;
}

export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const now = Date.now();
  let entry = await prisma.rateLimitEntry.findUnique({ where: { key } });
  if (!entry || entry.resetAt.getTime() <= now) {
    entry = await prisma.rateLimitEntry.create({
      data: {
        key,
        count: 1,
        resetAt: new Date(now + windowMs),
      },
    });
  } else {
    entry = await prisma.rateLimitEntry.update({
      where: { key },
      data: { count: { increment: 1 }, updatedAt: new Date() },
    });
  }
  if (entry.count > limit) {
    return {
      limited: true,
      retryAfterMs: Math.max(0, entry.resetAt.getTime() - now),
    };
  }
  return { limited: false, retryAfterMs: 0 };
}

export async function cleanupRateLimitEntries(now = new Date()) {
  await prisma.rateLimitEntry.deleteMany({
    where: { resetAt: { lt: now } },
  });
}

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  return {
    async check(key: string): Promise<RateLimitResult> {
      return consumeRateLimit(key, limit, windowMs);
    },
  };
}
