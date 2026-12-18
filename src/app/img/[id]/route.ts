import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { assets, lensPortraits } from "@/db/schema";
import { getIp } from "@/lib/get-ip";
import { AssetMediaSize, fetchAssetThumbnail } from "@/lib/immich";
import { checkImgRateLimit } from "@/lib/rate-limit";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_SIZES: readonly AssetMediaSize[] = [
  AssetMediaSize.Thumbnail,
  AssetMediaSize.Preview,
  AssetMediaSize.Fullsize,
];

async function isAuthorizedAsset(id: string): Promise<boolean> {
  // Only serve thumbnails for active assets; lens portraits live outside the
  // album so they're authorized independently of asset state.
  const [asset] = await db
    .select({ id: assets.id })
    .from(assets)
    .where(and(eq(assets.id, id), eq(assets.active, true)))
    .limit(1);
  if (asset) return true;

  const [portrait] = await db
    .select({ assetId: lensPortraits.assetId })
    .from(lensPortraits)
    .where(eq(lensPortraits.assetId, id))
    .limit(1);
  return Boolean(portrait);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const ip = await getIp();
  const { allowed, retryAfterMs } = checkImgRateLimit(ip);
  if (!allowed) {
    return new Response(null, {
      status: 429,
      headers: { "Retry-After": String(Math.ceil(retryAfterMs / 1000)) },
    });
  }

  const { id } = await params;

  if (!UUID_RE.test(id)) {
    return new Response(null, { status: 400 });
  }

  const sizeParam =
    request.nextUrl.searchParams.get("size") ?? AssetMediaSize.Preview;
  const size = ALLOWED_SIZES.find((s) => s === sizeParam);
  if (!size) {
    return new Response(null, { status: 400 });
  }

  if (!(await isAuthorizedAsset(id))) {
    return new Response(null, { status: 404 });
  }

  const res = await fetchAssetThumbnail(id, size);

  if (!res.ok) {
    console.error(
      `Immich thumbnail error: ${res.status} for ${id} (size=${size})`,
    );
    return new Response(null, { status: res.status });
  }

  return new Response(res.body, {
    headers: {
      "Content-Type": res.headers.get("Content-Type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
