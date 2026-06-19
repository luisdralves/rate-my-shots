import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { assets, lenses, matches, pairings } from "@/db/schema";
import { calculateElo } from "./elo";

const PAGE_SIZE = 20;

// ---------- Leaderboard ----------

export interface LeaderboardEntry {
  id: string;
  thumbnailUrl: string;
  eloProvisional: number;
  matchesProvisional: number;
  winsProvisional: number;
  lossesProvisional: number;
  winRate: number;
  lensSlug: string | null;
  lensDisplayName: string | null;
  focalLength: number | null;
  fNumber: number | null;
  exposureTime: number | null;
  iso: number | null;
  aspectRatio: number;
}

const SORT_COLUMNS: Record<string, ReturnType<typeof sql>> = {
  elo: sql`${assets.eloProvisional}`,
  wins: sql`${assets.winsProvisional}`,
  losses: sql`${assets.matchesProvisional} - ${assets.winsProvisional}`,
  played: sql`${assets.matchesProvisional}`,
  winRate: sql`CASE WHEN ${assets.matchesProvisional} > 0 THEN CAST(${assets.winsProvisional} AS REAL) / ${assets.matchesProvisional} ELSE 0 END`,
  focal: sql`${assets.focalLength}`,
  aperture: sql`${assets.fNumber}`,
  shutter: sql`${assets.exposureTime}`,
  iso: sql`${assets.iso}`,
};

export async function getLeaderboard(
  page = 0,
  sortBy = "elo",
  direction = "descending",
  limit = PAGE_SIZE,
): Promise<LeaderboardEntry[]> {
  const col = SORT_COLUMNS[sortBy] ?? SORT_COLUMNS.elo;
  const orderFn = direction === "ascending" ? asc : desc;

  const rows = await db
    .select({
      asset: assets,
      lensSlug: lenses.slug,
      lensDisplayName: lenses.displayName,
    })
    .from(assets)
    .leftJoin(lenses, eq(assets.lensId, lenses.id))
    .where(eq(assets.active, true))
    .orderBy(orderFn(col))
    .limit(limit)
    .offset(page * limit);

  return rows.map(({ asset: a, lensSlug, lensDisplayName }) => ({
    id: a.id,
    thumbnailUrl: `/img/${a.id}`,
    eloProvisional: a.eloProvisional,
    matchesProvisional: a.matchesProvisional,
    winsProvisional: a.winsProvisional,
    lossesProvisional: a.matchesProvisional - a.winsProvisional,
    winRate:
      a.matchesProvisional > 0 ? a.winsProvisional / a.matchesProvisional : 0,
    lensSlug,
    lensDisplayName,
    focalLength: a.focalLength,
    fNumber: a.fNumber,
    exposureTime: a.exposureTime,
    iso: a.iso,
    aspectRatio: a.aspectRatio,
  }));
}

// ---------- Recent Matches ----------

export interface MatchEntry {
  id: number;
  leftId: string | null;
  rightId: string | null;
  leftAspectRatio: number | null;
  rightAspectRatio: number | null;
  leftEloAfter: number;
  rightEloAfter: number;
  winningSide: "left" | "right";
  eloDelta: number;
  createdAt: string;
}

