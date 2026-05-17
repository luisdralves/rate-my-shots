"use client";

import { Checkbox, type Selection, Table } from "@heroui/react";
import Link from "next/link";
import { TimeAgo } from "@/components/time-ago";
import type { PendingMatchEntry } from "@/lib/admin-matches";
import { formatElo } from "@/lib/format";

export function PendingMatchesTable({
  matches,
  selectedKeys,
  onSelectionChange,
}: {
  matches: PendingMatchEntry[];
  selectedKeys: Selection;
  onSelectionChange: (keys: Selection) => void;
}) {
  return (
    <Table>
      <Table.ScrollContainer>
        <Table.Content
          aria-label="Pending matches"
          selectionMode="multiple"
          selectedKeys={selectedKeys}
          onSelectionChange={onSelectionChange}
        >
          <Table.Header>
            <Table.Column className="pr-0">
              <Checkbox aria-label="Select all" slot="selection">
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
              </Checkbox>
            </Table.Column>
            <Table.Column isRowHeader className="text-center">
              Left
            </Table.Column>
            <Table.Column className="text-center tabular-nums">
              ELO
            </Table.Column>
            <Table.Column className="text-center">±</Table.Column>
            <Table.Column className="text-center tabular-nums">
              ELO
            </Table.Column>
            <Table.Column className="text-center">Right</Table.Column>
            <Table.Column>When</Table.Column>
          </Table.Header>
          <Table.Body>
            {matches.map((m) => {
              const winningSide = m.winnerId === m.leftId ? "left" : "right";
              const leftEloAfter =
                winningSide === "left" ? m.winnerEloAfter : m.loserEloAfter;
              const rightEloAfter =
                winningSide === "right" ? m.winnerEloAfter : m.loserEloAfter;
              return (
                <Table.Row key={m.id} id={m.id}>
                  <Table.Cell className="pr-0">
                    <Checkbox
                      aria-label={`Select match ${m.id}`}
                      slot="selection"
                      variant="secondary"
                    >
                      <Checkbox.Control>
                        <Checkbox.Indicator />
                      </Checkbox.Control>
                    </Checkbox>
                  </Table.Cell>
                  <Table.Cell className="text-center">
                    <Link
                      href={`/assets/${m.leftId}`}
                      className="inline-flex justify-center"
                    >
                      <img
                        src={`/img/${m.leftId}?size=thumbnail`}
                        alt=""
                        className="h-8 rounded object-contain"
                        style={{ aspectRatio: m.leftAspectRatio }}
                      />
                    </Link>
                  </Table.Cell>
                  <Table.Cell
                    className={`text-center text-xs tabular-nums font-semibold ${winningSide === "left" ? "text-success" : "text-danger"}`}
                  >
                    {formatElo(leftEloAfter)}
                  </Table.Cell>
                  <Table.Cell className="text-center tabular-nums text-sm text-muted">
                    ±{m.eloDelta.toFixed(1)}
                  </Table.Cell>
                  <Table.Cell
                    className={`text-center text-xs tabular-nums font-semibold ${winningSide === "right" ? "text-success" : "text-danger"}`}
                  >
                    {formatElo(rightEloAfter)}
                  </Table.Cell>
                  <Table.Cell className="text-center">
                    <Link
                      href={`/assets/${m.rightId}`}
                      className="inline-flex justify-center"
                    >
                      <img
                        src={`/img/${m.rightId}?size=thumbnail`}
                        alt=""
                        className="h-8 rounded object-contain"
                        style={{ aspectRatio: m.rightAspectRatio }}
                      />
                    </Link>
                  </Table.Cell>
                  <Table.Cell>
                    <TimeAgo date={m.createdAt} />
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
