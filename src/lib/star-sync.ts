import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { assets, meta } from "@/db/schema";
import { updateAsset } from "./immich";

// Percentile thresholds matching a normal distribution.
// Each entry is the upper bound of the percentile (0–1) for its star rating.
const PERCENTILE_THRESHOLDS = [
  { stars: 1, upperBound: 0.0668 }, // bottom ~7%
  { stars: 2, upperBound: 0.3085 }, // next ~24%
  { stars: 3, upperBound: 0.6915 }, // middle ~38%
  { stars: 4, upperBound: 0.9332 }, // next ~24%
  { stars: 5, upperBound: 1.0 }, // top ~7%
] as const;

// Map a rank (0-indexed, descending Elo) to its star bucket given the total
// population size. Used both when writing stars back to Immich and when
// anchoring new asset Elos post-shift, so the two paths stay self-consistent.
export function bucketByPercentileRank(
  rank: number,
  total: number,
): 1 | 2 | 3 | 4 | 5 {
  const percentileFromBottom = 1 - (rank + 0.5) / total;
  return (
    PERCENTILE_THRESHOLDS.find((t) => percentileFromBottom <= t.upperBound)
      ?.stars ?? 3
  );
}

export async function getStarShiftAt(): Promise<string | null> {
  const [row] = await db
    .select({ starShiftAt: meta.starShiftAt })
    .from(meta)
    .where(eq(meta.id, "singleton"));
  return row?.starShiftAt ?? null;
}

async function markStarShifted(): Promise<void> {
  const now = new Date().toISOString();
  await db
    .insert(meta)
    .values({ id: "singleton", starShiftAt: now })
    .onConflictDoUpdate({
      target: meta.id,
      // Only set on first apply — re-runs leave the original timestamp.
      set: { starShiftAt: sql`COALESCE(${meta.starShiftAt}, ${now})` },
    });
}

export interface StarMapping {
  assetId: string;
  eloVerified: number;
  stars: 1 | 2 | 3 | 4 | 5;
}

export interface StarPreview {
  total: number;
  buckets: Record<1 | 2 | 3 | 4 | 5, number>;
  mappings: StarMapping[];
}

export async function computeStarRatings(): Promise<StarPreview> {
  const rows = await db
    .select({
      id: assets.id,
      eloVerified: assets.eloVerified,
    })
    .from(assets)
    .where(eq(assets.active, true))
    .orderBy(desc(assets.eloVerified));

  const total = rows.length;
  const buckets: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };
  const mappings: StarMapping[] = [];

  rows.forEach((row, i) => {
    const stars = bucketByPercentileRank(i, total);
    buckets[stars]++;
    mappings.push({
      assetId: row.id,
      eloVerified: row.eloVerified,
      stars,
    });
  });

  return { total, buckets, mappings };
}

export interface ApplyResult {
  total: number;
  succeeded: number;
  failed: number;
  errors: Array<{ assetId: string; error: string }>;
}

export async function applyStarRatings(
  mappings: StarMapping[],
): Promise<ApplyResult> {
  let succeeded = 0;
  const errors: Array<{ assetId: string; error: string }> = [];

  for (const m of mappings) {
    try {
      await updateAsset({ id: m.assetId, updateAssetDto: { rating: m.stars } });
      succeeded++;
    } catch (e) {
      errors.push({
        assetId: m.assetId,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }

  if (succeeded > 0) {
    if (errors.length > 0) {
      console.warn(
        `applyStarRatings: partial apply — ${succeeded} succeeded, ${errors.length} failed; flipping star-shift flag based on partial success.`,
      );
    }
    await markStarShifted();
  }

  return {
    total: mappings.length,
    succeeded,
    failed: errors.length,
    errors,
  };
}
