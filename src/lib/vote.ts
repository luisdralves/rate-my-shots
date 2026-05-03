import { eq } from "drizzle-orm";
import { db } from "@/db";
import { assets, eloHistory, matches, pairings } from "@/db/schema";
import { calculateElo } from "./elo";
import { ApiError } from "./errors";
import { generatePairing, type PairingResult } from "./pairing";

export interface VoteResult {
  nextPairing: PairingResult | null;
}

export async function submitVote(
  pairingUuid: string,
  winnerId: string,
  voterIp: string,
): Promise<VoteResult> {
  const [pairing] = await db
    .select()
    .from(pairings)
    .where(eq(pairings.uuid, pairingUuid));

  if (!pairing) {
    throw new ApiError("pairing_not_found", 404);
  }
  if (pairing.voterIp !== voterIp) {
    throw new ApiError("ip_mismatch", 403);
  }
  if (pairing.votedAt) {
    throw new ApiError("already_voted", 409);
  }
  if (new Date(pairing.expiresAt) < new Date()) {
    throw new ApiError("pairing_expired", 410);
  }
  if (winnerId !== pairing.assetAId && winnerId !== pairing.assetBId) {
    throw new ApiError("invalid_winner", 400);
  }

  const loserId =
    winnerId === pairing.assetAId ? pairing.assetBId : pairing.assetAId;

  const [winner] = await db
    .select()
    .from(assets)
    .where(eq(assets.id, winnerId));
  const [loser] = await db.select().from(assets).where(eq(assets.id, loserId));

  if (!winner || !loser) {
    throw new ApiError("asset_not_found", 404);
  }

  const { newWinnerElo, newLoserElo } = calculateElo(
    winner.eloProvisional,
    loser.eloProvisional,
  );

  await db
    .update(pairings)
    .set({ votedAt: new Date().toISOString() })
    .where(eq(pairings.uuid, pairingUuid));

  const [match] = await db
    .insert(matches)
    .values({
      pairingUuid,
      winnerId,
      loserId,
      winnerEloBefore: winner.eloProvisional,
      loserEloBefore: loser.eloProvisional,
    })
    .returning();

  await db
    .update(assets)
    .set({
      eloProvisional: newWinnerElo,
      matchesProvisional: winner.matchesProvisional + 1,
      winsProvisional: winner.winsProvisional + 1,
    })
    .where(eq(assets.id, winnerId));

  await db
    .update(assets)
    .set({
      eloProvisional: newLoserElo,
      matchesProvisional: loser.matchesProvisional + 1,
    })
    .where(eq(assets.id, loserId));

  await db.insert(eloHistory).values([
    {
      assetId: winnerId,
      elo: newWinnerElo,
      eloType: "provisional",
      matchId: match.id,
    },
    {
      assetId: loserId,
      elo: newLoserElo,
      eloType: "provisional",
      matchId: match.id,
    },
  ]);

  const nextPairing = await generatePairing(voterIp);

  return { nextPairing };
}
