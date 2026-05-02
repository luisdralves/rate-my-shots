import { isAdmin } from "@/lib/admin-auth";
import { approveOldestPending } from "@/lib/admin-matches";

export async function POST() {
  if (!(await isAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await approveOldestPending();
    return Response.json(result);
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Approve failed" },
      { status: 400 },
    );
  }
}
