import { and, eq, gt, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { assets, lenses, pairings } from "@/db/schema";
import { getEloDistribution } from "./stats";

const DENSITY_BUCKET_SIZE = 25;
const DENSITY_EXPONENT = 0.5;

const PAIRING_TTL_MS = 24 * 60 * 60 * 1000; // 1 day

export interface PairingResult {
  uuid: string;
  assetA: PairingAsset;
  assetB: PairingAsset;
}

export interface PairingAsset {
  id: string;
  thumbnailUrl: string;
  thumbhash: string | null;
  eloProvisional: number;
  matchesProvisional: number;
  winsProvisional: number;
  lensSlug: string | null;
  lensDisplayName: string | null;
  focalLength: number | null;
  fNumber: number | null;
  exposureTime: number | null;
  iso: number | null;
  width: number;
  height: number;
  aspectRatio: number;
  takenAt: string | null;
}

type AssetRow = typeof assets.$inferSelect;
type LensRef = { slug: string; displayName: string };

function toPairingAsset(asset: AssetRow, lens: LensRef | null): PairingAsset {
  return {
    id: asset.id,
    thumbnailUrl: `/img/${asset.id}`,
    thumbhash: asset.thumbhash,
    eloProvisional: asset.eloProvisional,
    matchesProvisional: asset.matchesProvisional,
    winsProvisional: asset.winsProvisional,
    lensSlug: lens?.slug ?? null,
    lensDisplayName: lens?.displayName ?? null,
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

async function fetchLensMap(
  lensIds: Array<number | null>,
): Promise<Map<number, LensRef>> {
  const ids = lensIds.filter((id): id is number => id !== null);
  if (ids.length === 0) return new Map();
  const rows = await db
    .select({
      id: lenses.id,
      slug: lenses.slug,
      displayName: lenses.displayName,
    })
    .from(lenses)
    .where(inArray(lenses.id, ids));
  return new Map(
    rows.map((r) => [r.id, { slug: r.slug, displayName: r.displayName }]),
  );
}

function lensFor(asset: AssetRow, map: Map<number, LensRef>): LensRef | null {
  return asset.lensId !== null ? (map.get(asset.lensId) ?? null) : null;
}

/**
 * Inverse-uncertainty proxy for a static-quality asset: each played match shrinks the term, so
 * under-played assets are preferentially surfaced.
 */
function uncertaintyWeight(matches: number): number {
  return 1 / (1 + matches);
}

/**
 * Outcome-entropy proxy: close-Elo pairs have more uncertain outcomes and thus carry more
 * information per match. Inverse-square on the diff keeps the tails non-zero so outliers still
 * get sampled occasionally.
 */
function proximityWeight(eloA: number, eloB: number): number {
  const diff = eloA - eloB;
  return 1 / (1 + (diff * diff) / 30000);
}

/**
 * Spike-smearing term: star-seed clusters are dense piles of well-played assets that the
 * uncertainty bias can't dislodge (they're not under-played). Weighting A by local Elo density
 * preferentially picks out of those clusters so wins/losses diffuse them outward. Sub-linear
 * exponent keeps valley assets sampleable.
 */
function densityWeight(elo: number, counts: Map<number, number>): number {
  const bucket = Math.floor(elo / DENSITY_BUCKET_SIZE) * DENSITY_BUCKET_SIZE;
  const count = counts.get(bucket) ?? 1;
  return count ** DENSITY_EXPONENT;
}

function weightedPick<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((sum, w) => sum + w, 0);
  let rand = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    rand -= weights[i];
    if (rand <= 0) return items[i];
  }
  return items[items.length - 1];
}

/**
 * Generate a weighted random pairing. Sequentially samples two assets to
 * approximate joint info-gain: A is drawn by inverse match count × local Elo
 * density (favour under-played assets and dissolve seed-induced spikes), then
 * B by inverse match count × Elo proximity to A.
 */
export async function generatePairing(
  voterIp: string,
): Promise<PairingResult | null> {
  const [activeAssets, distribution] = await Promise.all([
    db.select().from(assets).where(eq(assets.active, true)),
    getEloDistribution(DENSITY_BUCKET_SIZE),
  ]);

  if (activeAssets.length < 2) return null;

  const densityCounts = new Map(distribution.map((d) => [d.bucket, d.count]));

  const aWeights = activeAssets.map(
    (a) =>
      uncertaintyWeight(a.matchesProvisional) *
      densityWeight(a.eloProvisional, densityCounts),
  );
  const assetA = weightedPick(activeAssets, aWeights);

  const candidates = activeAssets.filter((c) => c.id !== assetA.id);
  const bWeights = candidates.map(
    (c) =>
      uncertaintyWeight(c.matchesProvisional) *
      proximityWeight(c.eloProvisional, assetA.eloProvisional),
  );
  const assetB = weightedPick(candidates, bWeights);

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

  const lensMap = await fetchLensMap([assetA.lensId, assetB.lensId]);

  return {
    uuid,
    assetA: toPairingAsset(assetA, lensFor(assetA, lensMap)),
    assetB: toPairingAsset(assetB, lensFor(assetB, lensMap)),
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

  // If either side is gone or has been removed from the album since the pairing
  // was generated, expire it so the caller falls through to a fresh pairing.
  if (!assetA || !assetB || !assetA.active || !assetB.active) {
    await db
      .update(pairings)
      .set({ expiresAt: now })
      .where(eq(pairings.uuid, existing.uuid));
    return null;
  }

  const lensMap = await fetchLensMap([assetA.lensId, assetB.lensId]);

  return {
    uuid: existing.uuid,
    assetA: toPairingAsset(assetA, lensFor(assetA, lensMap)),
    assetB: toPairingAsset(assetB, lensFor(assetB, lensMap)),
  };
}
