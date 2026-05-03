export type ErrorCode =
  | "unauthorized"
  | "forbidden"
  | "bad_request"
  | "rate_limited"
  | "internal_error"
  | "not_found"
  | "invalid_password"
  | "missing_password"
  | "missing_pairing"
  | "pairing_not_found"
  | "pairing_expired"
  | "already_voted"
  | "ip_mismatch"
  | "invalid_winner"
  | "asset_not_found"
  | "not_enough_assets"
  | "match_not_found"
  | "match_already_verified"
  | "not_oldest_match"
  | "no_ids"
  | "missing_asset_id"
  | "invalid_lens_name"
  | "missing_ip";

export class ApiError extends Error {
  constructor(
    public code: ErrorCode,
    public status: number = 400,
  ) {
    super(code);
    this.name = "ApiError";
  }
}

export function errorResponse(code: ErrorCode, status: number, extra?: object) {
  return Response.json({ error: code, ...extra }, { status });
}

export function unknownToResponse(e: unknown): Response {
  if (e instanceof ApiError) {
    return errorResponse(e.code, e.status);
  }
  // Don't leak details from unknown errors
  console.error("Unhandled API error:", e);
  return errorResponse("internal_error", 500);
}
