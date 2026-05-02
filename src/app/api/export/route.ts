import type { NextRequest } from "next/server";
import { getExportPhotos } from "@/lib/export-queries";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const seed = sp.get("seed") ?? "default";
  const page = Number(sp.get("page") ?? "0");

  const data = await getExportPhotos(seed, page);
  return Response.json(data);
}
