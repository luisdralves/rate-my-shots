import { isAdmin } from "@/lib/admin-auth";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import { applyStarRatings, computeStarRatings } from "@/lib/star-sync";

export async function POST() {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const { mappings } = await computeStarRatings();
    const result = await applyStarRatings(mappings);
    return Response.json(result);
  } catch (e) {
    return unknownToResponse(e);
  }
}
