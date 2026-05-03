import { errorResponse, unknownToResponse } from "@/lib/errors";
import { getIp } from "@/lib/get-ip";
import { generatePairing, getActivePairing } from "@/lib/pairing";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST() {
  try {
    const ip = await getIp();

    const { allowed, retryAfterMs } = checkRateLimit(ip);
    if (!allowed) {
      return errorResponse("rate_limited", 429, { retryAfterMs });
    }

    const existing = await getActivePairing(ip);
    if (existing) {
      return Response.json(existing);
    }

    const pairing = await generatePairing(ip);
    if (!pairing) {
      return errorResponse("not_enough_assets", 503);
    }

    return Response.json(pairing);
  } catch (e) {
    return unknownToResponse(e);
  }
}
