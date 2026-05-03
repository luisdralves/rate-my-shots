import { scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ADMIN_PASSWORD_HASH } from "./env";
import { isValidSession } from "./session";

export const ADMIN_COOKIE = "rms-admin";

const SCRYPT_KEY_LEN = 64;

const [SALT_HEX, HASH_HEX] = (() => {
  const parts = ADMIN_PASSWORD_HASH.split(":");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error(
      "ADMIN_PASSWORD_HASH must be in the form `<salt-hex>:<hash-hex>` (scrypt, key length 64).",
    );
  }
  return parts;
})();

const SALT = Buffer.from(SALT_HEX, "hex");
const EXPECTED_HASH = Buffer.from(HASH_HEX, "hex");

if (EXPECTED_HASH.length !== SCRYPT_KEY_LEN) {
  throw new Error(
    `ADMIN_PASSWORD_HASH: hash must be ${SCRYPT_KEY_LEN} bytes (${SCRYPT_KEY_LEN * 2} hex chars).`,
  );
}

export async function isAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  return isValidSession(cookieStore.get(ADMIN_COOKIE)?.value);
}

export function checkPassword(password: string): boolean {
  const candidate = scryptSync(password, SALT, SCRYPT_KEY_LEN);
  return timingSafeEqual(candidate, EXPECTED_HASH);
}
