import Link from "next/link";
import { notFound } from "next/navigation";
import { LensAssetMasonry } from "@/components/lens-asset-masonry";
import { formatElo } from "@/lib/format";
import {
  getLensAssets,
  getLensBySlug,
  getLensDetail,
  getLensPortrait,
} from "@/lib/lens-queries";

export const revalidate = 60;

export default async function LensPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const lens = await getLensBySlug(slug);
  if (!lens) notFound();

  const [detail, firstPage, portrait] = await Promise.all([
    getLensDetail(lens.id),
    getLensAssets(lens.id),
    getLensPortrait(lens.id),
  ]);

  if (!detail) notFound();

  return (
    <div className="flex flex-col flex-1 max-w-7xl mx-auto w-full px-4 py-8 gap-10">
      <header className="flex flex-col gap-2">
        <Link
          href="/lenses"
          className="text-sm text-muted hover:text-foreground"
        >
          ← All lenses
        </Link>
        <h1 className="text-3xl font-bold">{detail.displayName}</h1>
      </header>

      <div className="flex flex-col md:flex-row gap-8 items-start">
        {portrait && (
          <div className="flex flex-col gap-2">
            <img
              src={`/img/${portrait.assetId}?size=thumbnail`}
              alt={`Portrait of ${detail.displayName}`}
              className="max-h-96 rounded-lg object-contain"
              style={{ aspectRatio: portrait.aspectRatio }}
            />
            {portrait.takenWithLens && (
              <span className="text-xs text-muted">
                Photographed with{" "}
                {portrait.takenWithLens.slug ? (
                  <Link
                    href={`/lenses/${portrait.takenWithLens.slug}`}
                    className="hover:underline"
                  >
                    {portrait.takenWithLens.displayName}
                  </Link>
                ) : (
                  portrait.takenWithLens.displayName
                )}
              </span>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-6">
          <div className="flex flex-col">
            <span className="text-3xl font-bold tabular-nums">
              {formatElo(detail.avgElo)}
            </span>
            <span className="text-xs text-muted uppercase tracking-widest">
              Avg Elo
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-3xl font-bold tabular-nums">
              {detail.assetCount}
            </span>
            <span className="text-xs text-muted uppercase tracking-widest">
              {detail.assetCount === 1 ? "Asset" : "Assets"}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-3xl font-bold tabular-nums">
              {detail.totalMatches}
            </span>
            <span className="text-xs text-muted uppercase tracking-widest">
              Matches
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-3xl font-bold tabular-nums">
              {(detail.winRate * 100).toFixed(1)}%
            </span>
            <span className="text-xs text-muted uppercase tracking-widest">
              Win rate
            </span>
          </div>
        </div>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold text-muted uppercase tracking-widest">
          All assets
        </h2>
        <LensAssetMasonry slug={lens.slug} initialData={firstPage} />
      </section>
    </div>
  );
}
