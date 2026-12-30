import type { NextRequest } from "next/server";
import { RateLimitError } from "@/server/common/errors";

/**
 * Fixed-window in-memory rate limiter (per runtime instance).
 * In production with Redis configured, this is where the Redis
 * repository would take over (see env.REDIS_URL / capabilities.redis).
 */

const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(req: NextRequest, bucketKey: string, limit: number, windowMs: number): void {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "local";
  const key = `${bucketKey}:${ip}`;
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  existing.count += 1;
  if (existing.count > limit) {
    const waitSec = Math.ceil((existing.resetAt - now) / 1000);
    throw new RateLimitError(`Too many attempts — please retry in ${waitSec}s`);
  }
}

/** Periodic cleanup so the map does not grow unbounded. */
export function sweepRateLimits(): void {
  const now = Date.now();
  for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
}
