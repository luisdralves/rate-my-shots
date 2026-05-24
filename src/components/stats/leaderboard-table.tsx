"use client";

import { Button, type SortDescriptor, Table } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import Link from "next/link";
import { useState } from "react";
import useSWRInfinite from "swr/infinite";
import {
  formatElo,
  formatExposureTime,
  formatFNumber,
  formatFocalLength,
} from "@/lib/format";
import type { LeaderboardEntry } from "@/lib/stats";

function SortHeader({
  children,
  sortDirection,
}: {
  children: React.ReactNode;
  sortDirection?: "ascending" | "descending";
}) {
  return (
    <span className="flex items-center gap-1">
      {children}
      {sortDirection && (
        <span className={sortDirection === "descending" ? "rotate-180" : ""}>
          ↑
        </span>
      )}
    </span>
  );
}

function LeaderboardRows({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <>
      {entries.map((entry, i) => (
        <Table.Row key={entry.id}>
          <Table.Cell className="tabular-nums">{i + 1}</Table.Cell>
          <Table.Cell className="flex justify-center">
            <Link href={`/assets/${entry.id}`}>
              <img
                src={entry.thumbnailUrl}
                alt=""
                className="h-8 rounded object-contain"
                style={{ aspectRatio: entry.aspectRatio }}
              />
            </Link>
          </Table.Cell>
          <Table.Cell className="font-bold tabular-nums">
            {formatElo(entry.eloProvisional)}
          </Table.Cell>
          <Table.Cell className="tabular-nums text-success">
            {entry.winsProvisional}
          </Table.Cell>
          <Table.Cell className="tabular-nums text-danger">
            {entry.lossesProvisional}
          </Table.Cell>
          <Table.Cell className="tabular-nums">
            {entry.matchesProvisional}
          </Table.Cell>
          <Table.Cell className="tabular-nums">
            {(entry.winRate * 100).toFixed(1)}%
          </Table.Cell>
          <Table.Cell className="text-xs text-muted">
            {entry.lensDisplayName && entry.lensSlug ? (
              <Link
                href={`/lenses/${entry.lensSlug}`}
                className="hover:underline"
              >
                {entry.lensDisplayName}
              </Link>
            ) : (
              "—"
            )}
          </Table.Cell>
          <Table.Cell className="tabular-nums text-xs">
            {formatFocalLength(entry.focalLength)}
          </Table.Cell>
          <Table.Cell className="tabular-nums text-xs">
            {formatFNumber(entry.fNumber)}
          </Table.Cell>
          <Table.Cell className="tabular-nums text-xs">
            {formatExposureTime(entry.exposureTime)}
          </Table.Cell>
          <Table.Cell className="tabular-nums text-xs">
            {entry.iso || "—"}
          </Table.Cell>
        </Table.Row>
      ))}
    </>
  );
}

function LeaderboardHeader() {
  return (
    <Table.Header>
      <Table.Column isRowHeader id="rank" className="w-0">
        #
      </Table.Column>
      <Table.Column id="asset" className="text-center">
        Asset
      </Table.Column>
      <Table.Column allowsSorting id="elo">
        {({ sortDirection }) => (
          <SortHeader sortDirection={sortDirection}>Elo</SortHeader>
        )}
      </Table.Column>
      <Table.Column allowsSorting id="wins">
        {({ sortDirection }) => (
          <SortHeader sortDirection={sortDirection}>W</SortHeader>
        )}
      </Table.Column>
      <Table.Column allowsSorting id="losses">
        {({ sortDirection }) => (
          <SortHeader sortDirection={sortDirection}>L</SortHeader>
        )}
      </Table.Column>
      <Table.Column allowsSorting id="played">
        {({ sortDirection }) => (
          <SortHeader sortDirection={sortDirection}>P</SortHeader>
        )}
      </Table.Column>
      <Table.Column allowsSorting id="winRate">
        {({ sortDirection }) => (
          <SortHeader sortDirection={sortDirection}>Win %</SortHeader>
        )}
      </Table.Column>
      <Table.Column id="lens">Lens</Table.Column>
      <Table.Column allowsSorting id="focal">
        {({ sortDirection }) => (
          <SortHeader sortDirection={sortDirection}>FL</SortHeader>
        )}
      </Table.Column>
      <Table.Column allowsSorting id="aperture">
        {({ sortDirection }) => (
          <SortHeader sortDirection={sortDirection}>f/</SortHeader>
        )}
      </Table.Column>
      <Table.Column allowsSorting id="shutter">
        {({ sortDirection }) => (
          <SortHeader sortDirection={sortDirection}>Shutter</SortHeader>
        )}
      </Table.Column>
      <Table.Column allowsSorting id="iso">
        {({ sortDirection }) => (
          <SortHeader sortDirection={sortDirection}>ISO</SortHeader>
        )}
      </Table.Column>
    </Table.Header>
  );
}

