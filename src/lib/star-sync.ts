import { desc } from "drizzle-orm";
import { db } from "@/db";
import { assets } from "@/db/schema";
import { updateAssetRating } from "./immich";

// Percentile thresholds matching a normal distribution.
// Each entry is the upper bound of the percentile (0–1) for its star rating.
const PERCENTILE_THRESHOLDS = [
  { stars: 1, upperBound: 0.0668 }, // bottom ~7%
  { stars: 2, upperBound: 0.3085 }, // next ~24%
  { stars: 3, upperBound: 0.6915 }, // middle ~38%
  { stars: 4, upperBound: 0.9332 }, // next ~24%
  { stars: 5, upperBound: 1.0 }, // top ~7%
] as const;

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

  // rows are sorted descending by ELO, so rank 0 = highest, rank total-1 = lowest
  // percentile-from-top = (rank + 0.5) / total → percentile-from-bottom = 1 - that
  rows.forEach((row, i) => {
    const percentileFromBottom = 1 - (i + 0.5) / total;
    const stars =
      PERCENTILE_THRESHOLDS.find((t) => percentileFromBottom <= t.upperBound)
        ?.stars ?? 3;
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
      await updateAssetRating(m.assetId, m.stars);
      succeeded++;
    } catch (e) {
      errors.push({
        assetId: m.assetId,
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }

  return {
    total: mappings.length,
    succeeded,
    failed: errors.length,
    errors,
  };
}
