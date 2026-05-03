import type { NextRequest } from "next/server";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import { getIp } from "@/lib/get-ip";
import { checkRateLimit } from "@/lib/rate-limit";
import { submitVote } from "@/lib/vote";

export async function POST(request: NextRequest) {
  try {
    const ip = await getIp();

    const { allowed, retryAfterMs } = checkRateLimit(ip);
    if (!allowed) {
      return errorResponse("rate_limited", 429, { retryAfterMs });
    }

    const body = await request.json().catch(() => null);
    const pairingUuid = body?.pairingUuid;
    const winnerId = body?.winnerId;

    if (typeof pairingUuid !== "string" || typeof winnerId !== "string") {
      return errorResponse("missing_pairing", 400);
    }

    const result = await submitVote(pairingUuid, winnerId, ip);
    return Response.json(result);
  } catch (e) {
    return unknownToResponse(e);
  }
}
