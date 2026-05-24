"use client";

import { Button, Input, Label, TextField } from "@heroui/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { humanizeErrorCode, readErrorCode } from "@/lib/error-messages";

interface LensPortraitItem {
  slug: string;
  displayName: string;
  assetCount: number;
  portrait: {
    assetId: string;
    aspectRatio: number;
    takenWithLens: { displayName: string; slug: string | null } | null;
  } | null;
}

interface LensPortraitsResponse {
  items: LensPortraitItem[];
}

const fetcher = (url: string): Promise<LensPortraitsResponse> =>
  fetch(url).then((r) => r.json());

export function LensPortraits() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  return <LensPortraitsInner />;
}

function LensPortraitsInner() {
  const { data, isLoading, mutate } = useSWR<LensPortraitsResponse>(
    "/api/admin/lens-portraits",
    fetcher,
  );

  const items = data?.items ?? [];

  if (isLoading) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  if (items.length === 0) {
    return <p className="text-sm text-muted">No lenses synced yet.</p>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {items.map((item) => (
        <LensPortraitCard
          key={item.slug}
          item={item}
          onChange={() => mutate()}
        />
      ))}
    </div>
  );
}

function LensPortraitCard({
  item,
  onChange,
}: {
  item: LensPortraitItem;
  onChange: () => void;
}) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function set() {
    if (!input.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/lens-portraits/${item.slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetId: input.trim() }),
      });
      if (!res.ok) {
        throw new Error(humanizeErrorCode(await readErrorCode(res)));
      }
      setInput("");
      onChange();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : humanizeErrorCode("internal_error"),
      );
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/lens-portraits/${item.slug}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error(humanizeErrorCode(await readErrorCode(res)));
      }
      onChange();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : humanizeErrorCode("internal_error"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 p-4 rounded-lg bg-surface border border-separator">
      <div className="flex items-start gap-3">
        {item.portrait ? (
          <img
            src={`/img/${item.portrait.assetId}?size=thumbnail`}
            alt=""
            className="h-20 rounded object-contain shrink-0"
            style={{ aspectRatio: item.portrait.aspectRatio }}
          />
        ) : (
          <div className="h-20 w-20 rounded bg-default shrink-0 flex items-center justify-center">
            <span className="text-[10px] text-muted text-center px-2">
              No portrait
            </span>
          </div>
        )}
        <div className="flex flex-col flex-1 min-w-0 gap-1">
          <h3
            className="text-sm font-semibold truncate"
            title={item.displayName}
          >
            {item.displayName}
          </h3>
          <span className="text-xs text-muted">
            {item.assetCount} {item.assetCount === 1 ? "asset" : "assets"}
          </span>
          {item.portrait?.takenWithLens && (
            <span className="text-xs text-muted">
              Taken with{" "}
              {item.portrait.takenWithLens.slug ? (
                <Link
                  href={`/lenses/${item.portrait.takenWithLens.slug}`}
                  className="hover:underline"
                >
                  {item.portrait.takenWithLens.displayName}
                </Link>
              ) : (
                item.portrait.takenWithLens.displayName
              )}
            </span>
          )}
          {item.portrait && (
            <span className="font-mono text-[10px] text-muted truncate">
              {item.portrait.assetId}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-end gap-2">
        <TextField
          name="assetId"
          onChange={setInput}
          className="flex-1"
          isDisabled={busy}
        >
          <Label className="text-xs">Immich asset ID</Label>
          <Input
            placeholder="00000000-0000-0000-0000-000000000000"
            value={input}
          />
        </TextField>
        <Button
          variant="primary"
          size="sm"
          onPress={set}
          isDisabled={busy || !input.trim()}
        >
          {item.portrait ? "Replace" : "Set"}
        </Button>
        {item.portrait && (
          <Button
            variant="secondary"
            size="sm"
            onPress={clear}
            isDisabled={busy}
          >
            Clear
          </Button>
        )}
      </div>

      <p
        className={`text-xs h-4 ${error ? "text-danger" : "text-muted"}`}
        aria-live="polite"
      >
        {error ?? " "}
      </p>
    </div>
  );
}
