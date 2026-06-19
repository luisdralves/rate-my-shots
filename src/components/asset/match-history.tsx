"use client";

import { Button, Table } from "@heroui/react";
import Link from "next/link";
import useSWRInfinite from "swr/infinite";
import { TimeAgo } from "@/components/time-ago";
import type { AssetMatchEntry } from "@/lib/asset-queries";
import { formatElo } from "@/lib/format";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function AssetMatchHistory({
  assetId,
  initialData,
}: {
  assetId: string;
  initialData: AssetMatchEntry[];
}) {
  const { data, size, setSize, isValidating } = useSWRInfinite(
    (index) => `/api/assets/${assetId}/matches?page=${index}`,
    fetcher,
    { fallbackData: [initialData], revalidateFirstPage: false },
  );

  const allMatches: AssetMatchEntry[] = data ? data.flat() : [];
  const hasMore = data ? data[data.length - 1]?.length === 20 : false;
  const isLoadingMore =
    isValidating && data && typeof data[size - 1] === "undefined";

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-semibold text-muted uppercase tracking-widest">
        Match History
      </h3>
      <Table>
        <Table.ScrollContainer>
          <Table.Content aria-label="Match history">
            <Table.Header>
              <Table.Column isRowHeader>Result</Table.Column>
              <Table.Column className="text-center">Opponent</Table.Column>
              <Table.Column>Elo</Table.Column>
              <Table.Column>Delta</Table.Column>
              <Table.Column>When</Table.Column>
            </Table.Header>
            <Table.Body>
              {allMatches.map((match) => (
                <Table.Row key={match.id}>
                  <Table.Cell>
                    <span
                      className={`text-sm font-bold ${match.won ? "text-success" : "text-danger"}`}
                    >
                      {match.won ? "W" : "L"}
                    </span>
                  </Table.Cell>
                  <Table.Cell className="flex justify-center">
                    {match.opponentId ? (
                      <Link
                        href={`/assets/${match.opponentId}`}
                        className="inline-flex justify-center"
                      >
                        <img
                          src={`/img/${match.opponentId}?size=thumbnail`}
                          alt=""
                          className="h-8 rounded object-contain"
                          style={{
                            aspectRatio: match.opponentAspectRatio ?? 1,
                          }}
                        />
                      </Link>
                    ) : (
                      <div className="h-8 aspect-square rounded bg-default" />
                    )}
                  </Table.Cell>
                  <Table.Cell className="tabular-nums text-xs">
                    {formatElo(match.assetEloBefore)} →{" "}
                    {formatElo(match.assetEloAfter)}
                  </Table.Cell>
                  <Table.Cell>
                    <span
                      className={`tabular-nums text-xs font-semibold ${match.won ? "text-success" : "text-danger"}`}
                    >
                      {match.won ? "+" : ""}
                      {match.eloDelta.toFixed(1)}
                    </span>
                  </Table.Cell>
                  <Table.Cell>
                    <TimeAgo date={match.createdAt} />
                  </Table.Cell>
                </Table.Row>
              ))}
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
