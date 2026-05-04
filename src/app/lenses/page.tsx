import Link from "next/link";
import { formatElo } from "@/lib/format";
import { getLensPortraits } from "@/lib/lens-queries";
import { getLensStats } from "@/lib/stats";

export const revalidate = 60;

export default async function LensIndexPage() {
  const lenses = await getLensStats();
  const portraits = await getLensPortraits(lenses.map((l) => l.lensModel));

  return (
    <div className="flex flex-col flex-1 max-w-7xl mx-auto w-full px-4 py-8 gap-8">
      <h1 className="text-3xl font-bold">Lenses</h1>

      {lenses.length === 0 ? (
        <p className="text-muted text-sm">No lens data yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {lenses.map((lens) => {
            const portrait = portraits.get(lens.lensModel);
            return (
              <Link
                key={lens.lensModel}
                href={`/lenses/${encodeURIComponent(lens.lensModel)}`}
                className="flex flex-col gap-3 p-4 rounded-lg bg-surface hover:bg-surface-hover transition-colors"
              >
                <div className="flex items-start gap-3">
                  {portrait ? (
                    <img
                      src={`/img/${portrait.assetId}?size=thumbnail`}
                      alt=""
                      className="h-20 rounded object-contain shrink-0"
                      style={{ aspectRatio: portrait.aspectRatio }}
                    />
                  ) : (
                    <div className="h-20 w-20 rounded bg-default shrink-0 flex items-center justify-center">
                      <span className="text-[10px] text-muted text-center px-2">
                        No portrait
                      </span>
                    </div>
                  )}
                  <div className="flex flex-col flex-1 min-w-0">
                    <h2 className="text-sm font-semibold truncate">
                      {lens.lensModel}
                    </h2>
                    <span className="text-xs text-muted">
                      {lens.assetCount}{" "}
                      {lens.assetCount === 1 ? "asset" : "assets"}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="flex flex-col">
                    <span className="text-lg font-bold tabular-nums">
                      {formatElo(lens.avgElo)}
                    </span>
                    <span className="text-[10px] text-muted uppercase tracking-widest">
                      Avg ELO
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-lg font-bold tabular-nums">
                      {lens.totalMatches}
                    </span>
                    <span className="text-[10px] text-muted uppercase tracking-widest">
                      Matches
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-lg font-bold tabular-nums">
                      {(lens.winRate * 100).toFixed(0)}%
                    </span>
                    <span className="text-[10px] text-muted uppercase tracking-widest">
                      Win rate
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
