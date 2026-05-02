import type { NextRequest } from "next/server";
import { getAssetMatchHistory } from "@/lib/asset-queries";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const page = Number(request.nextUrl.searchParams.get("page") ?? "0");
  const data = await getAssetMatchHistory(id, page);
  return Response.json(data);
}
