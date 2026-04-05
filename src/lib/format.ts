/**
 * Format f-number for display: 1.8 → "f/1.8"
 */
export function formatFNumber(fNumber: number | null): string {
  if (!fNumber) return "—";
  return `f/${fNumber}`;
}

/**
 * Format focal length for display: 50 → "50mm"
 */
export function formatFocalLength(focalLength: number | null): string {
  if (!focalLength) return "—";
  return `${focalLength}mm`;
}

/**
 * Format exposure time (in seconds) for display.
 * e.g. 0.0125 → "1/80s", 1.5 → "1.5s"
 */
export function formatExposureTime(exposureTime: number | null): string {
  if (!exposureTime) return "—";
  if (exposureTime >= 1) return `${exposureTime}s`;
  // Express as fraction
  const denominator = Math.round(1 / exposureTime);
  return `1/${denominator}s`;
}

/**
 * Format ISO for display: 640 → "ISO 640"
 */
export function formatIso(iso: number | null): string {
  if (!iso) return "—";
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
