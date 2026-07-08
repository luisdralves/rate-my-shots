import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { assets, lenses } from "@/db/schema";
import { uniqueSlug } from "@/db/slugify";
import { type AssetResponseDto, fetchAlbumAssets } from "./immich";
import { bucketByPercentileRank, getStarShiftAt } from "./star-sync";

const STATIC_STAR_TO_ELO: Record<number, number> = {
  1: 1200,
  2: 1350,
  3: 1500,
  4: 1650,
  5: 1800,
};

function parseExposureTime(raw: string | null): number | null {
  if (!raw) return null;
  if (raw.includes("/")) {
    const [num, den] = raw.split("/");
    return Number(num) / Number(den);
  }
  return Number.parseFloat(raw) || null;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

// After the calibration shift, anchor a new asset's Elo at the median of the
// percentile bucket its star rating now denotes — matching the semantics
// `applyStarRatings` writes back to Immich.
async function buildPostShiftAnchors(): Promise<Record<number, number>> {
  const rows = await db
    .select({ eloVerified: assets.eloVerified })
    .from(assets)
    .where(eq(assets.active, true))
    .orderBy(desc(assets.eloVerified));

  const total = rows.length;
  const buckets: Record<number, number[]> = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
  };

  rows.forEach((row, i) => {
    const stars = bucketByPercentileRank(i, total);
    buckets[stars].push(row.eloVerified);
  });

  const anchors: Record<number, number> = {};
  for (const star of [1, 2, 3, 4, 5]) {
    anchors[star] =
      buckets[star].length > 0
        ? median(buckets[star])
        : STATIC_STAR_TO_ELO[star];
  }
  return anchors;
}

async function buildLensResolver() {
  const rows = await db
    .select({
      id: lenses.id,
      slug: lenses.slug,
      displayName: lenses.displayName,
    })
    .from(lenses);

  const byName = new Map<string, number>(
    rows.map((r) => [r.displayName, r.id]),
  );
  const slugs = new Set<string>(rows.map((r) => r.slug));

  return async (displayName: string | null): Promise<number | null> => {
    if (!displayName) return null;
    const cached = byName.get(displayName);
    if (cached !== undefined) return cached;

    const slug = uniqueSlug(displayName, slugs);
    const [inserted] = await db
      .insert(lenses)
      .values({ slug, displayName })
      .onConflictDoNothing()
      .returning({ id: lenses.id });
    if (inserted) {
      byName.set(displayName, inserted.id);
      slugs.add(slug);
      return inserted.id;
    }

    // Conflict: another writer inserted this lens (by name or slug). Re-select.
    const [existing] = await db
      .select({ id: lenses.id, slug: lenses.slug })
      .from(lenses)
      .where(eq(lenses.displayName, displayName));
    if (!existing) {
      throw new Error(`Lens conflict but row not found: ${displayName}`);
    }
    byName.set(displayName, existing.id);
    slugs.add(existing.slug);
    return existing.id;
  };
}

function assetToRow(
  asset: AssetResponseDto,
  starToElo: Record<number, number>,
  lensId: number | null,
) {
  const exif = asset.exifInfo;
  const initialElo = starToElo[exif?.rating ?? 3] ?? 1500;

  if (asset.width == null || asset.height == null) {
    throw new Error(`Immich asset ${asset.id} is missing dimensions`);
  }

  return {
    id: asset.id,
    eloProvisional: initialElo,
    eloVerified: initialElo,
    thumbhash: asset.thumbhash,
    lensId,
    focalLength: exif?.focalLength || null,
    fNumber: exif?.fNumber || null,
    exposureTime: parseExposureTime(exif?.exposureTime ?? null) || null,
    iso: exif?.iso || null,
    width: asset.width,
    height: asset.height,
    aspectRatio: asset.width / asset.height,
    originalFileName: asset.originalFileName,
    takenAt: asset.fileCreatedAt,
  };
}

export async function syncAssets() {
  const immichAssets = await fetchAlbumAssets();
  const existing = await db.select({ id: assets.id }).from(assets);
  const existingIds = new Set(existing.map((a) => a.id));

  const shiftedAt = await getStarShiftAt();
  const starToElo = shiftedAt
    ? await buildPostShiftAnchors()
    : STATIC_STAR_TO_ELO;

  const resolveLensId = await buildLensResolver();

  let inserted = 0;
  let updated = 0;

  for (const asset of immichAssets) {
    const lensId = await resolveLensId(asset.exifInfo?.lensModel ?? null);
    const row = assetToRow(asset, starToElo, lensId);

    if (existingIds.has(asset.id)) {
      // Update metadata + re-activate, but don't touch Elo or match counts
      await db
        .update(assets)
        .set({
          thumbhash: row.thumbhash,
          lensId: row.lensId,
          focalLength: row.focalLength,
          fNumber: row.fNumber,
          exposureTime: row.exposureTime,
          iso: row.iso,
          width: row.width,
          height: row.height,
          aspectRatio: row.aspectRatio,
          originalFileName: row.originalFileName,
          takenAt: row.takenAt,
          active: true,
        })
        .where(eq(assets.id, asset.id));
      updated++;
    } else {
      await db.insert(assets).values(row);
      inserted++;
    }
  }

  // Soft-delete assets no longer in the album
  const immichIds = new Set(immichAssets.map((a) => a.id));
  const toDeactivate = existing.filter((a) => !immichIds.has(a.id));
  let deactivated = 0;
  if (toDeactivate.length > 0) {
    await db
      .update(assets)
      .set({ active: false })
      .where(
        inArray(
          assets.id,
          toDeactivate.map((a) => a.id),
        ),
      );
    deactivated = toDeactivate.length;
  }

  return { inserted, updated, deactivated, total: immichAssets.length };
}
