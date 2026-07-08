import "server-only";
import {
  type AssetMediaSize,
  type AssetResponseDto,
  defaults,
  getAssetThumbnailPath,
  getBaseUrl,
  init,
  searchAssets,
} from "@immich/sdk";
import { IMMICH_ALBUM_ID, IMMICH_API_KEY, IMMICH_URL } from "./env";

export * from "@immich/sdk";

init({ baseUrl: `${IMMICH_URL}/api`, apiKey: IMMICH_API_KEY });

export async function fetchAlbumAssets(): Promise<AssetResponseDto[]> {
  const all: AssetResponseDto[] = [];
  let page: number | null = 1;

  while (page !== null) {
    const { assets } = await searchAssets({
      metadataSearchDto: {
        albumIds: [IMMICH_ALBUM_ID],
        withExif: true,
        size: 1000,
        page,
      },
    });
    all.push(...assets.items);
    page = assets.nextPage ? Number(assets.nextPage) : null;
  }

  return all;
}

// viewAsset() buffers the full image into a Blob; stream it instead, reusing
// the SDK's configured base URL and auth headers.
export function fetchAssetThumbnail(
  assetId: string,
  size: AssetMediaSize,
): Promise<Response> {
  const headers = new Headers();
  for (const [key, value] of Object.entries(defaults.headers ?? {})) {
    if (value != null) headers.set(key, String(value));
  }
  const url = `${getBaseUrl()}${getAssetThumbnailPath(assetId)}?size=${size}`;
  return fetch(url, {
    headers,
    signal: AbortSignal.timeout(30_000),
    cache: "no-store",
  });
}
