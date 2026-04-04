import type { NextRequest } from "next/server";
import { getIp } from "@/lib/get-ip";
import { checkRateLimit } from "@/lib/rate-limit";
import { submitVote } from "@/lib/vote";

export async function POST(request: NextRequest) {
  const ip = await getIp();

  const { allowed, retryAfterMs } = checkRateLimit(ip);
  if (!allowed) {
    return Response.json(
      { error: "Rate limited", retryAfterMs },
      { status: 429 },
    );
  }

  const body = await request.json();
  const { pairingUuid, winnerId } = body;

  if (!pairingUuid || winnerId == null) {
    return Response.json(
      { error: "Missing pairingUuid or winnerId" },
      { status: 400 },
    );
  }

  try {
    const result = await submitVote(pairingUuid, winnerId, ip);
    return Response.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return Response.json({ error: message }, { status: 400 });
  }
}
