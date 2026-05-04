import Link from "next/link";
import {
  formatElo,
  formatExposureTime,
  formatFNumber,
  formatFocalLength,
  formatIso,
} from "@/lib/format";

interface AssetPhotoTileProps {
  id: string;
  width: number;
  height: number;
  eloProvisional: number;
  winsProvisional: number;
  matchesProvisional: number;
  focalLength: number | null;
  fNumber: number | null;
  exposureTime: number | null;
  iso: number | null;
}

export function AssetPhotoTile({
  id,
  width,
  height,
  eloProvisional,
  winsProvisional,
  matchesProvisional,
  focalLength,
  fNumber,
  exposureTime,
  iso,
}: AssetPhotoTileProps) {
  const losses = matchesProvisional - winsProvisional;

  const exifParts = [
    focalLength && formatFocalLength(focalLength),
    fNumber && formatFNumber(fNumber),
    exposureTime && formatExposureTime(exposureTime),
    iso && formatIso(iso),
  ].filter(Boolean);

  return (
    <Link
      href={`/assets/${id}`}
      className="group relative block overflow-hidden rounded-lg shadow-sm transition-shadow duration-200 hover:shadow-2xl hover:shadow-black/30"
    >
      <img
        src={`/img/${id}?size=thumbnail`}
        alt=""
        width={width}
        height={height}
        loading="lazy"
        className="w-full"
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-end gap-1 bg-linear-to-t from-black/80 via-black/30 to-transparent p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
        <div className="flex items-baseline justify-between">
          <span className="text-base font-bold tabular-nums text-white">
            {formatElo(eloProvisional)}
          </span>
          <span className="text-xs tabular-nums text-white/80">
            {winsProvisional}W {losses}L
          </span>
        </div>
        {exifParts.length > 0 && (
          <span className="font-mono text-[11px] text-white/70">
            {exifParts.join(" • ")}
          </span>
        )}
      </div>
    </Link>
  );
}
