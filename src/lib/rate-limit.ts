import { LRUCache } from "lru-cache";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const BACKOFF_MULTIPLIER = 2;

const BASE_WINDOW_MS = 60_000;
const BASE_LIMIT = 60;
const BASE_MAX_BACKOFF_MS = 30 * 60_000;

const LOGIN_WINDOW_MS = 5 * 60_000;
const LOGIN_LIMIT = 5;
const LOGIN_MAX_BACKOFF_MS = 24 * 60 * 60_000;

const IMG_WINDOW_MS = 60_000;
const IMG_LIMIT = 1_000;
const IMG_MAX_BACKOFF_MS = 30 * 60_000;

/*
 * Pin to globalThis so the counters survive across module graphs and dev HMR rebuilds. Without
 * this, a server component reaching for the limiter would see an independent (empty) cache.
 */
declare global {
  var __rmsRateLimit: LRUCache<string, RateLimitEntry> | undefined;
  var __rmsLoginRateLimit: LRUCache<string, RateLimitEntry> | undefined;
  var __rmsImgRateLimit: LRUCache<string, RateLimitEntry> | undefined;
}

if (!globalThis.__rmsRateLimit) {
  globalThis.__rmsRateLimit = new LRUCache<string, RateLimitEntry>({
    max: 10_000,
    ttl: BASE_MAX_BACKOFF_MS,
  });
}
if (!globalThis.__rmsLoginRateLimit) {
  globalThis.__rmsLoginRateLimit = new LRUCache<string, RateLimitEntry>({
    max: 1_000,
    ttl: LOGIN_MAX_BACKOFF_MS,
  });
}
if (!globalThis.__rmsImgRateLimit) {
  globalThis.__rmsImgRateLimit = new LRUCache<string, RateLimitEntry>({
    max: 10_000,
    ttl: IMG_MAX_BACKOFF_MS,
  });
}
const store = globalThis.__rmsRateLimit;
const loginStore = globalThis.__rmsLoginRateLimit;
const imgStore = globalThis.__rmsImgRateLimit;

interface LimiterConfig {
  store: LRUCache<string, RateLimitEntry>;
  windowMs: number;
  limit: number;
  maxBackoffMs: number;
}

function check(
  { store, windowMs, limit, maxBackoffMs }: LimiterConfig,
  ip: string,
): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  const entry = store.get(ip);

  if (!entry || now >= entry.resetAt) {
    store.set(ip, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterMs: 0 };
  }

  if (entry.count < limit) {
    entry.count++;
    return { allowed: true, retryAfterMs: 0 };
  }

  const overage = entry.count - limit + 1;
  const backoffMs = Math.min(
    windowMs * BACKOFF_MULTIPLIER ** overage,
    maxBackoffMs,
  );
  entry.count++;
  entry.resetAt = now + backoffMs;

  return { allowed: false, retryAfterMs: backoffMs };
}

export function checkRateLimit(ip: string): {
  allowed: boolean;
  retryAfterMs: number;
} {
  if (process.env.NODE_ENV === "development") {
    return { allowed: true, retryAfterMs: 0 };
  }
  return check(
    {
      store,
      windowMs: BASE_WINDOW_MS,
      limit: BASE_LIMIT,
      maxBackoffMs: BASE_MAX_BACKOFF_MS,
    },
    ip,
  );
}

/**
 * Stricter limiter for login attempts: 5 per 5 minutes, then exponential
 * backoff up to 24h. Counter is per-IP and survives until the LRU evicts.
 */
export function checkLoginRateLimit(ip: string): {
  allowed: boolean;
  retryAfterMs: number;
} {
  return check(
    {
      store: loginStore,
      windowMs: LOGIN_WINDOW_MS,
      limit: LOGIN_LIMIT,
      maxBackoffMs: LOGIN_MAX_BACKOFF_MS,
    },
    ip,
  );
}

/**
 * Looser limiter for the image proxy: gallery/voting pages can fan out to
 * dozens of thumbnails per render, so the general limiter would 429 a normal
 * browse session. Browser caching handles repeat hits; this just bounds a
 * misbehaving client.
 */
export function checkImgRateLimit(ip: string): {
  allowed: boolean;
  retryAfterMs: number;
} {
  if (process.env.NODE_ENV === "development") {
    return { allowed: true, retryAfterMs: 0 };
  }
  return check(
    {
      store: imgStore,
      windowMs: IMG_WINDOW_MS,
      limit: IMG_LIMIT,
      maxBackoffMs: IMG_MAX_BACKOFF_MS,
    },
    ip,
  );
}

export function noteLoginSuccess(ip: string): void {
  loginStore.delete(ip);
}
