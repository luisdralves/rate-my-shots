import { isAdmin } from "@/lib/admin-auth";
import { getPendingGroupMatches } from "@/lib/admin-matches";
import { errorResponse, unknownToResponse } from "@/lib/errors";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const { id } = await params;
    const firstMatchId = Number(id);
    if (!Number.isFinite(firstMatchId)) {
      return errorResponse("bad_request", 400);
    }
    const matches = await getPendingGroupMatches(firstMatchId);
    return Response.json({ matches });
  } catch (e) {
    return unknownToResponse(e);
  }
}
