"use client";

import { Button } from "@heroui/react";
import { useState } from "react";
import { humanizeErrorCode, readErrorCode } from "@/lib/error-messages";

interface ImmichSyncResult {
  inserted: number;
  updated: number;
  deactivated: number;
  total: number;
}

interface StarPreview {
  total: number;
  buckets: Record<1 | 2 | 3 | 4 | 5, number>;
}

interface ApplyResult {
  total: number;
  succeeded: number;
  failed: number;
  errors: Array<{ assetId: string; error: string }>;
}

export function SyncControls() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <ImmichResyncCard />
      <StarSyncCard />
    </div>
  );
}

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 p-5 rounded-lg bg-surface border border-separator">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted">{description}</p>
      </div>
      {children}
    </div>
  );
}

function ImmichResyncCard() {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ImmichSyncResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setPending(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/admin/sync", { method: "POST" });
      if (!res.ok) {
        throw new Error(humanizeErrorCode(await readErrorCode(res)));
      }
      setResult(await res.json());
    } catch (e) {
      setError(
        e instanceof Error ? e.message : humanizeErrorCode("internal_error"),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Card
      title="Re-sync from Immich"
      description="Pulls the latest assets from the portfolio album. New assets are seeded; existing ones keep their Elo and match history."
    >
      <Button
        variant="primary"
        onPress={run}
        isDisabled={pending}
        className="self-start"
      >
        {pending ? "Syncing..." : "Re-sync"}
      </Button>
      {error && <p className="text-danger text-sm">{error}</p>}
      {result && (
        <div className="text-sm flex flex-col gap-1 text-muted">
          <span>{result.inserted} inserted</span>
          <span>{result.updated} updated</span>
          <span>{result.deactivated} deactivated</span>
          <span>{result.total} total in album</span>
        </div>
      )}
    </Card>
  );
}

function StarSyncCard() {
  const [previewing, setPreviewing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [preview, setPreview] = useState<StarPreview | null>(null);
  const [result, setResult] = useState<ApplyResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runPreview() {
    setPreviewing(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/admin/star-sync/preview", {
        method: "POST",
      });
      if (!res.ok) {
        throw new Error(humanizeErrorCode(await readErrorCode(res)));
      }
      setPreview(await res.json());
    } catch (e) {
      setError(
        e instanceof Error ? e.message : humanizeErrorCode("internal_error"),
      );
    } finally {
      setPreviewing(false);
    }
  }

  async function runApply() {
    setApplying(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/star-sync/apply", {
        method: "POST",
      });
      if (!res.ok) {
        throw new Error(humanizeErrorCode(await readErrorCode(res)));
      }
      setResult(await res.json());
      setPreview(null);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : humanizeErrorCode("internal_error"),
      );
    } finally {
      setApplying(false);
    }
  }

  return (
    <Card
      title="Sync ratings to Immich"
      description="Maps verified Elos to a 1–5 star bell distribution and PATCHes Immich. Preview first to see the bucket counts."
    >
      <div className="flex gap-2">
        <Button
          variant="secondary"
          onPress={runPreview}
          isDisabled={previewing || applying}
        >
          {previewing ? "Computing..." : "Preview"}
        </Button>
        <Button
          variant="primary"
          onPress={runApply}
          isDisabled={applying || previewing || !preview}
        >
          {applying ? "Applying..." : "Apply"}
        </Button>
      </div>

      {error && <p className="text-danger text-sm">{error}</p>}

      {preview && (
        <div className="flex flex-col gap-1 text-sm">
          <span className="text-muted">
            {preview.total} assets to be updated:
          </span>
          {([5, 4, 3, 2, 1] as const).map((stars) => (
            <span key={stars} className="tabular-nums">
              {"★".repeat(stars)}
              {"☆".repeat(5 - stars)} — {preview.buckets[stars]}
            </span>
          ))}
        </div>
      )}

      {result && (
        <div className="flex flex-col gap-1 text-sm">
          <span className="text-success">
            {result.succeeded}/{result.total} updated
          </span>
          {result.failed > 0 && (
            <span className="text-danger">{result.failed} failed</span>
          )}
          {result.errors.slice(0, 3).map((e) => (
            <span key={e.assetId} className="text-xs text-muted">
              {e.assetId.slice(0, 8)}: {e.error}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}