export async function getRecentMatches(
  page = 0,
  limit = PAGE_SIZE,
): Promise<MatchEntry[]> {
  const left = db
    .select({
      id: assets.id,
      aspectRatio: assets.aspectRatio,
      active: assets.active,
    })
    .from(assets)
    .as("left");
  const right = db
    .select({
      id: assets.id,
      aspectRatio: assets.aspectRatio,
      active: assets.active,
    })
    .from(assets)
    .as("right");

  const rows = await db
    .select({
      id: matches.id,
      winnerId: matches.winnerId,
      leftId: pairings.assetAId,
      rightId: pairings.assetBId,
      leftAspectRatio: left.aspectRatio,
      rightAspectRatio: right.aspectRatio,
      leftActive: left.active,
      rightActive: right.active,
      winnerEloBefore: matches.winnerEloBefore,
      loserEloBefore: matches.loserEloBefore,
      createdAt: matches.createdAt,
    })
    .from(matches)
    .innerJoin(pairings, eq(matches.pairingUuid, pairings.uuid))
    .innerJoin(left, eq(pairings.assetAId, left.id))
    .innerJoin(right, eq(pairings.assetBId, right.id))
    .orderBy(desc(matches.createdAt))
    .limit(limit)
    .offset(page * limit);

  return rows.map((r) => {
    const { newWinnerElo, newLoserElo } = calculateElo(
      r.winnerEloBefore,
      r.loserEloBefore,
    );
    const winningSide = r.winnerId === r.leftId ? "left" : "right";
    return {
      id: r.id,
      leftId: r.leftActive ? r.leftId : null,
      rightId: r.rightActive ? r.rightId : null,
      leftAspectRatio: r.leftActive ? r.leftAspectRatio : null,
      rightAspectRatio: r.rightActive ? r.rightAspectRatio : null,
      leftEloAfter: winningSide === "left" ? newWinnerElo : newLoserElo,
      rightEloAfter: winningSide === "right" ? newWinnerElo : newLoserElo,
      winningSide,
      eloDelta: newWinnerElo - r.winnerEloBefore,
      createdAt: r.createdAt,
    };
  });
}

// ---------- Biggest Upsets ----------

export interface UpsetEntry {
  id: number;
  winnerId: string | null;
  loserId: string | null;
  winnerAspectRatio: number | null;
  loserAspectRatio: number | null;
  winnerEloBefore: number;
  loserEloBefore: number;
  eloDiff: number;
  createdAt: string;
}

export async function getBiggestUpsets(limit = 10): Promise<UpsetEntry[]> {
  const winner = db
    .select({
      id: assets.id,
      aspectRatio: assets.aspectRatio,
      active: assets.active,
    })
    .from(assets)
    .as("winner");
  const loser = db
    .select({
      id: assets.id,
      aspectRatio: assets.aspectRatio,
      active: assets.active,
    })
    .from(assets)
    .as("loser");

  // An upset is when the winner had lower Elo than the loser
  const rows = await db
    .select({
      id: matches.id,
      winnerId: matches.winnerId,
      loserId: matches.loserId,
      winnerAspectRatio: winner.aspectRatio,
      loserAspectRatio: loser.aspectRatio,
      winnerActive: winner.active,
      loserActive: loser.active,
      winnerEloBefore: matches.winnerEloBefore,
      loserEloBefore: matches.loserEloBefore,
      eloDiff: sql<number>`${matches.loserEloBefore} - ${matches.winnerEloBefore}`,
      createdAt: matches.createdAt,
    })
    .from(matches)
    .innerJoin(winner, eq(matches.winnerId, winner.id))
    .innerJoin(loser, eq(matches.loserId, loser.id))
    .where(sql`${matches.loserEloBefore} > ${matches.winnerEloBefore}`)
    .orderBy(desc(sql`${matches.loserEloBefore} - ${matches.winnerEloBefore}`))
    .limit(limit);

  return rows.map((r) => ({
    id: r.id,
    winnerId: r.winnerActive ? r.winnerId : null,
    loserId: r.loserActive ? r.loserId : null,
    winnerAspectRatio: r.winnerActive ? r.winnerAspectRatio : null,
    loserAspectRatio: r.loserActive ? r.loserAspectRatio : null,
    winnerEloBefore: r.winnerEloBefore,
    loserEloBefore: r.loserEloBefore,
    eloDiff: r.eloDiff,
    createdAt: r.createdAt,
  }));
}

// ---------- Most Controversial ----------

export interface ControversialEntry {
  id: string;
  thumbnailUrl: string;
  aspectRatio: number;
  eloProvisional: number;
  matchesProvisional: number;
  winRate: number;
}

