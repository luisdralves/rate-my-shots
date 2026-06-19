import Link from "next/link";
import { formatElo } from "@/lib/format";
import type { UpsetEntry } from "@/lib/stats";

export function UpsetsList({ data }: { data: UpsetEntry[] }) {
  if (data.length === 0) {
    return <p className="text-muted text-sm">No upsets recorded yet.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted uppercase tracking-widest">
        Biggest Upsets
      </h3>
      <div className="flex flex-col gap-2">
        {data.map((upset) => (
          <div
            key={upset.id}
            className="relative flex items-center justify-between p-3 rounded-lg bg-surface"
          >
            {/* Thumbnails at the edges */}
            {upset.winnerId ? (
              <Link href={`/assets/${upset.winnerId}`} className="inline-flex">
                <img
                  src={`/img/${upset.winnerId}?size=thumbnail`}
                  alt=""
                  className="h-18 rounded object-contain"
                  style={{ aspectRatio: upset.winnerAspectRatio ?? 1 }}
                />
              </Link>
            ) : (
              <div className="h-18 aspect-square rounded bg-default" />
            )}
            {upset.loserId ? (
              <Link href={`/assets/${upset.loserId}`} className="inline-flex">
                <img
                  src={`/img/${upset.loserId}?size=thumbnail`}
                  alt=""
                  className="h-18 rounded object-contain"
                  style={{ aspectRatio: upset.loserAspectRatio ?? 1 }}
                />
              </Link>
            ) : (
              <div className="h-18 aspect-square rounded bg-default" />
            )}

            {/* Centered text overlay — "beat" anchored to exact center */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <div className="flex text-sm w-full">
                <span className="text-success font-semibold tabular-nums text-right flex-1">
                  {formatElo(upset.winnerEloBefore)}
                </span>
                <span className="px-1.5 shrink-0">beat</span>
                <span className="text-danger font-semibold tabular-nums text-left flex-1">
                  {formatElo(upset.loserEloBefore)}
                </span>
              </div>
              <div className="flex text-xs text-muted tabular-nums w-full">
                <span className="flex-1 text-right">
                  +{upset.eloDiff.toFixed(0)}
                </span>
                <span className="px-1.5 shrink-0">Elo</span>
                <span className="flex-1 text-left">gap</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
