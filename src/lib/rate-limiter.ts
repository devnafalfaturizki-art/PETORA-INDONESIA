export type RateLimitEntry = {
  count: number;
  resetAt: number;
};

export function createRateLimiter({
  limit,
  windowMs,
}: {
  limit: number;
  windowMs: number;
}) {
  const entries = new Map<string, RateLimitEntry>();

  return {
    isLimited(key: string, now = Date.now()) {
      const entry = entries.get(key);
      if (!entry || entry.resetAt <= now) {
        entries.set(key, { count: 1, resetAt: now + windowMs });
        return false;
      }

      entry.count += 1;
      return entry.count > limit;
    },
  };
}
