import { eq } from "drizzle-orm";
import { db } from "@/db";
import { assets, lenses } from "@/db/schema";

export const EXPORT_PAGE_SIZE = 48;
const ELO_NOISE = 20;

export interface ExportPhoto {
  id: string;
  width: number;
  height: number;
  eloVerified: number;
  exif: {
    lensDisplayName: string | null;
    focalLength: number | null;
    fNumber: number | null;
    exposureTime: number | null;
    iso: number | null;
  };
}

function seededRandom(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash = hash & hash;
  }
  return () => {
    hash = Math.imul(hash ^ (hash >>> 15), hash | 1);
    hash ^= hash + Math.imul(hash ^ (hash >>> 7), hash | 61);
    return ((hash ^ (hash >>> 14)) >>> 0) / 4294967296;
  };
}

export async function getExportPhotos(
  seed: string,
  page = 0,
  limit = EXPORT_PAGE_SIZE,
): Promise<{ photos: ExportPhoto[]; hasMore: boolean }> {
  const rows = await db
    .select({
      id: assets.id,
      width: assets.width,
      height: assets.height,
      eloVerified: assets.eloVerified,
      lensDisplayName: lenses.displayName,
      focalLength: assets.focalLength,
      fNumber: assets.fNumber,
      exposureTime: assets.exposureTime,
      iso: assets.iso,
    })
    .from(assets)
    .leftJoin(lenses, eq(assets.lensId, lenses.id))
    .where(eq(assets.active, true));

  // Add seeded noise to Elo and sort. This shuffles within similar-Elo ranges
  // while keeping the overall ordering intact.
  const rand = seededRandom(seed);
  const jittered = rows
    .map((r) => ({
      row: r,
      score: r.eloVerified + (rand() * 2 - 1) * ELO_NOISE,
    }))
    .sort((a, b) => b.score - a.score);

  const start = page * limit;
  const end = start + limit;
  const slice = jittered.slice(start, end);

  return {
    photos: slice.map(({ row }) => ({
      id: row.id,
      width: row.width,
      height: row.height,
      eloVerified: row.eloVerified,
      exif: {
        lensDisplayName: row.lensDisplayName,
        focalLength: row.focalLength,
        fNumber: row.fNumber,
        exposureTime: row.exposureTime,
        iso: row.iso,
      },
    })),
    hasMore: end < jittered.length,
  };
}
