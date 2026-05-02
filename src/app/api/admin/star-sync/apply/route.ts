import { isAdmin } from "@/lib/admin-auth";
import { applyStarRatings, computeStarRatings } from "@/lib/star-sync";

export async function POST() {
  if (!(await isAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { mappings } = await computeStarRatings();
  const result = await applyStarRatings(mappings);
  return Response.json(result);
}
