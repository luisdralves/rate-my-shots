import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { errorResponse, unknownToResponse } from "@/lib/errors";
import {
  deleteLensPortrait,
  getLensBySlug,
  setLensPortrait,
} from "@/lib/lens-queries";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const { slug } = await params;
    const lens = await getLensBySlug(slug);
    if (!lens) return errorResponse("invalid_lens_name", 404);

    const body = await request.json().catch(() => null);
    const assetId =
      typeof body?.assetId === "string" ? body.assetId.trim() : "";
    if (!assetId) {
      return errorResponse("missing_asset_id", 400);
    }

    const portrait = await setLensPortrait(lens.id, assetId);
    return Response.json(portrait);
  } catch (e) {
    return unknownToResponse(e);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  if (!(await isAdmin())) {
    return errorResponse("unauthorized", 401);
  }

  try {
    const { slug } = await params;
    const lens = await getLensBySlug(slug);
    if (!lens) return errorResponse("invalid_lens_name", 404);

    await deleteLensPortrait(lens.id);
    return Response.json({ ok: true });
  } catch (e) {
    return unknownToResponse(e);
  }
}
