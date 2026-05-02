"use client";

import { useMemo } from "react";
import useSWRInfinite from "swr/infinite";
import { GalleryPhotoTile } from "@/components/gallery-photo-tile";
import { PhotoMasonry } from "@/components/photo-masonry";
import type { ExportPhoto } from "@/lib/export-queries";

interface ExportResponse {
  photos: ExportPhoto[];
  hasMore: boolean;
}

const fetcher = (url: string): Promise<ExportResponse> =>
  fetch(url).then((r) => r.json());

export function GalleryMasonry() {
  const seed = useMemo(() => Math.random().toString(36).slice(2), []);

  const { data, size, setSize, isValidating } = useSWRInfinite<ExportResponse>(
    (pageIndex, previous) => {
      if (previous && !previous.hasMore) return null;
      return `/api/export?seed=${seed}&page=${pageIndex}`;
    },
    fetcher,
    { revalidateFirstPage: false, revalidateOnFocus: false },
  );

  const photos = data?.flatMap((p) => p.photos) ?? [];
  const hasMore = data?.[data.length - 1]?.hasMore ?? true;

  return (
    <PhotoMasonry
      items={photos}
      renderItem={(photo) => <GalleryPhotoTile photo={photo} />}
      hasMore={hasMore}
      isLoading={isValidating}
      onLoadMore={() => setSize(size + 1)}
    />
  );
}
