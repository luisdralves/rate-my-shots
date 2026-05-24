import { isAdmin } from "@/lib/admin-auth";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import { getLensPortraits } from "@/lib/lens-queries";
import { getLensStats } from "@/lib/stats";

export async function GET() {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const lenses = await getLensStats();
    const portraits = await getLensPortraits(lenses.map((l) => l.lensId));

    const items = lenses.map((lens) => ({
      slug: lens.slug,
      displayName: lens.displayName,
      assetCount: lens.assetCount,
      portrait: portraits.get(lens.lensId) ?? null,
    }));

    return Response.json({ items });
  } catch (e) {
    return unknownToResponse(e);
  }
}
