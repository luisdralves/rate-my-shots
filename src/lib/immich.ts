const IMMICH_URL = process.env.IMMICH_URL!;
const IMMICH_API_KEY = process.env.IMMICH_API_KEY!;
const IMMICH_ALBUM_ID = process.env.IMMICH_ALBUM_ID!;

async function immichFetch(path: string, init?: RequestInit) {
  const res = await fetch(`${IMMICH_URL}/api${path}`, {
    ...init,
    headers: {
      "x-api-key": IMMICH_API_KEY,
      ...init?.headers,
    },
  });
  if (!res.ok) {
    throw new Error(`Immich API error: ${res.status} ${await res.text()}`);
  }
  return res.json();
}

export interface ImmichExifInfo {
  make: string | null;
  model: string | null;
  lensModel: string | null;
  fNumber: number | null;
  focalLength: number | null;
  iso: number | null;
  exposureTime: string | null;
  rating: number | null;
}

export interface ImmichAsset {
  id: string;
  thumbhash: string | null;
  originalFileName: string;
  fileCreatedAt: string;
  width: number;
  height: number;
  exifInfo: ImmichExifInfo;
}

interface ImmichAlbumResponse {
  assets: ImmichAsset[];
}

export async function fetchAlbumAssets(): Promise<ImmichAsset[]> {
  const album: ImmichAlbumResponse = await immichFetch(
    `/albums/${IMMICH_ALBUM_ID}?withExif=true`,
  );
  return album.assets;
}

export async function fetchAsset(assetId: string): Promise<ImmichAsset> {
  return immichFetch(`/assets/${assetId}`);
}

export async function updateAssetRating(
  assetId: string,
  rating: number,
): Promise<void> {
  await immichFetch(`/assets/${assetId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rating }),
  });
}
