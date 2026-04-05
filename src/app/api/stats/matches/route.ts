import type { NextRequest } from "next/server";
import { getRecentMatches } from "@/lib/stats";

export async function GET(request: NextRequest) {
  const page = Number(request.nextUrl.searchParams.get("page") ?? "0");
  const data = await getRecentMatches(page);
  return Response.json(data);
}
