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
export function parseClientIp(value: string | null, trustedHops?: number): string | null {
  if (!value) return null;
  const parts = value.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const hops = trustedHops ?? Number(process.env.TRUSTED_PROXY_HOPS ?? 1);
  const idx = Math.max(0, parts.length - hops);
  const candidate = parts[idx] ?? parts[parts.length - 1];
  if (!candidate || !isValidIp(candidate)) return null;
  return candidate;
}

export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const now = Date.now();
  const resetAt = new Date(now + windowMs);
  const currentTime = new Date(now);
  const rows = await prisma.$queryRaw<Array<{ count: number; resetAt: Date }>>`
    INSERT INTO "rate_limit_entries" ("key", "count", "resetAt", "updatedAt")
    VALUES (${key}, 1, ${resetAt}, ${currentTime})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "rate_limit_entries"."resetAt" <= ${currentTime}
          THEN 1
        ELSE "rate_limit_entries"."count" + 1
      END,
      "resetAt" = CASE
        WHEN "rate_limit_entries"."resetAt" <= ${currentTime}
          THEN ${resetAt}
        ELSE "rate_limit_entries"."resetAt"
      END,
      "updatedAt" = ${currentTime}
    RETURNING "count", "resetAt"
  `;
  const entry = rows[0];
  if (!entry) {
    throw new Error("RATE_LIMIT_ENTRY_NOT_CREATED");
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

export function createRateLimiter({
  limit,
  windowMs,
}: {
  limit: number;
  windowMs: number;
}) {
  return {
    async check(key: string): Promise<RateLimitResult> {
      return consumeRateLimit(key, limit, windowMs);
    },
  };
}
