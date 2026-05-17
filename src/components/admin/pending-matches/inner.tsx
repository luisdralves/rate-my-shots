"use client";

import { Button } from "@heroui/react";
import { useCallback, useMemo, useState } from "react";
import useSWR from "swr";
import type { PendingMatchGroup } from "@/lib/admin-matches";
import { humanizeErrorCode, readErrorCode } from "@/lib/error-messages";
import { GroupCard } from "./group-card";

interface GroupsResponse {
  groups: PendingMatchGroup[];
  totalMatches: number;
}

const fetcher = (url: string): Promise<GroupsResponse> =>
  fetch(url).then((r) => r.json());

export function PendingMatchesInner() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedByGroup, setSelectedByGroup] = useState<Map<number, number[]>>(
    new Map(),
  );

  const { data, isLoading, mutate } = useSWR<GroupsResponse>(
    "/api/admin/matches/pending/groups",
    fetcher,
  );

  const groups = data?.groups ?? [];
  const total = data?.totalMatches ?? 0;

  const allSelectedIds = useMemo(
    () => [...selectedByGroup.values()].flat(),
    [selectedByGroup],
  );
  const selectedCount = allSelectedIds.length;

  const handleGroupSelectionChange = useCallback(
    (groupId: number, ids: number[]) => {
      setSelectedByGroup((prev) => {
        const next = new Map(prev);
        if (ids.length === 0) next.delete(groupId);
        else next.set(groupId, ids);
        return next;
      });
    },
    [],
  );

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
      setSelectedByGroup(new Map());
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
          {total} pending {total === 1 ? "match" : "matches"} in {groups.length}{" "}
          {groups.length === 1 ? "group" : "groups"}
          {selectedCount > 0 && (
            <span className="ml-2">· {selectedCount} selected</span>
          )}
        </p>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="primary"
            onPress={() =>
              action(
                "/api/admin/matches/approve-oldest-group",
                null,
                (j) =>
                  `Approved ${(j as { approvedCount: number }).approvedCount} matches`,
              )
            }
            isDisabled={buttonsDisabled || groups.length === 0}
          >
            Approve oldest group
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
                "/api/admin/matches/reject-oldest-group",
                null,
                (j) =>
                  `Rejected ${(j as { rejectedCount: number }).rejectedCount} matches`,
              )
            }
            isDisabled={buttonsDisabled || groups.length === 0}
          >
            Reject oldest group
          </Button>
          <Button
            variant="secondary"
            onPress={() =>
              action(
                "/api/admin/matches/reject",
                { ids: allSelectedIds },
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

      <p
        className={`text-sm h-5 ${error ? "text-danger" : "text-success"}`}
        aria-live="polite"
      >
        {error ?? message ?? " "}
      </p>

      {groups.length === 0 && !isLoading && (
        <p className="text-sm text-muted">Nothing pending.</p>
      )}

      <div className="flex flex-col gap-2">
        {groups.map((group) => (
          <GroupCard
            key={group.firstMatchId}
            group={group}
            onSelectionChange={handleGroupSelectionChange}
          />
        ))}
      </div>
    </div>
  );
}
