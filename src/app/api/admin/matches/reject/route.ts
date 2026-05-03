import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { rejectMatches } from "@/lib/admin-matches";
import { errorResponse, unknownToResponse } from "@/lib/errors";

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const body = await request.json().catch(() => null);
    const ids = Array.isArray(body?.ids) ? body.ids : [];
    const matchIds = ids
      .map((v: unknown) => Number(v))
      .filter((n: number) => Number.isFinite(n));

    if (matchIds.length === 0) {
      return errorResponse("no_ids", 400);
    }

    const result = await rejectMatches(matchIds);
    return Response.json(result);
  } catch (e) {
    return unknownToResponse(e);
  }
}
