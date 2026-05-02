import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { rejectMatches } from "@/lib/admin-matches";

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const ids = Array.isArray(body?.ids) ? body.ids : [];
  const matchIds = ids
    .map((v: unknown) => Number(v))
    .filter((n: number) => Number.isFinite(n));

  if (matchIds.length === 0) {
    return Response.json({ error: "No valid ids provided" }, { status: 400 });
  }

  try {
    const result = await rejectMatches(matchIds);
    return Response.json(result);
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Reject failed" },
      { status: 400 },
    );
  }
}
