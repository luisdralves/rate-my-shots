import Link from "next/link";
import { WinTrendDisplay } from "@/components/asset/win-trend";
import type { WinTrend } from "@/lib/asset-queries";
import {
  formatElo,
  formatExposureTime,
  formatFNumber,
  formatFocalLength,
  formatIso,
} from "@/lib/format";

interface StatsBlockProps {
  eloProvisional: number;
  winsProvisional: number;
  matchesProvisional: number;
  lensSlug: string | null;
  lensDisplayName: string | null;
  focalLength: number | null;
  fNumber: number | null;
  exposureTime: number | null;
  iso: number | null;
  winTrend: WinTrend;
  layout: "vertical" | "horizontal";
}

function ExifLine({
  lensSlug,
  lensDisplayName,
  focalLength,
  fNumber,
  exposureTime,
  iso,
}: Pick<
  StatsBlockProps,
  | "lensSlug"
  | "lensDisplayName"
  | "focalLength"
  | "fNumber"
  | "exposureTime"
  | "iso"
>) {
  const exifParts = [
    focalLength && formatFocalLength(focalLength),
    fNumber && formatFNumber(fNumber),
    exposureTime && formatExposureTime(exposureTime),
    iso && formatIso(iso),
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-1 text-sm font-mono text-muted">
      {lensDisplayName && lensSlug && (
        <Link href={`/lenses/${lensSlug}`} className="hover:underline w-fit">
          {lensDisplayName}
        </Link>
      )}
      {exifParts.length > 0 && <span>{exifParts.join(" \u2022 ")}</span>}
    </div>
  );
}

export function StatsBlock(props: StatsBlockProps) {
  const losses = props.matchesProvisional - props.winsProvisional;

  if (props.layout === "horizontal") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <span className="text-5xl font-bold tabular-nums tracking-tight">
            {formatElo(props.eloProvisional)}
          </span>
          <span className="text-sm text-muted uppercase tracking-widest">
            Elo
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-success text-lg font-semibold tabular-nums">
            {props.winsProvisional}W
          </span>
          <span className="text-danger text-lg font-semibold tabular-nums">
            {losses}L
          </span>
          <span className="text-muted text-sm ml-2">
            {props.matchesProvisional} played
          </span>
        </div>

        <ExifLine
          lensSlug={props.lensSlug}
          lensDisplayName={props.lensDisplayName}
          focalLength={props.focalLength}
          fNumber={props.fNumber}
          exposureTime={props.exposureTime}
          iso={props.iso}
        />

        <WinTrendDisplay data={props.winTrend} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline gap-3">
        <span className="text-5xl font-bold tabular-nums tracking-tight">
          {formatElo(props.eloProvisional)}
        </span>
        <span className="text-sm text-muted uppercase tracking-widest">
          Elo
        </span>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <span className="text-success text-lg font-semibold tabular-nums">
            {props.winsProvisional}W
          </span>
          <span className="text-danger text-lg font-semibold tabular-nums">
            {losses}L
          </span>
        </div>
        <span className="text-muted text-sm">
          {props.matchesProvisional} played
        </span>
      </div>

      <ExifLine
        lensSlug={props.lensSlug}
        lensDisplayName={props.lensDisplayName}
        focalLength={props.focalLength}
        fNumber={props.fNumber}
        exposureTime={props.exposureTime}
        iso={props.iso}
      />

      <WinTrendDisplay data={props.winTrend} />
    </div>
  );
}
