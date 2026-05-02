import { cookies } from "next/headers";

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD!;
export const ADMIN_COOKIE = "rms-admin";

export async function isAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.get(ADMIN_COOKIE)?.value === ADMIN_PASSWORD;
}

export function checkPassword(password: string): boolean {
  return password === ADMIN_PASSWORD;
}
