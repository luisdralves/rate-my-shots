export type LensAssetSort = "elo" | "takenAt";
export type SortDirection = "asc" | "desc";

export const LENS_ASSETS_PAGE_SIZE = 24;

export interface LensAsset {
  id: string;
  width: number;
  height: number;
  aspectRatio: number;
  eloProvisional: number;
  matchesProvisional: number;
  winsProvisional: number;
  focalLength: number | null;
  fNumber: number | null;
  exposureTime: number | null;
  iso: number | null;
}
