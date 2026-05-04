"use client";

import { Kbd, Spinner } from "@heroui/react";
import { useCallback, useEffect, useRef, useState } from "react";
import useSWRMutation from "swr/mutation";
import {
  calculateEqualAreaColumn,
  calculateEqualAreaRow,
} from "@/lib/equal-area";
import { humanizeErrorCode, readErrorCode } from "@/lib/error-messages";
import type { PairingResult } from "@/lib/pairing";
import { thumbhashToUrl } from "@/lib/thumbhash-url";
import type { VoteResult } from "@/lib/vote";
import { AssetStats } from "./asset-stats";

const isDev = process.env.NODE_ENV === "development";
const DESKTOP_BREAKPOINT = 1024;
const FULLSIZE_BREAKPOINT = 6000;

async function postVote(
  _key: string,
  { arg }: { arg: { pairingUuid: string; winnerId: string } },
): Promise<VoteResult> {
  const res = await fetch("/api/vote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(arg),
  });
  if (!res.ok) {
    throw new Error(humanizeErrorCode(await readErrorCode(res)));
  }
  return res.json();
}

export function VotingArena({
  initialPairing,
}: {
  initialPairing: PairingResult;
}) {
  const [pairing, setPairing] = useState(initialPairing);
  const loadedRef = useRef<Set<string>>(new Set());
  const [bothLoaded, setBothLoaded] = useState(false);
  const [orientation, setOrientation] = useState<"row" | "column">("row");
  const [isDesktop, setIsDesktop] = useState(false);
  const [fullsize, setFullsize] = useState(false);
  const [dimensions, setDimensions] = useState({
    w1: 0,
    h1: 0,
    w2: 0,
    h2: 0,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRefA = useRef<HTMLImageElement>(null);
  const imgRefB = useRef<HTMLImageElement>(null);

  const { trigger, isMutating, error } = useSWRMutation("/api/vote", postVote, {
    onSuccess(data) {
      if (data.nextPairing) {
        loadedRef.current = new Set();
        setBothLoaded(false);
        setPairing(data.nextPairing);
      }
    },
  });

  const placeholderA = pairing.assetA.thumbhash
    ? thumbhashToUrl(pairing.assetA.thumbhash)
    : null;
  const placeholderB = pairing.assetB.thumbhash
    ? thumbhashToUrl(pairing.assetB.thumbhash)
    : null;

  const markLoaded = useCallback(
    (id: string) => {
      loadedRef.current.add(id);
      if (
        loadedRef.current.has(pairing.assetA.id) &&
        loadedRef.current.has(pairing.assetB.id)
      ) {
        setBothLoaded(true);
      }
    },
    [pairing.assetA.id, pairing.assetB.id],
  );

  // Handle images that loaded before React attached onLoad (e.g. cached)
  useEffect(() => {
    if (imgRefA.current?.complete) markLoaded(pairing.assetA.id);
    if (imgRefB.current?.complete) markLoaded(pairing.assetB.id);
  }, [markLoaded, pairing.assetA.id, pairing.assetB.id]);

  // Recalculate image dimensions on pairing change and window resize
  useEffect(() => {
    function recalculate() {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const isLandscape = window.innerWidth > window.innerHeight;
      const orient: "row" | "column" = isLandscape ? "row" : "column";
      setOrientation(orient);
      setIsDesktop(window.innerWidth >= DESKTOP_BREAKPOINT);
      setFullsize(window.innerWidth > FULLSIZE_BREAKPOINT);

      const padding = isLandscape ? 32 : 12;
      const gap = isLandscape ? 32 : 12;
      const statsHeight = isLandscape ? 120 : 180;

      const r1 = pairing.assetA.aspectRatio;
      const r2 = pairing.assetB.aspectRatio;

      if (orient === "row") {
        const totalWidth = rect.width - padding * 2;
        const maxHeight = rect.height - statsHeight - padding * 2;
        setDimensions(
          calculateEqualAreaRow(totalWidth, maxHeight, r1, r2, gap),
        );
      } else {
        const maxWidth = rect.width - padding * 2;
        const totalHeight = rect.height - statsHeight - padding * 2;
        setDimensions(
          calculateEqualAreaColumn(maxWidth, totalHeight, r1, r2, gap),
        );
      }
    }

    recalculate();
    window.addEventListener("resize", recalculate);
    return () => window.removeEventListener("resize", recalculate);
  }, [pairing.assetA.aspectRatio, pairing.assetB.aspectRatio]);

  // Keyboard controls — desktop only (no virtual keyboards triggering accidental votes)
  useEffect(() => {
    if (!isDesktop) return;
    const handler = (e: KeyboardEvent) => {
      if (isMutating || (!isDev && !bothLoaded)) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        trigger({ pairingUuid: pairing.uuid, winnerId: pairing.assetA.id });
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        trigger({ pairingUuid: pairing.uuid, winnerId: pairing.assetB.id });
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [
    isDesktop,
    trigger,
    isMutating,
    bothLoaded,
    pairing.uuid,
    pairing.assetA.id,
    pairing.assetB.id,
  ]);

  function vote(winnerId: string) {
    if (isMutating || (!isDev && !bothLoaded)) return;
    trigger({ pairingUuid: pairing.uuid, winnerId });
  }

  const isRow = orientation === "row";
  const disabled = isMutating || (!isDev && !bothLoaded);
  const imgSize = fullsize ? "fullsize" : "preview";

  function ContestantButton({ side }: { side: "A" | "B" }) {
    const asset = side === "A" ? pairing.assetA : pairing.assetB;
    const placeholder = side === "A" ? placeholderA : placeholderB;
    const ref = side === "A" ? imgRefA : imgRefB;
    const w = side === "A" ? dimensions.w1 : dimensions.w2;
    const h = side === "A" ? dimensions.h1 : dimensions.h2;

    return (
      <button
        type="button"
        onClick={() => vote(asset.id)}
        disabled={disabled}
        className="relative cursor-pointer transition-opacity hover:opacity-90 disabled:cursor-wait"
      >
        {placeholder && !bothLoaded && (
          <img
            src={placeholder}
            alt=""
            style={{ width: w, height: h }}
            className="rounded-lg absolute inset-0"
          />
        )}
        <img
          ref={ref}
          key={asset.id}
          src={`${asset.thumbnailUrl}?size=${imgSize}`}
          alt={`Contestant ${side}`}
          onLoad={() => markLoaded(asset.id)}
          style={{ width: w, height: h }}
          className={`rounded-lg object-contain transition-opacity duration-150 ${bothLoaded ? "opacity-100" : "opacity-0"}`}
          draggable={false}
        />
      </button>
    );
  }

  function HintArrows({ side }: { side: "A" | "B" }) {
    const isLeft = side === "A";
    if (isRow) {
      return (
        <div className="flex items-center gap-2">
          <Kbd>
            <Kbd.Content>{isLeft ? "A" : "D"}</Kbd.Content>
          </Kbd>
          <Kbd>
            <Kbd.Content>{isLeft ? "←" : "→"}</Kbd.Content>
          </Kbd>
        </div>
      );
    }
    // Column (mobile): just an arrow indicating which image this corresponds to
    return (
      <span className="text-muted text-xl leading-none select-none">
        {isLeft ? "↑" : "↓"}
      </span>
    );
  }

  function StatsColumn({ side }: { side: "A" | "B" }) {
    const asset = side === "A" ? pairing.assetA : pairing.assetB;
    const w = side === "A" ? dimensions.w1 : dimensions.w2;

    return (
      <div
        className={`flex flex-col items-center gap-2 ${isRow ? "" : "min-w-0"}`}
        style={isRow ? { width: w } : undefined}
      >
        <HintArrows side={side} />
        <AssetStats asset={asset} />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="flex flex-col flex-1 overflow-hidden">
      <div
        className={`flex flex-1 justify-center px-3 sm:px-8 pb-2 sm:pb-4 ${
          isRow ? "flex-row items-end gap-8" : "flex-col items-center gap-3"
        }`}
      >
        <ContestantButton side="A" />
        {isRow && (
          <div className="text-muted text-2xl font-bold select-none pb-4">
            vs
          </div>
        )}
        <ContestantButton side="B" />
      </div>

      {/* Stats row */}
      {isRow ? (
        <div className="flex justify-center gap-8 px-8 pb-4">
          <StatsColumn side="A" />
          <div className="w-8" />
          <StatsColumn side="B" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 px-3 pb-3">
          <StatsColumn side="A" />
          <StatsColumn side="B" />
        </div>
      )}

      {/* Status bar */}
      <div className="flex items-center justify-center h-8 pb-2">
        {isMutating && <Spinner size="sm" />}
        {error && <p className="text-danger text-sm">{error.message}</p>}
      </div>
    </div>
  );
}
