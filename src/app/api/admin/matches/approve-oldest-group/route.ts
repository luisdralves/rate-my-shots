import { isAdmin } from "@/lib/admin-auth";
import { approveOldestGroup } from "@/lib/admin-matches";
import { errorResponse, unknownToResponse } from "@/lib/errors";

export async function POST() {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const result = await approveOldestGroup();
    return Response.json(result);
  } catch (e) {
    return unknownToResponse(e);
  }
}