export async function getMostControversial(
  limit = 10,
): Promise<ControversialEntry[]> {
  // Controversial = win rate closest to 50%, weighted by match count
  // Assets with 0 matches get win rate 0.5 (maximally uncertain)
  const rows = await db
    .select()
    .from(assets)
    .where(eq(assets.active, true))
    .orderBy(
      sql`ABS(CASE WHEN ${assets.matchesProvisional} > 0 THEN CAST(${assets.winsProvisional} AS REAL) / ${assets.matchesProvisional} ELSE 0.5 END - 0.5)`,
      desc(assets.matchesProvisional),
    )
    .limit(limit);

  return rows.map((a) => ({
    id: a.id,
    thumbnailUrl: `/img/${a.id}`,
    aspectRatio: a.aspectRatio,
    eloProvisional: a.eloProvisional,
    matchesProvisional: a.matchesProvisional,
    winRate:
      a.matchesProvisional > 0 ? a.winsProvisional / a.matchesProvisional : 0.5,
  }));
}

// ---------- Elo Distribution ----------

export interface EloDistributionBucket {
  bucket: number; // lower bound of the bucket
  count: number;
}

export async function getEloDistribution(
  bucketSize = 25,
): Promise<EloDistributionBucket[]> {
  const rows = await db
    .select({
      bucket: sql<number>`CAST(${assets.eloProvisional} / ${bucketSize} AS INTEGER) * ${bucketSize}`,
      count: sql<number>`COUNT(*)`,
    })
    .from(assets)
    .where(eq(assets.active, true))
    .groupBy(
      sql`CAST(${assets.eloProvisional} / ${bucketSize} AS INTEGER) * ${bucketSize}`,
    )
    .orderBy(
      sql`CAST(${assets.eloProvisional} / ${bucketSize} AS INTEGER) * ${bucketSize}`,
    );

  if (rows.length === 0) return [];

  // Fill in empty buckets between min and max
  const min = rows[0].bucket;
  const max = rows[rows.length - 1].bucket;
  const countMap = new Map(rows.map((r) => [r.bucket, r.count]));
  const filled: EloDistributionBucket[] = [];
  for (let b = min; b <= max; b += bucketSize) {
    filled.push({ bucket: b, count: countMap.get(b) ?? 0 });
  }
  return filled;
}

// ---------- Lens Stats ----------

export interface LensStats {
  lensId: number;
  slug: string;
  displayName: string;
  assetCount: number;
  avgElo: number;
  totalMatches: number;
  totalWins: number;
  winRate: number;
  bestAssetId: string;
  bestAssetAspectRatio: number;
  bestElo: number;
}

export async function getLensStats(): Promise<LensStats[]> {
  // Two-step: aggregate per lens, then find the best asset per lens
  const agg = await db
    .select({
      lensId: lenses.id,
      slug: lenses.slug,
      displayName: lenses.displayName,
      assetCount: sql<number>`COUNT(${assets.id})`,
      avgElo: sql<number>`AVG(${assets.eloProvisional})`,
      totalMatches: sql<number>`SUM(${assets.matchesProvisional})`,
      totalWins: sql<number>`SUM(${assets.winsProvisional})`,
    })
    .from(lenses)
    .innerJoin(assets, eq(assets.lensId, lenses.id))
    .where(and(isNotNull(assets.lensId), eq(assets.active, true)))
    .groupBy(lenses.id)
    .orderBy(desc(sql`AVG(${assets.eloProvisional})`));

  const results: LensStats[] = [];

  for (const row of agg) {
    const [best] = await db
      .select({
        id: assets.id,
        aspectRatio: assets.aspectRatio,
        elo: assets.eloProvisional,
      })
      .from(assets)
      .where(and(eq(assets.lensId, row.lensId), eq(assets.active, true)))
      .orderBy(desc(assets.eloProvisional))
      .limit(1);

    results.push({
      lensId: row.lensId,
      slug: row.slug,
      displayName: row.displayName,
      assetCount: row.assetCount,
      avgElo: row.avgElo,
      totalMatches: row.totalMatches,
      totalWins: row.totalWins,
      winRate: row.totalMatches > 0 ? row.totalWins / row.totalMatches : 0,
      bestAssetId: best.id,
      bestAssetAspectRatio: best.aspectRatio,
      bestElo: best.elo,
    });
  }

  return results;
}
