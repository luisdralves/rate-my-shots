import { thumbHashToDataURL } from "thumbhash";

const cache = new Map<string, string>();

export function thumbhashToUrl(base64: string): string {
  const cached = cache.get(base64);
  if (cached) return cached;

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const url = thumbHashToDataURL(bytes);
  cache.set(base64, url);
  return url;
}
