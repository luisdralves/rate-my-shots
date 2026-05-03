import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { getPendingCount, getPendingMatches } from "@/lib/admin-matches";
import { errorResponse, unknownToResponse } from "@/lib/errors";

export async function GET(request: NextRequest) {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const page = Number(request.nextUrl.searchParams.get("page") ?? "0");
    const [matches, count] = await Promise.all([
      getPendingMatches(page),
      getPendingCount(),
    ]);
    return Response.json({ matches, count });
  } catch (e) {
    return unknownToResponse(e);
  }
}
