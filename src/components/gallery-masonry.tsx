"use client";

import { useMemo, useState } from "react";
import useSWRInfinite from "swr/infinite";
import { GalleryPhotoModal } from "@/components/gallery-photo-modal";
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
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const { data, size, setSize, isValidating } = useSWRInfinite<ExportResponse>(
    (pageIndex, previous) => {
      if (previous && !previous.hasMore) return null;
      return `/api/export?seed=${seed}&page=${pageIndex}`;
    },
    fetcher,
    { revalidateFirstPage: false, revalidateOnFocus: false },
  );

  const photos = useMemo(() => data?.flatMap((p) => p.photos) ?? [], [data]);
  const hasMore = data?.[data.length - 1]?.hasMore ?? true;

  const indexById = useMemo(() => {
    const map = new Map<string, number>();
    photos.forEach((p, i) => {
      map.set(p.id, i);
    });
    return map;
  }, [photos]);

  return (
    <>
      <PhotoMasonry
        items={photos}
        renderItem={(photo) => (
          <GalleryPhotoTile
            photo={photo}
            onSelect={() => setSelectedIndex(indexById.get(photo.id) ?? 0)}
          />
        )}
        hasMore={hasMore}
        isLoading={isValidating}
        onLoadMore={() => setSize(size + 1)}
      />
      <GalleryPhotoModal
        photos={photos}
        selectedIndex={selectedIndex}
        onClose={() => setSelectedIndex(null)}
        onSelectIndex={setSelectedIndex}
      />
    </>
  );
}
