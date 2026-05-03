import type { NextRequest } from "next/server";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import { getIp } from "@/lib/get-ip";
import { parsePage } from "@/lib/parse-params";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRecentMatches } from "@/lib/stats";

export async function GET(request: NextRequest) {
  try {
    const ip = await getIp();
    const { allowed, retryAfterMs } = checkRateLimit(ip);
    if (!allowed) {
      return errorResponse("rate_limited", 429, { retryAfterMs });
    }

    const page = parsePage(request.nextUrl.searchParams.get("page"));
    const data = await getRecentMatches(page);
    return Response.json(data);
  } catch (e) {
    return unknownToResponse(e);
  }
}
