import { headers } from "next/headers";

export async function getIp(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) {
    throw new Error("Could not determine client IP");
  }
  return ip;
}
