import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { assets, lensPortraits } from "@/db/schema";
import { fetchAsset } from "./immich";
import {
  LENS_ASSETS_PAGE_SIZE,
  type LensAsset,
  type LensAssetSort,
  type SortDirection,
} from "./lens-types";

export type { LensAsset, LensAssetSort, SortDirection };
export { LENS_ASSETS_PAGE_SIZE };

export interface LensPortrait {
  assetId: string;
  aspectRatio: number;
  /** The lens that took the portrait photo (the lens behind the camera). */
  takenWithLens: string | null;
}

async function hydratePortrait(assetId: string): Promise<LensPortrait | null> {
  try {
    const asset = await fetchAsset(assetId);
    return {
      assetId,
      aspectRatio: asset.width / asset.height,
      takenWithLens: asset.exifInfo.lensModel,
    };
  } catch {
    return null;
  }
}

/** Get the configured portrait asset for a lens, if any. */
export async function getLensPortrait(
  lensModel: string,
): Promise<LensPortrait | null> {
  const [row] = await db
    .select({ assetId: lensPortraits.assetId })
    .from(lensPortraits)
    .where(eq(lensPortraits.lensModel, lensModel));

  if (!row) return null;
  return hydratePortrait(row.assetId);
}

/** Get portraits for many lens models. Issues one Immich call per portrait, in parallel. */
export async function getLensPortraits(
  lensModels: string[],
): Promise<Map<string, LensPortrait>> {
  if (lensModels.length === 0) return new Map();

  const rows = await db
    .select({
      lensModel: lensPortraits.lensModel,
      assetId: lensPortraits.assetId,
    })
    .from(lensPortraits)
    .where(
      sql`${lensPortraits.lensModel} IN (${sql.join(
        lensModels.map((m) => sql`${m}`),
        sql`, `,
      )})`,
    );

  const hydrated = await Promise.all(
    rows.map(
      async (r) => [r.lensModel, await hydratePortrait(r.assetId)] as const,
    ),
  );

  return new Map(
    hydrated.filter(
      (entry): entry is [string, LensPortrait] => entry[1] !== null,
    ),
  );
}

/** Set or replace the portrait asset for a lens. Validates the asset exists in Immich. */
export async function setLensPortrait(
  lensModel: string,
  assetId: string,
): Promise<LensPortrait> {
  const asset = await fetchAsset(assetId);

  await db
    .insert(lensPortraits)
    .values({ lensModel, assetId })
    .onConflictDoUpdate({
      target: lensPortraits.lensModel,
      set: { assetId },
    });

  return {
    assetId,
    aspectRatio: asset.width / asset.height,
    takenWithLens: asset.exifInfo.lensModel,
  };
}

export async function deleteLensPortrait(lensModel: string): Promise<void> {
  await db.delete(lensPortraits).where(eq(lensPortraits.lensModel, lensModel));
}

export interface LensDetail {
  lensModel: string;
  assetCount: number;
  avgElo: number;
  totalMatches: number;
  totalWins: number;
  winRate: number;
}

export async function getLensDetail(
  lensModel: string,
): Promise<LensDetail | null> {
  const [agg] = await db
    .select({
      lensModel: assets.lensModel,
      assetCount: sql<number>`COUNT(*)`,
      avgElo: sql<number>`AVG(${assets.eloProvisional})`,
      totalMatches: sql<number>`SUM(${assets.matchesProvisional})`,
      totalWins: sql<number>`SUM(${assets.winsProvisional})`,
    })
    .from(assets)
    .where(eq(assets.lensModel, lensModel))
    .groupBy(assets.lensModel);

  if (!agg || !agg.lensModel) return null;

  return {
    lensModel: agg.lensModel,
    assetCount: agg.assetCount,
    avgElo: agg.avgElo,
    totalMatches: agg.totalMatches,
    totalWins: agg.totalWins,
    winRate: agg.totalMatches > 0 ? agg.totalWins / agg.totalMatches : 0,
  };
}

export async function getLensAssets(
  lensModel: string,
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
    .where(eq(assets.lensModel, lensModel))
    .orderBy(orderFn(sortColumn))
    .limit(limit)
    .offset(page * limit);
}
