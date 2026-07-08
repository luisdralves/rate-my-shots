import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { assets, lenses, lensPortraits } from "@/db/schema";
import { type AssetResponseDto, getAssetInfo } from "./immich";
import {
  LENS_ASSETS_PAGE_SIZE,
  type LensAsset,
  type LensAssetSort,
  type SortDirection,
} from "./lens-types";

export type { LensAsset, LensAssetSort, SortDirection };
export { LENS_ASSETS_PAGE_SIZE };

export interface Lens {
  id: number;
  slug: string;
  displayName: string;
}

export interface LensPortrait {
  assetId: string;
  aspectRatio: number;
  /**
   * The lens that took the portrait photo (the lens behind the camera).
   * Includes the slug if the EXIF-reported lens is one we track; otherwise
   * just the display name from Immich.
   */
  takenWithLens: { displayName: string; slug: string | null } | null;
}

export async function getLensBySlug(slug: string): Promise<Lens | null> {
  const [row] = await db
    .select({
      id: lenses.id,
      slug: lenses.slug,
      displayName: lenses.displayName,
    })
    .from(lenses)
    .where(eq(lenses.slug, slug));
  return row ?? null;
}

async function slugForExifLens(exifLens: string): Promise<string | null> {
  const [row] = await db
    .select({ slug: lenses.slug })
    .from(lenses)
    .where(eq(lenses.displayName, exifLens));
  return row?.slug ?? null;
}

function buildPortrait(
  assetId: string,
  asset: AssetResponseDto,
  slugByName: Map<string, string>,
): LensPortrait {
  const exifLens = asset.exifInfo?.lensModel;
  if (asset.width == null || asset.height == null) {
    throw new Error(`Immich asset ${assetId} is missing dimensions`);
  }
  return {
    assetId,
    aspectRatio: asset.width / asset.height,
    takenWithLens: exifLens
      ? { displayName: exifLens, slug: slugByName.get(exifLens) ?? null }
      : null,
  };
}

async function hydratePortrait(assetId: string): Promise<LensPortrait | null> {
  try {
    const asset = await getAssetInfo({ id: assetId });
    const exifLens = asset.exifInfo?.lensModel;
    const slugByName = new Map<string, string>();
    if (exifLens) {
      const slug = await slugForExifLens(exifLens);
      if (slug) slugByName.set(exifLens, slug);
    }
    return buildPortrait(assetId, asset, slugByName);
  } catch {
    return null;
  }
}

/** Get the configured portrait asset for a lens, if any. */
export async function getLensPortrait(
  lensId: number,
): Promise<LensPortrait | null> {
  const [row] = await db
    .select({ assetId: lensPortraits.assetId })
    .from(lensPortraits)
    .where(eq(lensPortraits.lensId, lensId));

  if (!row) return null;
  return hydratePortrait(row.assetId);
}

/** Get portraits for many lens ids. Issues one Immich call per portrait, in parallel. */
export async function getLensPortraits(
  lensIds: number[],
): Promise<Map<number, LensPortrait>> {
  if (lensIds.length === 0) return new Map();

  const rows = await db
    .select({
      lensId: lensPortraits.lensId,
      assetId: lensPortraits.assetId,
    })
    .from(lensPortraits)
    .where(inArray(lensPortraits.lensId, lensIds));

  const fetched = await Promise.all(
    rows.map(async (r) => {
      try {
        return { ...r, asset: await getAssetInfo({ id: r.assetId }) };
      } catch {
        return null;
      }
    }),
  );
  const ok = fetched.filter((f): f is NonNullable<typeof f> => f !== null);

  const exifNames = [
    ...new Set(
      ok
        .map((f) => f.asset.exifInfo?.lensModel)
        .filter((n): n is string => !!n),
    ),
  ];
  const slugByName = new Map<string, string>();
  if (exifNames.length > 0) {
    const slugRows = await db
      .select({ displayName: lenses.displayName, slug: lenses.slug })
      .from(lenses)
      .where(inArray(lenses.displayName, exifNames));
    for (const r of slugRows) slugByName.set(r.displayName, r.slug);
  }

  return new Map(
    ok.map((f) => [f.lensId, buildPortrait(f.assetId, f.asset, slugByName)]),
  );
}

/** Set or replace the portrait asset for a lens. Validates the asset exists in Immich. */
export async function setLensPortrait(
  lensId: number,
  assetId: string,
): Promise<LensPortrait> {
  const asset = await getAssetInfo({ id: assetId });

  await db
    .insert(lensPortraits)
    .values({ lensId, assetId })
    .onConflictDoUpdate({
      target: lensPortraits.lensId,
      set: { assetId },
    });

  const exifLens = asset.exifInfo?.lensModel;
  const slugByName = new Map<string, string>();
  if (exifLens) {
    const slug = await slugForExifLens(exifLens);
    if (slug) slugByName.set(exifLens, slug);
  }
  return buildPortrait(assetId, asset, slugByName);
}

export async function deleteLensPortrait(lensId: number): Promise<void> {
  await db.delete(lensPortraits).where(eq(lensPortraits.lensId, lensId));
}

export interface LensDetail {
  slug: string;
  displayName: string;
  assetCount: number;
  avgElo: number;
  totalMatches: number;
  totalWins: number;
  winRate: number;
}

export async function getLensDetail(
  lensId: number,
): Promise<LensDetail | null> {
  const [agg] = await db
    .select({
      slug: lenses.slug,
      displayName: lenses.displayName,
      assetCount: sql<number>`COUNT(${assets.id})`,
      avgElo: sql<number>`AVG(${assets.eloProvisional})`,
      totalMatches: sql<number>`SUM(${assets.matchesProvisional})`,
      totalWins: sql<number>`SUM(${assets.winsProvisional})`,
    })
    .from(lenses)
    .innerJoin(assets, eq(assets.lensId, lenses.id))
    .where(and(eq(lenses.id, lensId), eq(assets.active, true)))
    .groupBy(lenses.id);

  if (!agg) return null;

  return {
    slug: agg.slug,
    displayName: agg.displayName,
    assetCount: agg.assetCount,
    avgElo: agg.avgElo,
    totalMatches: agg.totalMatches,
    totalWins: agg.totalWins,
    winRate: agg.totalMatches > 0 ? agg.totalWins / agg.totalMatches : 0,
  };
}

export async function getLensAssets(
  lensId: number,
  sortBy: LensAssetSort = "elo",
  direction: SortDirection = "desc",
  page = 0,
  limit = LENS_ASSETS_PAGE_SIZE,
): Promise<LensAsset[]> {
  const sortColumn =
    sortBy === "takenAt" ? assets.takenAt : assets.eloProvisional;
  const orderFn = direction === "asc" ? asc : desc;

  return db
    .select({
      id: assets.id,
      width: assets.width,
      height: assets.height,
      aspectRatio: assets.aspectRatio,
      eloProvisional: assets.eloProvisional,
      matchesProvisional: assets.matchesProvisional,
      winsProvisional: assets.winsProvisional,
      focalLength: assets.focalLength,
      fNumber: assets.fNumber,
      exposureTime: assets.exposureTime,
      iso: assets.iso,
    })
    .from(assets)
    .where(and(eq(assets.lensId, lensId), eq(assets.active, true)))
    .orderBy(orderFn(sortColumn))
    .limit(limit)
    .offset(page * limit);
}
