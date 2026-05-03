import { randomBytes } from "node:crypto";
import { LRUCache } from "lru-cache";

const SESSION_TTL_MS = 7 * 24 * 60 * 60_000;
export const COOKIE_MAX_AGE_SECONDS = 90 * 24 * 60 * 60;

/*
 * Next.js evaluates route handlers and server components in separate module graphs in dev, so a
 * plain module-level cache is two distinct objects. Pinning to globalThis keeps a single instance
 * across both, so a session created in a route handler is visible to the layout's auth check.
 */
declare global {
  var __rmsSessions: LRUCache<string, true> | undefined;
}

if (!globalThis.__rmsSessions) {
  globalThis.__rmsSessions = new LRUCache<string, true>({
    max: 1_000,
    ttl: SESSION_TTL_MS,
    updateAgeOnGet: true,
  });
}
const sessions = globalThis.__rmsSessions;

export function createSession(): string {
  const token = randomBytes(32).toString("hex");
  sessions.set(token, true);
  return token;
}

export function isValidSession(token: string | undefined | null): boolean {
  if (!token) return false;
  return sessions.get(token) === true;
}

export function destroySession(token: string | undefined | null): void {
  if (!token) return;
  sessions.delete(token);
}
