import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import { deleteLensPortrait, setLensPortrait } from "@/lib/lens-queries";

function decodeName(name: string): string | null {
  try {
    return decodeURIComponent(name);
  } catch {
    return null;
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> },
) {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const { name } = await params;
    const lensModel = decodeName(name);
    if (!lensModel) return errorResponse("invalid_lens_name", 400);

    const body = await request.json().catch(() => null);
    const assetId =
      typeof body?.assetId === "string" ? body.assetId.trim() : "";
    if (!assetId) {
      return errorResponse("missing_asset_id", 400);
    }

    const portrait = await setLensPortrait(lensModel, assetId);
    return Response.json(portrait);
  } catch (e) {
    return unknownToResponse(e);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ name: string }> },
) {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const { name } = await params;
    const lensModel = decodeName(name);
    if (!lensModel) return errorResponse("invalid_lens_name", 400);

    await deleteLensPortrait(lensModel);
    return Response.json({ ok: true });
  } catch (e) {
    return unknownToResponse(e);
  }
}
