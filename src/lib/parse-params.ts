/*
 * Tiny query-param helpers. Server-side validation; never trust the client to keep page or limit
 * within sane bounds.
 */

const MAX_PAGE = 400;

export function parsePage(value: string | null): number {
  if (!value) return 0;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(Math.floor(n), MAX_PAGE);
}

export function parseLimit(
  value: string | null,
  defaultLimit: number,
  maxLimit: number,
): number {
  if (!value) return defaultLimit;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1) return defaultLimit;
  return Math.min(Math.floor(n), maxLimit);
}

export function parseEnum<T extends string>(
  value: string | null,
  allowed: readonly T[],
  fallback: T,
): T {
  if (value && (allowed as readonly string[]).includes(value)) {
    return value as T;
  }
  return fallback;
}
