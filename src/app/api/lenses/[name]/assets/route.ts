import type { NextRequest } from "next/server";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import { getIp } from "@/lib/get-ip";
import { getLensAssets } from "@/lib/lens-queries";
import { parseEnum, parsePage } from "@/lib/parse-params";
import { checkRateLimit } from "@/lib/rate-limit";

const SORT_BY = ["elo", "takenAt"] as const;
const DIRECTION = ["asc", "desc"] as const;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> },
) {
  try {
    const ip = await getIp();
    const { allowed, retryAfterMs } = checkRateLimit(ip);
    if (!allowed) {
      return errorResponse("rate_limited", 429, { retryAfterMs });
    }

    const { name } = await params;
    let lensModel: string;
    try {
      lensModel = decodeURIComponent(name);
    } catch {
      return errorResponse("invalid_lens_name", 400);
    }

    const sp = request.nextUrl.searchParams;
    const page = parsePage(sp.get("page"));
    const sortBy = parseEnum(sp.get("sortBy"), SORT_BY, "elo");
    const direction = parseEnum(sp.get("direction"), DIRECTION, "desc");

    const data = await getLensAssets(lensModel, sortBy, direction, page);
    return Response.json(data);
  } catch (e) {
    return unknownToResponse(e);
  }
}