export function LeaderboardPreview({
  data,
  pageSize = 12,
}: {
  data: LeaderboardEntry[];
  pageSize?: number;
}) {
  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: "elo",
    direction: "descending",
  });

  const fetcher = (url: string) => fetch(url).then((r) => r.json());

  const { data: fetched } = useSWRInfinite(
    (index) =>
      `/api/stats/leaderboard?page=${index}&sortBy=${sortDescriptor.column}&direction=${sortDescriptor.direction}&limit=${pageSize}`,
    fetcher,
    {
      fallbackData: [data],
      revalidateFirstPage: false,
      keepPreviousData: true,
    },
  );

  const entries: LeaderboardEntry[] = fetched ? fetched[0] : data;

  function handleSortChange(descriptor: SortDescriptor) {
    setSortDescriptor(descriptor);
  }

  return (
    <div className="flex flex-col gap-4">
      <Table>
        <Table.ScrollContainer>
          <Table.Content
            aria-label="Leaderboard"
            className="min-w-[900px]"
            sortDescriptor={sortDescriptor}
            onSortChange={handleSortChange}
          >
            <LeaderboardHeader />
            <Table.Body>
              <LeaderboardRows entries={entries} />
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
      <div className="flex justify-center">
        <Link
          href="/stats/leaderboard"
          className={buttonVariants({ variant: "secondary" })}
        >
          See more
        </Link>
      </div>
    </div>
  );
}

export function LeaderboardTable({
  initialData,
}: {
  initialData: LeaderboardEntry[];
}) {
  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: "elo",
    direction: "descending",
  });

  const fetcher = (url: string) => fetch(url).then((r) => r.json());

  const { data, size, setSize, isValidating } = useSWRInfinite(
    (index) =>
      `/api/stats/leaderboard?page=${index}&sortBy=${sortDescriptor.column}&direction=${sortDescriptor.direction}`,
    fetcher,
    {
      fallbackData: [initialData],
      revalidateFirstPage: false,
      keepPreviousData: true,
    },
  );

  const allEntries: LeaderboardEntry[] = data ? data.flat() : [];
  const hasMore = data ? data[data.length - 1]?.length === 20 : false;
  const isLoadingMore =
    isValidating && data && typeof data[size - 1] === "undefined";

  function handleSortChange(descriptor: SortDescriptor) {
    setSortDescriptor(descriptor);
    setSize(1);
  }

  return (
    <div className="flex flex-col gap-4">
      <Table>
        <Table.ScrollContainer>
          <Table.Content
            aria-label="Leaderboard"
            className="min-w-[900px]"
            sortDescriptor={sortDescriptor}
            onSortChange={handleSortChange}
          >
            <LeaderboardHeader />
            <Table.Body>
              <LeaderboardRows entries={allEntries} />
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
      {hasMore && (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            onPress={() => setSize(size + 1)}
            isDisabled={isLoadingMore}
          >
            {isLoadingMore ? "Loading..." : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
}
