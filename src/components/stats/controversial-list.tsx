import Link from "next/link";
import { formatElo } from "@/lib/format";
import type { ControversialEntry } from "@/lib/stats";

export function ControversialList({ data }: { data: ControversialEntry[] }) {
  if (data.length === 0) {
    return <p className="text-muted text-sm">No assets synced yet.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted uppercase tracking-widest">
        Most Controversial
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {data.map((entry) => (
          <Link
            key={entry.id}
            href={`/assets/${entry.id}`}
            className="flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-default transition-colors"
          >
            <div className="flex items-center justify-center w-full h-24">
              <img
                src={entry.thumbnailUrl}
                alt=""
                className="h-full rounded object-contain"
                style={{ aspectRatio: entry.aspectRatio }}
              />
            </div>
            <div className="text-center">
              <div className="text-sm font-bold tabular-nums">
                {formatElo(entry.eloProvisional)}
              </div>
              {entry.matchesProvisional > 0 ? (
                <>
                  <div className="text-xs text-muted tabular-nums">
                    {(entry.winRate * 100).toFixed(1)}% win rate
                  </div>
                  <div className="text-xs text-muted tabular-nums">
                    {entry.matchesProvisional} matches
                  </div>
                </>
              ) : (
                <div className="text-xs text-muted">No matches yet</div>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
