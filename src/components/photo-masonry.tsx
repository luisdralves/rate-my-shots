"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

const LG_BREAKPOINT = 1024;
const GAP_DESKTOP = 16;
const GAP_MOBILE = 8;

function getColumnCount(width: number) {
  return width >= LG_BREAKPOINT ? 4 : 3;
}

function getGap(width: number) {
  return width >= LG_BREAKPOINT ? GAP_DESKTOP : GAP_MOBILE;
}

export interface MasonryItem {
  id: string;
  width: number;
  height: number;
}

type Column<T extends MasonryItem> = {
  items: T[];
  height: number;
};

type ColumnCache<T extends MasonryItem> = {
  columns: Column<T>[];
  itemCount: number;
};

function assignToColumns<T extends MasonryItem>(
  cache: ColumnCache<T> | null,
  items: T[],
  columnCount: number,
  columnWidth: number,
  gap: number,
): ColumnCache<T> {
  const needsReset = !cache || cache.columns.length !== columnCount;

  if (needsReset || columnWidth <= 0) {
    const columns: Column<T>[] = Array.from({ length: columnCount }, () => ({
      items: [],
      height: 0,
    }));

    if (columnWidth > 0) {
      for (const item of items) {
        if (item.width <= 0 || item.height <= 0) continue;
        const shortest = columns.reduce((min, col) =>
          col.height < min.height ? col : min,
        );
        shortest.items.push(item);
        shortest.height += (item.height / item.width) * columnWidth + gap;
      }
    }

    // If columnWidth was 0 we didn't actually distribute, so report itemCount: 0
    // to ensure the next call (with a real width) re-runs the distribution.
    return { columns, itemCount: columnWidth > 0 ? items.length : 0 };
  }

  if (items.length > cache.itemCount) {
    const columns = cache.columns.map((col) => ({
      ...col,
      items: [...col.items],
    }));

    for (const item of items.slice(cache.itemCount)) {
      if (item.width <= 0 || item.height <= 0) continue;
      const shortest = columns.reduce((min, col) =>
        col.height < min.height ? col : min,
      );
      shortest.items.push(item);
      shortest.height += (item.height / item.width) * columnWidth + gap;
    }

    return { columns, itemCount: items.length };
  }

  return cache;
}

interface PhotoMasonryProps<T extends MasonryItem> {
  items: T[];
  renderItem: (item: T) => ReactNode;
  /** Called when the user has scrolled near the bottom and more items should be loaded. */
  onLoadMore?: () => void;
  /** Whether more items are available to load. */
  hasMore?: boolean;
  /** Whether a load is currently in progress (prevents duplicate triggers). */
  isLoading?: boolean;
}

export function PhotoMasonry<T extends MasonryItem>({
  items,
  renderItem,
  onLoadMore,
  hasMore = false,
  isLoading = false,
}: PhotoMasonryProps<T>) {
  const gridRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [columnCount, setColumnCount] = useState(4);
  const [columnWidth, setColumnWidth] = useState(0);
  const [gap, setGap] = useState(GAP_DESKTOP);
  const cacheRef = useRef<ColumnCache<T> | null>(null);

  const columns = useMemo(() => {
    const result = assignToColumns(
      cacheRef.current,
      items,
      columnCount,
      columnWidth,
      gap,
    );
    cacheRef.current = result;
    return result.columns;
  }, [items, columnCount, columnWidth, gap]);

  useEffect(() => {
    if (!gridRef.current) return;

    const measure = () => {
      if (!gridRef.current) return;
      const count = getColumnCount(window.innerWidth);
      const g = getGap(window.innerWidth);
      setColumnCount(count);
      setGap(g);
      const gridWidth = gridRef.current.offsetWidth;
      const width = (gridWidth - (count - 1) * g) / count;
      setColumnWidth(width);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(gridRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!loadMoreRef.current || !onLoadMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoading) {
          onLoadMore();
        }
      },
      { rootMargin: "100%" },
    );

    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasMore, isLoading, onLoadMore]);

  return (
    <div
      ref={gridRef}
      className="grid grid-cols-3 lg:grid-cols-4"
      style={{ gap }}
    >
      {columns.map((column, colIdx) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: column indices are stable
          key={colIdx}
          className="flex flex-col"
          style={{ gap }}
        >
          {column.items.map((item) => (
            <div key={item.id}>{renderItem(item)}</div>
          ))}
        </div>
      ))}
      <div ref={loadMoreRef} className="col-span-full h-1" />
    </div>
  );
}
