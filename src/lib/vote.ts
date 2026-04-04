import { eq } from "drizzle-orm";
import { db } from "@/db";
import { assets, eloHistory, matches, pairings } from "@/db/schema";
import { calculateElo } from "./elo";
import { generatePairing, type PairingResult } from "./pairing";

export interface VoteResult {
  match: {
    winnerId: number;
    loserId: number;
    winnerEloBefore: number;
    loserEloBefore: number;
    winnerEloAfter: number;
    loserEloAfter: number;
  };
  nextPairing: PairingResult | null;
}

export async function submitVote(
  pairingUuid: string,
  winnerId: number,
  voterIp: string,
): Promise<VoteResult> {
  // Fetch and validate the pairing
  const [pairing] = await db
    .select()
    .from(pairings)
    .where(eq(pairings.uuid, pairingUuid));

  if (!pairing) {
    throw new Error("Pairing not found");
  }
  if (pairing.voterIp !== voterIp) {
    throw new Error("IP mismatch");
  }
  if (pairing.votedAt) {
    throw new Error("Already voted on this pairing");
  }
  if (new Date(pairing.expiresAt) < new Date()) {
    throw new Error("Pairing expired");
  }
  if (winnerId !== pairing.assetAId && winnerId !== pairing.assetBId) {
    throw new Error("Winner must be one of the paired assets");
  }

  const loserId =
    winnerId === pairing.assetAId ? pairing.assetBId : pairing.assetAId;

  // Fetch current ELOs
  const [winner] = await db
    .select()
    .from(assets)
    .where(eq(assets.id, winnerId));
  const [loser] = await db.select().from(assets).where(eq(assets.id, loserId));

  if (!winner || !loser) {
    throw new Error("Asset not found");
  }

  const { newWinnerElo, newLoserElo } = calculateElo(
    winner.eloProvisional,
    loser.eloProvisional,
  );

  // Mark pairing as voted
  await db
    .update(pairings)
    .set({ votedAt: new Date().toISOString() })
    .where(eq(pairings.uuid, pairingUuid));

  // Record the match
  const [match] = await db
    .insert(matches)
    .values({
      pairingUuid,
      winnerId,
      loserId,
      winnerEloBefore: winner.eloProvisional,
      loserEloBefore: loser.eloProvisional,
      winnerEloAfter: newWinnerElo,
      loserEloAfter: newLoserElo,
    })
    .returning();

  // Update provisional ELOs and match counts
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

  // Record ELO history for both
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

  // Generate next pairing
  const nextPairing = await generatePairing(voterIp);

  return {
    match: {
      winnerId,
      loserId,
      winnerEloBefore: winner.eloProvisional,
      loserEloBefore: loser.eloProvisional,
      winnerEloAfter: newWinnerElo,
      loserEloAfter: newLoserElo,
    },
    nextPairing,
  };
}
