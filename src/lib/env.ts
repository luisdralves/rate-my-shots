function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

export const IMMICH_URL = required("IMMICH_URL");
export const IMMICH_API_KEY = required("IMMICH_API_KEY");
export const IMMICH_ALBUM_ID = required("IMMICH_ALBUM_ID");
export const ADMIN_PASSWORD_HASH = required("ADMIN_PASSWORD_HASH");

export const EXPORT_ALLOWED_ORIGINS = (process.env.EXPORT_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
