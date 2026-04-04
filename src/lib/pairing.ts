import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { assets, pairings } from "@/db/schema";

const PAIRING_TTL_MS = 24 * 60 * 60 * 1000; // 1 day

export interface PairingResult {
  uuid: string;
  assetA: PairingAsset;
  assetB: PairingAsset;
}

export interface PairingAsset {
  id: number;
  immichId: string;
  thumbnailUrl: string;
  thumbhash: string | null;
  eloProvisional: number;
  matchesProvisional: number;
  winsProvisional: number;
  lensModel: string | null;
  focalLength: number | null;
  fNumber: number | null;
  exposureTime: string | null;
  iso: number | null;
  width: number;
  height: number;
  aspectRatio: number;
  takenAt: string | null;
}

function toPairingAsset(asset: typeof assets.$inferSelect): PairingAsset {
  return {
    id: asset.id,
    immichId: asset.immichId,
    thumbnailUrl: `/img/${asset.immichId}`,
    thumbhash: asset.thumbhash,
    eloProvisional: asset.eloProvisional,
    matchesProvisional: asset.matchesProvisional,
    winsProvisional: asset.winsProvisional,
    lensModel: asset.lensModel,
    focalLength: asset.focalLength,
    fNumber: asset.fNumber,
    exposureTime: asset.exposureTime,
    iso: asset.iso,
    width: asset.width,
    height: asset.height,
    aspectRatio: asset.aspectRatio,
    takenAt: asset.takenAt,
  };
}

/**
 * Generate a weighted random pairing. Assets closer in ELO are more
 * likely to be paired. Uses inverse-square weighting on ELO difference.
 */
export async function generatePairing(
  voterIp: string,
): Promise<PairingResult | null> {
  const activeAssets = await db
    .select()
    .from(assets)
    .where(eq(assets.active, true));

  if (activeAssets.length < 2) return null;

  // Pick first asset uniformly at random
  const idxA = Math.floor(Math.random() * activeAssets.length);
  const assetA = activeAssets[idxA];

  // Weight remaining assets by ELO proximity (inverse square)
  const candidates = activeAssets.filter((_, i) => i !== idxA);
  const weights = candidates.map((c) => {
    const diff = Math.abs(c.eloProvisional - assetA.eloProvisional);
    return 1 / (1 + (diff * diff) / 10000);
  });

  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  let rand = Math.random() * totalWeight;
  let assetB = candidates[candidates.length - 1];
  for (let i = 0; i < candidates.length; i++) {
    rand -= weights[i];
    if (rand <= 0) {
      assetB = candidates[i];
      break;
    }
  }

  const uuid = crypto.randomUUID();
  const now = new Date();

  await db.insert(pairings).values({
    uuid,
    assetAId: assetA.id,
    assetBId: assetB.id,
    voterIp,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + PAIRING_TTL_MS).toISOString(),
  });

  return {
    uuid,
    assetA: toPairingAsset(assetA),
    assetB: toPairingAsset(assetB),
  };
}

/**
 * Check if a voter already has an active (unvoted, unexpired) pairing.
 * If so, return it instead of generating a new one.
 */
export async function getActivePairing(
  voterIp: string,
): Promise<PairingResult | null> {
  const now = new Date().toISOString();

  const [existing] = await db
    .select()
    .from(pairings)
    .where(
      and(
        eq(pairings.voterIp, voterIp),
        isNull(pairings.votedAt),
        gt(pairings.expiresAt, now),
      ),
    )
    .limit(1);

  if (!existing) return null;

  const [assetA] = await db
    .select()
    .from(assets)
    .where(eq(assets.id, existing.assetAId));
  const [assetB] = await db
    .select()
    .from(assets)
    .where(eq(assets.id, existing.assetBId));

  if (!assetA || !assetB) return null;

  return {
    uuid: existing.uuid,
    assetA: toPairingAsset(assetA),
    assetB: toPairingAsset(assetB),
  };
}
