import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { deleteLensPortrait, setLensPortrait } from "@/lib/lens-queries";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> },
) {
  if (!(await isAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name } = await params;
  const lensModel = decodeURIComponent(name);

  const body = await request.json();
  const assetId = typeof body?.assetId === "string" ? body.assetId.trim() : "";
  if (!assetId) {
    return Response.json({ error: "Missing assetId" }, { status: 400 });
  }

  try {
    const portrait = await setLensPortrait(lensModel, assetId);
    return Response.json(portrait);
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Failed to set portrait" },
      { status: 400 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ name: string }> },
) {
  if (!(await isAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name } = await params;
  const lensModel = decodeURIComponent(name);

  await deleteLensPortrait(lensModel);
  return Response.json({ ok: true });
}
