import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { assets } from "@/db/schema";
import { fetchAlbumAssets, type ImmichAsset } from "./immich";

const STAR_TO_ELO: Record<number, number> = {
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

function assetToRow(asset: ImmichAsset) {
  const exif = asset.exifInfo;
  const initialElo = STAR_TO_ELO[exif.rating ?? 3] ?? 1500;

  return {
    id: asset.id,
    eloProvisional: initialElo,
    eloVerified: initialElo,
    thumbhash: asset.thumbhash,
    lensModel: exif.lensModel,
    focalLength: exif.focalLength || null,
    fNumber: exif.fNumber || null,
    exposureTime: parseExposureTime(exif.exposureTime) || null,
    iso: exif.iso || null,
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

  let inserted = 0;
  let updated = 0;

  for (const asset of immichAssets) {
    const row = assetToRow(asset);

    if (existingIds.has(asset.id)) {
      // Update metadata + re-activate, but don't touch ELO or match counts
      await db
        .update(assets)
        .set({
          thumbhash: row.thumbhash,
          lensModel: row.lensModel,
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
