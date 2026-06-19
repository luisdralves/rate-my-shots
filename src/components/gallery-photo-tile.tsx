import type { ExportPhoto } from "@/lib/export-queries";
import {
  formatElo,
  formatExposureTime,
  formatFNumber,
  formatFocalLength,
  formatIso,
} from "@/lib/format";

export function GalleryPhotoTile({
  photo,
  onSelect,
}: {
  photo: ExportPhoto;
  onSelect: () => void;
}) {
  const exifParts = [
    photo.exif.focalLength && formatFocalLength(photo.exif.focalLength),
    photo.exif.fNumber && formatFNumber(photo.exif.fNumber),
    photo.exif.exposureTime && formatExposureTime(photo.exif.exposureTime),
    photo.exif.iso && formatIso(photo.exif.iso),
  ].filter(Boolean);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label="Open photo"
      className="group relative block w-full cursor-pointer overflow-hidden rounded-lg shadow-sm transition-shadow duration-200 hover:shadow-2xl hover:shadow-black/30"
    >
      <img
        src={`/img/${photo.id}?size=thumbnail`}
        alt=""
        width={photo.width}
        height={photo.height}
        loading="lazy"
        className="w-full"
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-end gap-1 bg-linear-to-t from-black/80 via-black/30 to-transparent p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
        <div className="flex items-baseline justify-between">
          <span className="text-base font-bold tabular-nums text-white">
            {formatElo(photo.eloVerified)}
          </span>
          {photo.exif.lensDisplayName && (
            <span className="text-xs text-white/70 truncate max-w-[60%]">
              {photo.exif.lensDisplayName}
            </span>
          )}
        </div>
        {exifParts.length > 0 && (
          <span className="font-mono text-[11px] text-white/70">
            {exifParts.join(" • ")}
          </span>
        )}
      </div>
    </button>
  );
}
