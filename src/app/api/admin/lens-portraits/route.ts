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
    const lensModels = lenses.map((l) => l.lensModel);
    const portraits = await getLensPortraits(lensModels);

    const items = lenses.map((lens) => {
      const portrait = portraits.get(lens.lensModel) ?? null;
      return {
        lensModel: lens.lensModel,
        assetCount: lens.assetCount,
        portrait,
      };
    });

    return Response.json({ items });
  } catch (e) {
    return unknownToResponse(e);
  }
}
