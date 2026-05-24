import { Table } from "@heroui/react";
import Link from "next/link";
import { formatElo } from "@/lib/format";
import type { LensStats } from "@/lib/stats";

export function LensTable({ data }: { data: LensStats[] }) {
  if (data.length === 0) {
    return <p className="text-muted text-sm">No lens data yet.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted uppercase tracking-widest">
        Lens Performance
      </h3>
      <Table>
        <Table.ScrollContainer>
          <Table.Content aria-label="Lens stats">
            <Table.Header>
              <Table.Column isRowHeader>Lens</Table.Column>
              <Table.Column>Assets</Table.Column>
              <Table.Column>Avg Elo</Table.Column>
              <Table.Column>Matches</Table.Column>
              <Table.Column>Win %</Table.Column>
              <Table.Column className="text-center">Best Shot</Table.Column>
            </Table.Header>
            <Table.Body>
              {data.map((lens) => (
                <Table.Row key={lens.lensModel}>
                  <Table.Cell className="font-medium text-sm">
                    <Link
                      href={`/lenses/${encodeURIComponent(lens.lensModel)}`}
                      className="hover:underline"
                    >
                      {lens.lensModel}
                    </Link>
                  </Table.Cell>
                  <Table.Cell className="tabular-nums">
                    {lens.assetCount}
                  </Table.Cell>
                  <Table.Cell className="tabular-nums font-bold">
                    {formatElo(lens.avgElo)}
                  </Table.Cell>
                  <Table.Cell className="tabular-nums">
                    {lens.totalMatches}
                  </Table.Cell>
                  <Table.Cell className="tabular-nums">
                    {(lens.winRate * 100).toFixed(1)}%
                  </Table.Cell>
                  <Table.Cell className="flex justify-center">
                    <Link
                      href={`/assets/${lens.bestAssetId}`}
                      className="inline-flex justify-center"
                    >
                      <img
                        src={`/img/${lens.bestAssetId}?size=thumbnail`}
                        alt=""
                        className="h-8 rounded object-contain"
                        style={{ aspectRatio: lens.bestAssetAspectRatio }}
                      />
                    </Link>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </div>
  );
}
