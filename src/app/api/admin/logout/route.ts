import { cookies } from "next/headers";
import { ADMIN_COOKIE } from "@/lib/admin-auth";
import { destroySession } from "@/lib/session";

export async function POST() {
  const cookieStore = await cookies();
  destroySession(cookieStore.get(ADMIN_COOKIE)?.value);
  cookieStore.delete(ADMIN_COOKIE);
  return Response.json({ ok: true });
}
