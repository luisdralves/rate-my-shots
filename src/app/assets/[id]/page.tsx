import { notFound } from "next/navigation";
import { EloChart } from "@/components/asset/elo-chart";
import { HeadToHead } from "@/components/asset/head-to-head";
import { AssetMatchHistory } from "@/components/asset/match-history";
import { EloNeighbors } from "@/components/asset/neighbors";
import { StatsBlock } from "@/components/asset/stats-block";
import {
  getAssetById,
  getAssetEloHistory,
  getAssetMatchHistory,
  getEloNeighbors,
  getHeadToHead,
  getWinTrend,
} from "@/lib/asset-queries";

export const revalidate = 60;

export default async function AssetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const asset = await getAssetById(id);
  if (!asset) notFound();

  const [eloHistory, matchHistory, h2h, neighbors, winTrend] =
    await Promise.all([
      getAssetEloHistory(id),
      getAssetMatchHistory(id, 0),
      getHeadToHead(id),
      getEloNeighbors(id, asset.eloProvisional),
      getWinTrend(id),
    ]);

  const isHorizontal = asset.aspectRatio >= 1;

  const statsProps = {
    eloProvisional: asset.eloProvisional,
    winsProvisional: asset.winsProvisional,
    matchesProvisional: asset.matchesProvisional,
    lensSlug: asset.lensSlug,
    lensDisplayName: asset.lensDisplayName,
    focalLength: asset.focalLength,
    fNumber: asset.fNumber,
    exposureTime: asset.exposureTime,
    iso: asset.iso,
    winTrend,
  };

  return (
    <div className="relative flex flex-col flex-1">
      {/* Blurred background */}
      <div className="absolute inset-0 overflow-hidden -z-10">
        <img
          src={`/img/${asset.id}?size=thumbnail`}
          alt=""
          className="w-full h-full object-cover blur-3xl opacity-20 scale-110"
        />
      </div>

      <div className="flex flex-col flex-1 max-w-7xl mx-auto w-full px-4 py-8 gap-10">
        {/* Hero: image + stats */}
        {isHorizontal ? (
          <div className="flex flex-col gap-8">
            <img
              src={`/img/${asset.id}?size=fullsize`}
              alt=""
              className="w-full rounded-lg object-contain"
              style={{ aspectRatio: asset.aspectRatio }}
            />
            <StatsBlock {...statsProps} layout="horizontal" />
          </div>
        ) : (
          <div className="flex flex-col md:flex-row gap-8 items-center md:items-start">
            <img
              src={`/img/${asset.id}?size=fullsize`}
              alt=""
              className="max-h-[32rem] rounded-lg object-contain"
              style={{ aspectRatio: asset.aspectRatio }}
            />
            <StatsBlock {...statsProps} layout="vertical" />
          </div>
        )}

        {/* Elo Chart */}
        <EloChart data={eloHistory} />

        {/* Head to Head */}
        <HeadToHead data={h2h} />

        {/* Match History */}
        <AssetMatchHistory assetId={id} initialData={matchHistory} />

        {/* Neighbors */}
        <EloNeighbors data={neighbors} />
      </div>
    </div>
  );
}
