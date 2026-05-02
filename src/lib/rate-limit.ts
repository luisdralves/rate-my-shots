interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

const BASE_WINDOW_MS = 60_000; // 1 minute
const BASE_LIMIT = 30; // votes per window
const BACKOFF_MULTIPLIER = 2;
const MAX_WINDOW_MS = 30 * 60_000; // 30 minutes max

/**
 * Per-IP rate limiter with exponential backoff.
 * Returns { allowed, retryAfterMs } where retryAfterMs is 0 if allowed.
 */
export function checkRateLimit(ip: string): {
  allowed: boolean;
  retryAfterMs: number;
} {
  if (process.env.NODE_ENV === "development") {
    return { allowed: true, retryAfterMs: 0 };
  }

  const now = Date.now();
  const entry = store.get(ip);

  if (!entry || now >= entry.resetAt) {
    // Fresh window or expired — reset
    store.set(ip, { count: 1, resetAt: now + BASE_WINDOW_MS });
    return { allowed: true, retryAfterMs: 0 };
  }

  if (entry.count < BASE_LIMIT) {
    entry.count++;
    return { allowed: true, retryAfterMs: 0 };
  }

  // Over limit — extend window with exponential backoff
  const overage = entry.count - BASE_LIMIT + 1;
  const backoffMs = Math.min(
    BASE_WINDOW_MS * BACKOFF_MULTIPLIER ** overage,
    MAX_WINDOW_MS,
  );
  entry.count++;
  entry.resetAt = now + backoffMs;

  return { allowed: false, retryAfterMs: backoffMs };
}

// Cleanup stale entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of store) {
    if (now >= entry.resetAt) store.delete(ip);
  }
}, 5 * 60_000);
