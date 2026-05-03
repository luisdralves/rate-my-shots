import { isAdmin } from "@/lib/admin-auth";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import { syncAssets } from "@/lib/sync";

export async function POST() {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const result = await syncAssets();
    return Response.json(result);
  } catch (e) {
    return unknownToResponse(e);
  }
}
