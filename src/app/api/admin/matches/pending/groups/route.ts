import { isAdmin } from "@/lib/admin-auth";
import { getPendingMatchGroups } from "@/lib/admin-matches";
import { errorResponse, unknownToResponse } from "@/lib/errors";

export async function GET() {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const data = await getPendingMatchGroups();
    return Response.json(data);
  } catch (e) {
    return unknownToResponse(e);
  }
}
