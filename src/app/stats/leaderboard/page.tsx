import { LeaderboardTable } from "@/components/stats/leaderboard-table";
import { Podium } from "@/components/stats/podium";
import { getLeaderboard } from "@/lib/stats";

export const revalidate = 60;

export default async function LeaderboardPage() {
  const leaderboard = await getLeaderboard();

  return (
    <div className="flex flex-col flex-1 max-w-7xl mx-auto w-full px-4 py-8 gap-8">
      <h1 className="text-3xl font-bold">Leaderboard</h1>
      <Podium data={leaderboard} />
      <LeaderboardTable initialData={leaderboard} />
    </div>
  );
}
