import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { syncAssets } from "@/lib/sync";

export async function POST(_request: NextRequest) {
  if (!(await isAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await syncAssets();
  return Response.json(result);
}
