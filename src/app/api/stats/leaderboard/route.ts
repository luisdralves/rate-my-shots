import type { NextRequest } from "next/server";
import { getLeaderboard } from "@/lib/stats";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const page = Number(params.get("page") ?? "0");
  const sortBy = params.get("sortBy") ?? "elo";
  const direction = params.get("direction") ?? "descending";

  const limit = Number(params.get("limit") ?? "20");
  const data = await getLeaderboard(page, sortBy, direction, limit);
  return Response.json(data);
}
