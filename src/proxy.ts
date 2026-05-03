import { type NextRequest, NextResponse } from "next/server";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function forbidden(): NextResponse {
  return NextResponse.json({ error: "forbidden" }, { status: 403 });
}

function checkOrigin(request: NextRequest): NextResponse | null {
  if (SAFE_METHODS.has(request.method)) return null;

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return forbidden();

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return forbidden();
  }

  if (originHost !== host) return forbidden();
  return null;
}

export function proxy(request: NextRequest) {
  return checkOrigin(request) ?? NextResponse.next();
}

export const config = {
  matcher: "/api/:path*",
};
