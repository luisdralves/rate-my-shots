import type { ErrorCode } from "./errors";

const MESSAGES: Record<ErrorCode, string> = {
  unauthorized: "Sign in required.",
  forbidden: "Forbidden.",
  bad_request: "Bad request.",
  rate_limited: "Too many requests. Please slow down.",
  internal_error: "Something went wrong.",
  not_found: "Not found.",
  invalid_password: "Invalid password.",
  missing_password: "Password is required.",
  missing_pairing: "Missing pairing.",
  pairing_not_found: "Pairing not found.",
  pairing_expired: "Pairing expired. Refresh the page.",
  already_voted: "Already voted on this pairing.",
  ip_mismatch: "Vote rejected: IP mismatch.",
  invalid_winner: "Invalid winner.",
  asset_not_found: "Asset not found.",
  not_enough_assets: "Not enough assets for a pairing.",
  match_not_found: "Match not found.",
  match_already_verified: "Match already verified.",
  not_oldest_match: "Can only approve the oldest pending match.",
  no_ids: "No matches selected.",
  missing_asset_id: "Asset ID required.",
  invalid_lens_name: "Invalid lens name.",
  missing_ip: "Could not determine client IP.",
};

export function humanizeErrorCode(code: string | undefined | null): string {
  if (!code) return MESSAGES.internal_error;
  return MESSAGES[code as ErrorCode] ?? MESSAGES.internal_error;
}

export async function readErrorCode(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.error === "string") return data.error;
  } catch {
    // fall through
  }
  return "internal_error";
}
