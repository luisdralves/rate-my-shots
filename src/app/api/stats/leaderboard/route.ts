import type { NextRequest } from "next/server";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import { getIp } from "@/lib/get-ip";
import { parseEnum, parseLimit, parsePage } from "@/lib/parse-params";
import { checkRateLimit } from "@/lib/rate-limit";
import { getLeaderboard } from "@/lib/stats";

const SORT_BY = [
  "elo",
  "wins",
  "losses",
  "played",
  "winRate",
  "focal",
  "aperture",
  "shutter",
  "iso",
] as const;
const DIRECTION = ["ascending", "descending"] as const;

export async function GET(request: NextRequest) {
  try {
    const ip = await getIp();
    const { allowed, retryAfterMs } = checkRateLimit(ip);
    if (!allowed) {
      return errorResponse("rate_limited", 429, { retryAfterMs });
    }

    const sp = request.nextUrl.searchParams;
    const page = parsePage(sp.get("page"));
    const sortBy = parseEnum(sp.get("sortBy"), SORT_BY, "elo");
    const direction = parseEnum(sp.get("direction"), DIRECTION, "descending");
    const limit = parseLimit(sp.get("limit"), 20, 100);

    const data = await getLeaderboard(page, sortBy, direction, limit);
    return Response.json(data);
  } catch (e) {
    return unknownToResponse(e);
  }
}
