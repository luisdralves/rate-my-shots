import type { NextRequest } from "next/server";
import { EXPORT_ALLOWED_ORIGINS } from "@/lib/env";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import { getExportPhotos } from "@/lib/export-queries";
import { getIp } from "@/lib/get-ip";
import { parsePage } from "@/lib/parse-params";
import { checkRateLimit } from "@/lib/rate-limit";

function corsHeaders(request: NextRequest): Record<string, string> {
  const origin = request.headers.get("origin");
  if (origin && EXPORT_ALLOWED_ORIGINS.includes(origin)) {
    return {
      "Access-Control-Allow-Origin": origin,
      Vary: "Origin",
    };
  }
  return { Vary: "Origin" };
}

export async function GET(request: NextRequest) {
  try {
    const ip = await getIp();
    const { allowed, retryAfterMs } = checkRateLimit(ip);
    if (!allowed) {
      return errorResponse("rate_limited", 429, { retryAfterMs });
    }

    const sp = request.nextUrl.searchParams;
    const seed = sp.get("seed") ?? "default";
    const page = parsePage(sp.get("page"));

    const data = await getExportPhotos(seed, page);
    return Response.json(data, { headers: corsHeaders(request) });
  } catch (e) {
    return unknownToResponse(e);
  }
}
