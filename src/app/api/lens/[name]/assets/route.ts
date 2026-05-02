import type { NextRequest } from "next/server";
import {
  getLensAssets,
  type LensAssetSort,
  type SortDirection,
} from "@/lib/lens-queries";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  const lensModel = decodeURIComponent(name);

  const sp = request.nextUrl.searchParams;
  const page = Number(sp.get("page") ?? "0");
  const sortBy = (sp.get("sortBy") ?? "elo") as LensAssetSort;
  const direction = (sp.get("direction") ?? "desc") as SortDirection;

  const data = await getLensAssets(lensModel, sortBy, direction, page);
  return Response.json(data);
}
