import type { NextRequest } from "next/server";
import { getAssetMatchHistory } from "@/lib/asset-queries";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import { getIp } from "@/lib/get-ip";
import { parsePage } from "@/lib/parse-params";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const ip = await getIp();
    const { allowed, retryAfterMs } = checkRateLimit(ip);
    if (!allowed) {
      return errorResponse("rate_limited", 429, { retryAfterMs });
    }

    const { id } = await params;
    const page = parsePage(request.nextUrl.searchParams.get("page"));
    const data = await getAssetMatchHistory(id, page);
    return Response.json(data);
  } catch (e) {
    return unknownToResponse(e);
  }
}
