import { createHash } from "node:crypto";
import { and, desc, eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { assets, eloHistory, lenses, matches } from "@/db/schema";
import { calculateElo } from "./elo";

function opaqueToken(id: string): string {
  return createHash("sha256").update(id).digest("base64url").slice(0, 16);
}

// ---------- Asset by ID ----------

export async function getAssetById(id: string) {
  const [row] = await db
    .select({
      asset: assets,
      lensSlug: lenses.slug,
      lensDisplayName: lenses.displayName,
    })
    .from(assets)
    .leftJoin(lenses, eq(assets.lensId, lenses.id))
    .where(and(eq(assets.id, id), eq(assets.active, true)));
  if (!row) return null;
  return {
    ...row.asset,
    lensSlug: row.lensSlug,
    lensDisplayName: row.lensDisplayName,
  };
}

// ---------- Match History ----------

export interface AssetMatchEntry {
  id: number;
  opponentId: string | null;
  opponentAspectRatio: number | null;
  won: boolean;
  assetEloBefore: number;
  assetEloAfter: number;
  opponentEloBefore: number;
  opponentEloAfter: number;
  eloDelta: number;
  createdAt: string;
}

export async function getAssetMatchHistory(
  assetId: string,
  page = 0,
  limit = 20,
): Promise<AssetMatchEntry[]> {
  const rows = await db
    .select()
    .from(matches)
    .where(or(eq(matches.winnerId, assetId), eq(matches.loserId, assetId)))
    .orderBy(desc(matches.createdAt))
    .limit(limit)
    .offset(page * limit);

  // Fetch opponent aspect ratios and active flag; inactive opponents become censored placeholders.
  const opponentIds = rows.map((r) =>
    r.winnerId === assetId ? r.loserId : r.winnerId,
  );
  const opponents = await db
    .select({
      id: assets.id,
      aspectRatio: assets.aspectRatio,
      active: assets.active,
    })
    .from(assets)
    .where(
      sql`${assets.id} IN (${sql.join(
        opponentIds.map((id) => sql`${id}`),
        sql`, `,
      )})`,
    );
  const oppMap = new Map(opponents.map((o) => [o.id, o]));

  return rows.map((r) => {
    const won = r.winnerId === assetId;
    const { newWinnerElo, newLoserElo } = calculateElo(
      r.winnerEloBefore,
      r.loserEloBefore,
    );
    const opponentRawId = won ? r.loserId : r.winnerId;
    const opp = oppMap.get(opponentRawId);
    const visible = opp?.active === true;

    return {
      id: r.id,
      opponentId: visible ? opponentRawId : null,
      opponentAspectRatio: visible ? (opp?.aspectRatio ?? null) : null,
      won,
      assetEloBefore: won ? r.winnerEloBefore : r.loserEloBefore,
      assetEloAfter: won ? newWinnerElo : newLoserElo,
      opponentEloBefore: won ? r.loserEloBefore : r.winnerEloBefore,
      opponentEloAfter: won ? newLoserElo : newWinnerElo,
      eloDelta: won
        ? newWinnerElo - r.winnerEloBefore
        : newLoserElo - r.loserEloBefore,
      createdAt: r.createdAt,
    };
  });
}

// ---------- Elo History ----------

export interface EloHistoryEntry {
  elo: number;
  createdAt: string;
}

export async function getAssetEloHistory(
  assetId: string,
): Promise<EloHistoryEntry[]> {
  const [[asset], history] = await Promise.all([
    db
      .select({
        eloProvisional: assets.eloProvisional,
        createdAt: assets.createdAt,
      })
      .from(assets)
      .where(eq(assets.id, assetId)),
    db
      .select({ elo: eloHistory.elo, createdAt: eloHistory.createdAt })
      .from(eloHistory)
      .where(
        and(
          eq(eloHistory.assetId, assetId),
          eq(eloHistory.eloType, "provisional"),
        ),
      )
      .orderBy(eloHistory.createdAt),
  ]);

  if (!asset) return [];

  if (history.length === 0) {
    return [{ elo: asset.eloProvisional, createdAt: asset.createdAt }];
  }

  // Prepend the asset's starting Elo (the eloBefore of its first match).
  const [firstMatch] = await db
    .select({
      winnerId: matches.winnerId,
      winnerEloBefore: matches.winnerEloBefore,
      loserEloBefore: matches.loserEloBefore,
    })
    .from(matches)
    .where(or(eq(matches.winnerId, assetId), eq(matches.loserId, assetId)))
    .orderBy(matches.createdAt)
    .limit(1);

  const startingElo =
    firstMatch.winnerId === assetId
      ? firstMatch.winnerEloBefore
      : firstMatch.loserEloBefore;

  return [{ elo: startingElo, createdAt: asset.createdAt }, ...history];
}

// ---------- Head to Head ----------

export interface HeadToHeadEntry {
  opponentId: string;
  opponentAspectRatio: number | null;
  inactive?: true;
  wins: number;
  losses: number;
  total: number;
}

export async function getHeadToHead(
  assetId: string,
): Promise<HeadToHeadEntry[]> {
  // Get all matches involving this asset
  const allMatches = await db
    .select({
      winnerId: matches.winnerId,
      loserId: matches.loserId,
    })
    .from(matches)
    .where(or(eq(matches.winnerId, assetId), eq(matches.loserId, assetId)));

  // Tally per opponent
  const tally = new Map<string, { wins: number; losses: number }>();
  for (const m of allMatches) {
    const won = m.winnerId === assetId;
    const opponentId = won ? m.loserId : m.winnerId;
    const entry = tally.get(opponentId) ?? { wins: 0, losses: 0 };
    if (won) entry.wins++;
    else entry.losses++;
    tally.set(opponentId, entry);
  }

  const opponentIds = [...tally.keys()];
  if (opponentIds.length === 0) return [];

  const opponents = await db
    .select({
      id: assets.id,
      aspectRatio: assets.aspectRatio,
      active: assets.active,
    })
    .from(assets)
    .where(
      sql`${assets.id} IN (${sql.join(
        opponentIds.map((id) => sql`${id}`),
        sql`, `,
      )})`,
    );
  const oppMap = new Map(opponents.map((o) => [o.id, o]));

  return [...tally.entries()]
    .map(([opponentId, { wins, losses }]) => {
      const opp = oppMap.get(opponentId);
      const total = wins + losses;
      if (opp?.active) {
        return {
          opponentId,
          opponentAspectRatio: opp.aspectRatio,
          wins,
          losses,
          total,
        };
      }
      return {
        opponentId: opaqueToken(opponentId),
        opponentAspectRatio: null,
        inactive: true as const,
        wins,
        losses,
        total,
      };
    })
    .sort((a, b) => b.total - a.total);
}

// ---------- Elo Neighbors ----------

export interface EloNeighbor {
  id: string;
  aspectRatio: number;
  eloProvisional: number;
}

export async function getEloNeighbors(
  assetId: string,
  elo: number,
  limit = 4,
): Promise<EloNeighbor[]> {
  const rows = await db
    .select({
      id: assets.id,
      aspectRatio: assets.aspectRatio,
      eloProvisional: assets.eloProvisional,
    })
    .from(assets)
    .where(and(sql`${assets.id} != ${assetId}`, eq(assets.active, true)))
    .orderBy(sql`ABS(${assets.eloProvisional} - ${elo})`)
    .limit(limit);

  return rows;
}

// ---------- Win Trend ----------

export interface WinTrend {
  last10: number;
  last20: number;
  allTime: number;
}

export async function getWinTrend(assetId: string): Promise<WinTrend> {
  const recentMatches = await db
    .select({ winnerId: matches.winnerId })
    .from(matches)
    .where(or(eq(matches.winnerId, assetId), eq(matches.loserId, assetId)))
    .orderBy(desc(matches.createdAt))
    .limit(20);

  const last10 = recentMatches.slice(0, 10);
  const last20 = recentMatches;

  const winRate = (list: typeof recentMatches) => {
    if (list.length === 0) return 0;
    return list.filter((m) => m.winnerId === assetId).length / list.length;
  };

  // All time from asset stats (faster than counting all matches)
  const [asset] = await db
    .select({
      matches: assets.matchesProvisional,
      wins: assets.winsProvisional,
    })
    .from(assets)
    .where(eq(assets.id, assetId));

  return {
    last10: winRate(last10),
    last20: winRate(last20),
    allTime: asset.matches > 0 ? asset.wins / asset.matches : 0,
  };
}
