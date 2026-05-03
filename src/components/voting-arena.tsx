"use client";

import { Kbd, Spinner } from "@heroui/react";
import { useCallback, useEffect, useRef, useState } from "react";
import useSWRMutation from "swr/mutation";
import { calculateEqualArea } from "@/lib/equal-area";
import { humanizeErrorCode, readErrorCode } from "@/lib/error-messages";
import type { PairingResult } from "@/lib/pairing";
import { thumbhashToUrl } from "@/lib/thumbhash-url";
import type { VoteResult } from "@/lib/vote";
import { AssetStats } from "./asset-stats";

const isDev = process.env.NODE_ENV === "development";
const GAP = 32; // px between images
const STATS_HEIGHT = 120; // height reserved for kbd + stats below images
const PADDING = 32; // vertical padding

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
      const totalWidth = rect.width - PADDING * 2;
      const maxHeight = rect.height - STATS_HEIGHT - PADDING * 2;

      const dims = calculateEqualArea(
        totalWidth,
        maxHeight,
        pairing.assetA.aspectRatio,
        pairing.assetB.aspectRatio,
        GAP,
      );
      setDimensions(dims);
    }

    recalculate();
    window.addEventListener("resize", recalculate);
    return () => window.removeEventListener("resize", recalculate);
  }, [pairing.assetA.aspectRatio, pairing.assetB.aspectRatio]);

  // Keyboard controls
  useEffect(() => {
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

  return (
    <div ref={containerRef} className="flex flex-col flex-1 overflow-hidden">
      {/* Images row — items-end so images align at the bottom */}
      <div className="flex flex-1 items-end justify-center gap-8 px-8 pb-4">
        <button
          type="button"
          onClick={() => vote(pairing.assetA.id)}
          disabled={isMutating || (!isDev && !bothLoaded)}
          className="relative cursor-pointer transition-opacity hover:opacity-90 disabled:cursor-wait"
        >
          {placeholderA && !bothLoaded && (
            <img
              src={placeholderA}
              alt=""
              style={{ width: dimensions.w1, height: dimensions.h1 }}
              className="rounded-lg absolute inset-0"
            />
          )}
          <img
            ref={imgRefA}
            key={pairing.assetA.id}
            src={pairing.assetA.thumbnailUrl}
            alt="Left contestant"
            onLoad={() => markLoaded(pairing.assetA.id)}
            style={{ width: dimensions.w1, height: dimensions.h1 }}
            className={`rounded-lg object-contain transition-opacity duration-150 ${bothLoaded ? "opacity-100" : "opacity-0"}`}
            draggable={false}
          />
        </button>

        <div className="text-muted text-2xl font-bold select-none pb-4">vs</div>

        <button
          type="button"
          onClick={() => vote(pairing.assetB.id)}
          disabled={isMutating || (!isDev && !bothLoaded)}
          className="relative cursor-pointer transition-opacity hover:opacity-90 disabled:cursor-wait"
        >
          {placeholderB && !bothLoaded && (
            <img
              src={placeholderB}
              alt=""
              style={{ width: dimensions.w2, height: dimensions.h2 }}
              className="rounded-lg absolute inset-0"
            />
          )}
          <img
            ref={imgRefB}
            key={pairing.assetB.id}
            src={pairing.assetB.thumbnailUrl}
            alt="Right contestant"
            onLoad={() => markLoaded(pairing.assetB.id)}
            style={{ width: dimensions.w2, height: dimensions.h2 }}
            className={`rounded-lg object-contain transition-opacity duration-150 ${bothLoaded ? "opacity-100" : "opacity-0"}`}
            draggable={false}
          />
        </button>
      </div>

      {/* Stats row — fixed at bottom, both columns aligned */}
      <div className="flex justify-center gap-8 px-8 pb-4">
        <div
          className="flex flex-col items-center gap-2"
          style={{ width: dimensions.w1 }}
        >
          <div className="flex items-center gap-2">
            <Kbd>
              <Kbd.Content>A</Kbd.Content>
            </Kbd>
            <Kbd>
              <Kbd.Content>←</Kbd.Content>
            </Kbd>
          </div>
          <AssetStats asset={pairing.assetA} />
        </div>

        {/* Spacer matching the "vs" divider */}
        <div className="w-8" />

        <div
          className="flex flex-col items-center gap-2"
          style={{ width: dimensions.w2 }}
        >
          <div className="flex items-center gap-2">
            <Kbd>
              <Kbd.Content>D</Kbd.Content>
            </Kbd>
            <Kbd>
              <Kbd.Content>→</Kbd.Content>
            </Kbd>
          </div>
          <AssetStats asset={pairing.assetB} />
        </div>
      </div>

      {/* Status bar */}
      <div className="flex items-center justify-center h-8 pb-2">
        {isMutating && <Spinner size="sm" />}
        {error && <p className="text-danger text-sm">{error.message}</p>}
      </div>
    </div>
  );
}
