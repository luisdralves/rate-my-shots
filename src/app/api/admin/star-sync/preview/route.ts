import { isAdmin } from "@/lib/admin-auth";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import { computeStarRatings } from "@/lib/star-sync";

export async function POST() {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const preview = await computeStarRatings();
    return Response.json({ total: preview.total, buckets: preview.buckets });
  } catch (e) {
    return unknownToResponse(e);
  }
}
