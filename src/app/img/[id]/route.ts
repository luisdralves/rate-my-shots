import type { NextRequest } from "next/server";

const IMMICH_URL = process.env.IMMICH_URL!;
const IMMICH_API_KEY = process.env.IMMICH_API_KEY!;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const size = request.nextUrl.searchParams.get("size") ?? "preview";
  const url = `${IMMICH_URL}/api/assets/${id}/thumbnail?size=${size}`;

  const res = await fetch(url, {
    headers: { "x-api-key": IMMICH_API_KEY },
    signal: AbortSignal.timeout(30_000),
    cache: "no-store",
  });

  if (!res.ok) {
    return new Response("Upstream error", { status: res.status });
  }

  return new Response(res.body, {
    headers: {
      "Content-Type": res.headers.get("Content-Type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
