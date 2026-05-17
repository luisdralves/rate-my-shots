import { isAdmin } from "@/lib/admin-auth";
import { rejectOldestGroup } from "@/lib/admin-matches";
import { errorResponse, unknownToResponse } from "@/lib/errors";

export async function POST() {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const result = await rejectOldestGroup();
    return Response.json(result);
  } catch (e) {
    return unknownToResponse(e);
  }
}
