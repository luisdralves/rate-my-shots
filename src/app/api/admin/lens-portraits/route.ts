import { isAdmin } from "@/lib/admin-auth";
import { getLensPortraits } from "@/lib/lens-queries";
import { getLensStats } from "@/lib/stats";

export async function GET() {
  if (!(await isAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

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
}
