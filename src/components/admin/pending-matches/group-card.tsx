"use client";

import type { Selection } from "@heroui/react";
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { TimeAgo } from "@/components/time-ago";
import type { PendingMatchEntry, PendingMatchGroup } from "@/lib/admin-matches";
import { PendingMatchesTable } from "./matches-table";

interface GroupMatchesResponse {
  matches: PendingMatchEntry[];
}

const fetcher = (url: string): Promise<GroupMatchesResponse> =>
  fetch(url).then((r) => r.json());

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      className={`transition-transform ${open ? "rotate-90" : ""}`}
      aria-hidden="true"
    >
      <path
        d="M9 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function GroupCard({
  group,
  onSelectionChange,
}: {
  group: PendingMatchGroup;
  onSelectionChange: (groupId: number, ids: number[]) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<Selection>(new Set());

  const { data, isLoading } = useSWR<GroupMatchesResponse>(
    expanded
      ? `/api/admin/matches/pending/groups/${group.firstMatchId}/matches`
      : null,
    fetcher,
  );

  const matches = data?.matches ?? [];
  const matchIds = useMemo(() => matches.map((m) => m.id), [matches]);

  useEffect(() => {
    const visibleIds = new Set(matchIds);
    const ids =
      selectedKeys === "all"
        ? matchIds
        : [...selectedKeys]
            .map((k) => Number(k))
            .filter((id) => Number.isFinite(id) && visibleIds.has(id));
    onSelectionChange(group.firstMatchId, ids);
  }, [selectedKeys, matchIds, group.firstMatchId, onSelectionChange]);

  function toggle() {
    if (expanded) {
      setSelectedKeys(new Set());
    }
    setExpanded(!expanded);
  }

  return (
    <div className="border border-separator rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={toggle}
        className="w-full flex items-center justify-between gap-4 px-4 py-3 hover:bg-default-hover text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <ChevronIcon open={expanded} />
          <span className="font-mono text-sm truncate">{group.voterIp}</span>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted shrink-0">
          <span className="tabular-nums">
            {group.count} {group.count === 1 ? "match" : "matches"}
          </span>
          <TimeAgo date={group.firstSeenAt} />
        </div>
      </button>

      {expanded && (
        <div className="border-t border-separator">
          {isLoading ? (
            <p className="text-sm text-muted p-4">Loading…</p>
          ) : (
            <PendingMatchesTable
              matches={matches}
              selectedKeys={selectedKeys}
              onSelectionChange={setSelectedKeys}
            />
          )}
        </div>
      )}
    </div>
  );
}
