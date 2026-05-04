"use client";

import { Button, Checkbox, type Selection, Table } from "@heroui/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { TimeAgo } from "@/components/time-ago";
import type { PendingMatchEntry } from "@/lib/admin-matches";
import { humanizeErrorCode, readErrorCode } from "@/lib/error-messages";
import { formatElo } from "@/lib/format";

interface PendingResponse {
  matches: PendingMatchEntry[];
  count: number;
}

const fetcher = (url: string): Promise<PendingResponse> =>
  fetch(url).then((r) => r.json());

export function PendingMatches() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  return <PendingMatchesInner />;
}

function PendingMatchesInner() {
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Selection>(new Set());

  const { data, isLoading, mutate } = useSWR<PendingResponse>(
    `/api/admin/matches/pending?page=${page}`,
    fetcher,
  );

  const matches = data?.matches ?? [];
  const total = data?.count ?? 0;
  const isFirstPage = page === 0;

  // biome-ignore lint/correctness/useExhaustiveDependencies: page is the trigger
  useEffect(() => {
    setSelectedKeys(new Set());
  }, [page]);

  function resolveSelectedIds(): number[] {
    if (selectedKeys === "all") return matches.map((m) => m.id);
    return [...selectedKeys].map((k) => Number(k)).filter(Number.isFinite);
  }

  const selectedCount =
    selectedKeys === "all" ? matches.length : selectedKeys.size;

  async function action(
    url: string,
    body: object | null,
    successMessage: (json: unknown) => string,
  ) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        ...(body && {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      });
      if (!res.ok) {
        throw new Error(humanizeErrorCode(await readErrorCode(res)));
      }
      const json = await res.json();
      setMessage(successMessage(json));
      setSelectedKeys(new Set());
      await mutate();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : humanizeErrorCode("internal_error"),
      );
    } finally {
      setBusy(false);
    }
  }

  const buttonsDisabled = busy || isLoading;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <p className="text-sm text-muted">
          {total} pending {total === 1 ? "match" : "matches"}
          {selectedCount > 0 && (
            <span className="ml-2">· {selectedCount} selected</span>
          )}
        </p>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="primary"
            onPress={() =>
              action("/api/admin/matches/approve-next", null, (j) =>
                (j as { approvedId: number | null }).approvedId !== null
                  ? "Approved 1 match"
                  : "Nothing to approve",
              )
            }
            isDisabled={buttonsDisabled || total === 0 || !isFirstPage}
          >
            Approve next
          </Button>
          <Button
            variant="secondary"
            onPress={() =>
              action(
                "/api/admin/matches/approve-all",
                null,
                (j) =>
                  `Approved ${(j as { approvedCount: number }).approvedCount} matches`,
              )
            }
            isDisabled={buttonsDisabled || total === 0}
          >
            Approve all
          </Button>
          <Button
            variant="secondary"
            onPress={() =>
              action(
                "/api/admin/matches/reject",
                { ids: resolveSelectedIds() },
                (j) =>
                  `Rejected ${(j as { rejectedCount: number }).rejectedCount} matches`,
              )
            }
            isDisabled={buttonsDisabled || selectedCount === 0}
          >
            Reject selected
          </Button>
        </div>
      </div>

      {!isFirstPage && (
        <p className="text-xs text-muted">
          Approve buttons are only available on page 1 to keep verification
          chronological.
        </p>
      )}

      <p
        className={`text-sm h-5 ${error ? "text-danger" : "text-success"}`}
        aria-live="polite"
      >
        {error ?? message ?? " "}
      </p>

      <Table>
        <Table.ScrollContainer>
          <Table.Content
            aria-label="Pending matches"
            selectionMode="multiple"
            selectedKeys={selectedKeys}
            onSelectionChange={setSelectedKeys}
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
              <Table.Column>IP</Table.Column>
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
                    <Table.Cell className="font-mono text-xs text-muted">
                      {m.voterIp}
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

      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          size="sm"
          onPress={() => setPage((p) => Math.max(0, p - 1))}
          isDisabled={buttonsDisabled || isFirstPage}
        >
          Previous
        </Button>
        <span className="text-xs text-muted">Page {page + 1}</span>
        <Button
          variant="secondary"
          size="sm"
          onPress={() => setPage((p) => p + 1)}
          isDisabled={buttonsDisabled || matches.length < 20}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
