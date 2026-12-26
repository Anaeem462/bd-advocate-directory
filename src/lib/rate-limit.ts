/**
 * [বাংলা নোট] OTP, লগইন, পাবলিক সার্চ ও ফর্ম সাবমিশনের জন্য sliding-window রেট লিমিটার (মাল্টি-ইনস্ট্যান্সে Redis-এ বদলানো যাবে)।
 */

/**
 * Lightweight sliding-window rate limiter.
 * Uses an in-memory Map for single-instance/dev deployments and can be swapped
 * for Redis when REDIS_URL is configured for multi-instance production.
 */

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

// Opportunistic pruning every 5 minutes to prevent unbounded growth
let lastPrune = Date.now();
function prune(now: number, maxAgeMs: number) {
  if (now - lastPrune < 5 * 60 * 1000) return;
  lastPrune = now;
  for (const [k, b] of buckets.entries()) {
    const alive = b.timestamps.filter((t) => now - t < maxAgeMs);
    if (alive.length === 0) buckets.delete(k);
    else b.timestamps = alive;
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): RateLimitResult {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  prune(now, Math.max(windowMs, 3600_000));

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    const resetAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, bucket);
    return { allowed: false, remaining: 0, resetAfterSeconds };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return {
    allowed: true,
    remaining: Math.max(0, limit - bucket.timestamps.length),
    resetAfterSeconds: windowSeconds,
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}
