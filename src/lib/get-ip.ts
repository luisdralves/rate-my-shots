import { headers } from "next/headers";
import { ApiError } from "./errors";

/**
 * Read the leftmost IP from `x-forwarded-for`. The app expects to run behind a
 * trusted reverse proxy (Caddy) that sets this header — never expose the dev
 * server directly to untrusted clients.
 */
export async function getIp(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) {
    throw new ApiError("missing_ip", 400);
  }
  return ip;
}
