import Link from "next/link";
import {
  formatElo,
  formatExposureTime,
  formatFNumber,
  formatFocalLength,
  formatIso,
} from "@/lib/format";
import type { PairingAsset } from "@/lib/pairing";

export function AssetStats({ asset }: { asset: PairingAsset }) {
  const losses = asset.matchesProvisional - asset.winsProvisional;

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      {/* Elo + Record */}
      <div className="flex items-center gap-3">
        <span className="text-2xl font-bold tabular-nums tracking-tight">
          {formatElo(asset.eloProvisional)}
        </span>
        <span className="text-xs text-muted uppercase tracking-widest">
          Elo
        </span>
        <div className="flex items-center gap-1.5 ml-1">
          <span className="text-success text-sm font-semibold tabular-nums">
            {asset.winsProvisional}W
          </span>
          <span className="text-danger text-sm font-semibold tabular-nums">
            {losses}L
          </span>
        </div>
      </div>

      {/* EXIF row */}
      <div className="text-xs font-mono text-muted text-center break-words">
        {[
          asset.focalLength && formatFocalLength(asset.focalLength),
          asset.fNumber && formatFNumber(asset.fNumber),
          asset.exposureTime && formatExposureTime(asset.exposureTime),
          asset.iso && formatIso(asset.iso),
        ]
          .filter(Boolean)
          .join(" \u2022 ")}
      </div>

      {/* Lens */}
      {asset.lensModel && (
        <Link
          href={`/lenses/${encodeURIComponent(asset.lensModel)}`}
          className="text-xs text-muted/60 text-center break-words hover:text-muted hover:underline"
        >
          {asset.lensModel}
        </Link>
      )}
    </div>
  );
}
