import Link from "next/link";
import { formatElo } from "@/lib/format";
import type { LeaderboardEntry } from "@/lib/stats";

const PLACES = [
  {
    rank: 2,
    label: "2nd",
    height: "h-32",
    order: "order-1",
    bg: "bg-zinc-400",
    border: "border-zinc-600",
    text: "text-zinc-700",
  },
  {
    rank: 1,
    label: "1st",
    height: "h-44",
    order: "order-2",
    bg: "bg-yellow-400",
    border: "border-yellow-600",
    text: "text-yellow-700",
  },
  {
    rank: 3,
    label: "3rd",
    height: "h-24",
    order: "order-3",
    bg: "bg-amber-600",
    border: "border-amber-800",
    text: "text-amber-900",
  },
] as const;

export function Podium({ data }: { data: LeaderboardEntry[] }) {
  if (data.length < 3) return null;

  const top3 = [data[0], data[1], data[2]];

  return (
    <div className="flex items-end justify-center gap-4 md:gap-8 py-8">
      {PLACES.map((place) => {
        const entry = top3[place.rank - 1];
        return (
          <div
            key={place.rank}
            className={`flex flex-col items-center gap-2 flex-1 max-w-xs ${place.order}`}
          >
            <Link
              href={`/assets/${entry.id}`}
              className="flex flex-col items-center gap-2 hover:opacity-90 transition-opacity"
            >
              <img
                src={entry.thumbnailUrl}
                alt=""
                className="max-h-48 rounded-lg object-contain"
                style={{ aspectRatio: entry.aspectRatio }}
              />
              <span className="text-xl font-bold tabular-nums">
                {formatElo(entry.eloProvisional)}
              </span>
            </Link>
            <div
              className={`flex items-end justify-center w-full ${place.height} ${place.bg} border-x-4 border-t-4 ${place.border} rounded-t-lg`}
            >
              <span
                className={`text-3xl font-extrabold ${place.text} pb-2 tracking-tight`}
              >
                {place.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
