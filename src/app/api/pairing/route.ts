import { getIp } from "@/lib/get-ip";
import { generatePairing, getActivePairing } from "@/lib/pairing";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST() {
  const ip = await getIp();

  const { allowed, retryAfterMs } = checkRateLimit(ip);
  if (!allowed) {
    return Response.json(
      { error: "Rate limited", retryAfterMs },
      { status: 429 },
    );
  }

  // Return existing active pairing if one exists
  const existing = await getActivePairing(ip);
  if (existing) {
    return Response.json(existing);
  }

  const pairing = await generatePairing(ip);
  if (!pairing) {
    return Response.json(
      { error: "Not enough assets for a pairing" },
      { status: 503 },
    );
  }

  return Response.json(pairing);
}
