"use client";

import { useEffect, useRef, useState } from "react";
import type { EloHistoryEntry } from "@/lib/asset-queries";

const HEIGHT = 200;
const PAD_Y = 20;
const PAD_LEFT = 40;
const PAD_RIGHT = 10;

export function EloChart({
  data,
  initialElo,
}: {
  data: EloHistoryEntry[];
  initialElo: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      setWidth(entries[0].contentRect.width);
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  if (data.length === 0) {
    return <p className="text-muted text-sm">No match history yet.</p>;
  }

  const points = [{ elo: initialElo, createdAt: "" }, ...data];
  const elos = points.map((d) => d.elo);
  const min = Math.min(...elos);
  const max = Math.max(...elos);
  const range = max - min || 1;

  const chartW = width - PAD_LEFT - PAD_RIGHT;
  const chartH = HEIGHT - PAD_Y * 2;

  const xStep = points.length > 1 ? chartW / (points.length - 1) : 0;

  const pathPoints = points.map((p, i) => {
    const x = PAD_LEFT + i * xStep;
    const y = PAD_Y + chartH - ((p.elo - min) / range) * chartH;
    return `${x},${y}`;
  });

  const polyline = pathPoints.join(" ");

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted uppercase tracking-widest">
        ELO Over Time
      </h3>
      <div ref={containerRef} className="w-full">
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label="ELO over time"
          >
            <title>ELO over time</title>
            {/* Grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((pct) => {
              const y = PAD_Y + chartH - pct * chartH;
              const label = Math.round(min + pct * range);
              return (
                <g key={pct}>
                  <line
                    x1={PAD_LEFT}
                    y1={y}
                    x2={width - PAD_RIGHT}
                    y2={y}
                    stroke="var(--separator)"
                    strokeWidth={0.5}
                  />
                  <text
                    x={PAD_LEFT - 4}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-muted"
                    fontSize={11}
                  >
                    {label}
                  </text>
                </g>
              );
            })}
            {/* Line */}
            <polyline
              points={polyline}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {/* Last point marker */}
            {points.length > 0 && (
              <circle
                cx={PAD_LEFT + (points.length - 1) * xStep}
                cy={
                  PAD_Y +
                  chartH -
                  ((points[points.length - 1].elo - min) / range) * chartH
                }
                r={3}
                className="fill-accent"
              />
            )}
          </svg>
        )}
      </div>
    </div>
  );
}
