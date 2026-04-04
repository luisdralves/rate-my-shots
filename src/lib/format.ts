/**
 * Format f-number for display: 1.8 → "f/1.8"
 */
export function formatFNumber(fNumber: number | null): string {
  if (fNumber == null) return "—";
  return `f/${fNumber}`;
}

/**
 * Format focal length for display: 50 → "50mm"
 */
export function formatFocalLength(focalLength: number | null): string {
  if (focalLength == null) return "—";
  return `${focalLength}mm`;
}

/**
 * Format exposure time for display. Already a string like "1/80" from Immich.
 */
export function formatExposureTime(exposureTime: string | null): string {
  if (!exposureTime) return "—";
  return `${exposureTime}s`;
}

/**
 * Format ISO for display: 640 → "ISO 640"
 */
export function formatIso(iso: number | null): string {
  if (iso == null) return "—";
  return `ISO ${iso}`;
}

/**
 * Format ELO for display, rounded to nearest integer.
 */
export function formatElo(elo: number): string {
  return Math.round(elo).toString();
}

/**
 * Build a W/L streak string from recent match results.
 * e.g. "WWLWL" (most recent first)
 */
export function formatStreak(
  results: Array<{ won: boolean }>,
  limit = 5,
): string {
  return results
    .slice(0, limit)
    .map((r) => (r.won ? "W" : "L"))
    .join("");
}
