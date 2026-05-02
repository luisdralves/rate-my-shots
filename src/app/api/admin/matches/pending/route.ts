import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { getPendingCount, getPendingMatches } from "@/lib/admin-matches";

export async function GET(request: NextRequest) {
  if (!(await isAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const page = Number(request.nextUrl.searchParams.get("page") ?? "0");
  const [matches, count] = await Promise.all([
    getPendingMatches(page),
    getPendingCount(),
  ]);
  return Response.json({ matches, count });
}
