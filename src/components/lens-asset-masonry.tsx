"use client";

import { ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { useState } from "react";
import useSWRInfinite from "swr/infinite";
import { AssetPhotoTile } from "@/components/asset-photo-tile";
import { PhotoMasonry } from "@/components/photo-masonry";
import {
  LENS_ASSETS_PAGE_SIZE,
  type LensAsset,
  type LensAssetSort,
  type SortDirection,
} from "@/lib/lens-types";

const fetcher = (url: string): Promise<LensAsset[]> =>
  fetch(url).then((r) => r.json());

export function LensAssetMasonry({
  lensModel,
  initialData,
}: {
  lensModel: string;
  initialData: LensAsset[];
}) {
  const [sortBy, setSortBy] = useState<LensAssetSort>("elo");
  const [direction, setDirection] = useState<SortDirection>("desc");

  const isInitialSort = sortBy === "elo" && direction === "desc";

  const { data, size, setSize, isValidating } = useSWRInfinite<LensAsset[]>(
    (pageIndex, previousPageData) => {
      if (previousPageData && previousPageData.length < LENS_ASSETS_PAGE_SIZE)
        return null;
      return `/api/lenses/${encodeURIComponent(
        lensModel,
      )}/assets?page=${pageIndex}&sortBy=${sortBy}&direction=${direction}`;
    },
    fetcher,
    {
      // Only seed initial data when sort matches what was server-rendered
      fallbackData: isInitialSort ? [initialData] : undefined,
      revalidateFirstPage: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
    },
  );

  const items = data ? data.flat() : [];
  const lastPage = data?.[data.length - 1];
  const hasMore = lastPage ? lastPage.length === LENS_ASSETS_PAGE_SIZE : false;
  const isLoadingMore =
    isValidating && data !== undefined && typeof data[size - 1] === "undefined";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <ToggleButtonGroup
          aria-label="Sort by"
          selectionMode="single"
          selectedKeys={[sortBy]}
          onSelectionChange={(keys) => {
            const next = [...keys][0] as LensAssetSort | undefined;
            if (next) setSortBy(next);
          }}
        >
          <ToggleButton id="elo">ELO</ToggleButton>
          <ToggleButton id="takenAt">Date taken</ToggleButton>
        </ToggleButtonGroup>

        <ToggleButtonGroup
          aria-label="Direction"
          selectionMode="single"
          selectedKeys={[direction]}
          onSelectionChange={(keys) => {
            const next = [...keys][0] as SortDirection | undefined;
            if (next) setDirection(next);
          }}
        >
          <ToggleButton id="desc">Desc</ToggleButton>
          <ToggleButton id="asc">Asc</ToggleButton>
        </ToggleButtonGroup>
      </div>

      <PhotoMasonry
        key={`${sortBy}-${direction}`}
        items={items}
        renderItem={(asset) => (
          <AssetPhotoTile
            id={asset.id}
            width={asset.width}
            height={asset.height}
            eloProvisional={asset.eloProvisional}
            winsProvisional={asset.winsProvisional}
            matchesProvisional={asset.matchesProvisional}
            focalLength={asset.focalLength}
            fNumber={asset.fNumber}
            exposureTime={asset.exposureTime}
            iso={asset.iso}
          />
        )}
        hasMore={hasMore}
        isLoading={isLoadingMore}
        onLoadMore={() => setSize(size + 1)}
      />
    </div>
  );
}
