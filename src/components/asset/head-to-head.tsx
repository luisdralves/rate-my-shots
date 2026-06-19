import Link from "next/link";
import type { HeadToHeadEntry } from "@/lib/asset-queries";

export function HeadToHead({ data }: { data: HeadToHeadEntry[] }) {
  if (data.length === 0) {
    return <p className="text-muted text-sm">No opponents yet.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted uppercase tracking-widest">
        Head to Head
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {data.map((h2h) =>
          h2h.inactive ? (
            <div
              key={h2h.opponentId}
              className="flex flex-col items-center gap-1.5 p-2 rounded-lg"
            >
              <div className="h-16 aspect-square rounded bg-default" />
              <div className="flex items-center gap-1.5 text-sm font-semibold tabular-nums">
                <span className="text-success">{h2h.wins}W</span>
                <span className="text-danger">{h2h.losses}L</span>
              </div>
            </div>
          ) : (
            <Link
              key={h2h.opponentId}
              href={`/assets/${h2h.opponentId}`}
              className="flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-default transition-colors"
            >
              <img
                src={`/img/${h2h.opponentId}?size=thumbnail`}
                alt=""
                className="h-16 rounded object-contain"
                style={{ aspectRatio: h2h.opponentAspectRatio ?? 1 }}
              />
              <div className="flex items-center gap-1.5 text-sm font-semibold tabular-nums">
                <span className="text-success">{h2h.wins}W</span>
                <span className="text-danger">{h2h.losses}L</span>
              </div>
            </Link>
          ),
        )}
      </div>
    </div>
  );
}
