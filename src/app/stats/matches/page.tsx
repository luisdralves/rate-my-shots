import { MatchesTable } from "@/components/stats/matches-table";
import { getRecentMatches } from "@/lib/stats";

export const revalidate = 60;

export default async function MatchesPage() {
  const matches = await getRecentMatches();

  return (
    <div className="flex flex-col flex-1 max-w-7xl mx-auto w-full px-4 py-8 gap-8">
      <h1 className="text-3xl font-bold">Matches</h1>
      <MatchesTable initialData={matches} />
    </div>
  );
}
