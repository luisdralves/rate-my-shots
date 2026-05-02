import { isAdmin } from "@/lib/admin-auth";
import { computeStarRatings } from "@/lib/star-sync";

export async function POST() {
  if (!(await isAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const preview = await computeStarRatings();
  // Return only summary info to keep payload small; mappings are recomputed on apply
  return Response.json({ total: preview.total, buckets: preview.buckets });
}
