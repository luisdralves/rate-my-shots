import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db } from "@/db";
import { assets, lensPortraits } from "@/db/schema";
import { IMMICH_API_KEY, IMMICH_URL } from "@/lib/env";
import { getIp } from "@/lib/get-ip";
import { checkImgRateLimit } from "@/lib/rate-limit";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_SIZES = new Set(["preview", "thumbnail", "fullsize"]);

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

  const sizeParam = request.nextUrl.searchParams.get("size") ?? "preview";
  const size = ALLOWED_SIZES.has(sizeParam) ? sizeParam : "preview";

  if (!(await isAuthorizedAsset(id))) {
    return new Response(null, { status: 404 });
  }

  const upstream = `${IMMICH_URL}/api/assets/${id}/thumbnail?size=${size}`;

  const res = await fetch(upstream, {
    headers: { "x-api-key": IMMICH_API_KEY },
    signal: AbortSignal.timeout(30_000),
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(
      `Immich thumbnail error: ${res.status} for ${id} (size=${size}): ${body}`,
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
