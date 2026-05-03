import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { ADMIN_COOKIE, checkPassword } from "@/lib/admin-auth";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import { getIp } from "@/lib/get-ip";
import { checkLoginRateLimit, noteLoginSuccess } from "@/lib/rate-limit";
import { COOKIE_MAX_AGE_SECONDS, createSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  try {
    const ip = await getIp();

    const { allowed, retryAfterMs } = checkLoginRateLimit(ip);
    if (!allowed) {
      return errorResponse("rate_limited", 429, { retryAfterMs });
    }

    const body = await request.json().catch(() => null);
    const password = body?.password;

    if (typeof password !== "string" || password.length === 0) {
      return errorResponse("missing_password", 400);
    }

    if (!checkPassword(password)) {
      return errorResponse("invalid_password", 401);
    }

    noteLoginSuccess(ip);

    const token = createSession();
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: COOKIE_MAX_AGE_SECONDS,
    });

    return Response.json({ ok: true });
  } catch (e) {
    return unknownToResponse(e);
  }
}
