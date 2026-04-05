import { ControversialList } from "@/components/stats/controversial-list";
import { EloHistogram } from "@/components/stats/elo-histogram";
import { LeaderboardPreview } from "@/components/stats/leaderboard-table";
import { LensTable } from "@/components/stats/lens-table";
import { MatchesPreview } from "@/components/stats/matches-table";
import { UpsetsList } from "@/components/stats/upsets-list";
import {
  getBiggestUpsets,
  getEloDistribution,
  getLeaderboard,
  getLensStats,
  getMostControversial,
  getRecentMatches,
} from "@/lib/stats";

export const revalidate = 60;

export default async function StatsPage() {
  const lensPromise = getLensStats();
  const matchesPromise = lensPromise.then((lens) =>
    getRecentMatches(0, lens.length + 11),
  );

  const [leaderboard, upsets, controversial, distribution, lensStats, matches] =
    await Promise.all([
      getLeaderboard(0, "elo", "descending", 12),
      getBiggestUpsets(6),
      getMostControversial(),
      getEloDistribution(),
      lensPromise,
      matchesPromise,
    ]);

  return (
    <div className="flex flex-col flex-1 max-w-7xl mx-auto w-full px-4 py-8 gap-12">
      <h1 className="text-3xl font-bold">Stats</h1>

      <LeaderboardPreview data={leaderboard} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <MatchesPreview data={matches} />
        <div className="flex flex-col gap-12">
          <UpsetsList data={upsets} />
          <LensTable data={lensStats} />
        </div>
      </div>

      <EloHistogram data={distribution} />

      <ControversialList data={controversial} />
    </div>
  );
}
