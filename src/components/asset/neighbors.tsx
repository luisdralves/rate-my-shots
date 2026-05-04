import Link from "next/link";
import type { EloNeighbor } from "@/lib/asset-queries";
import { formatElo } from "@/lib/format";

export function EloNeighbors({ data }: { data: EloNeighbor[] }) {
  if (data.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted uppercase tracking-widest">
        Similar ELO
      </h3>
      <div className="flex gap-3">
        {data.map((n) => (
          <Link
            key={n.id}
            href={`/assets/${n.id}`}
            className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-default transition-colors"
          >
            <img
              src={`/img/${n.id}?size=thumbnail`}
              alt=""
              className="h-16 rounded object-contain"
              style={{ aspectRatio: n.aspectRatio }}
            />
            <span className="text-xs tabular-nums font-semibold">
              {formatElo(n.eloProvisional)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
