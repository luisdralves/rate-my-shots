import type { WinTrend } from "@/lib/asset-queries";

export function WinTrendDisplay({ data }: { data: WinTrend }) {
  const items = [
    { label: "Last 10", value: data.last10 },
    { label: "Last 20", value: data.last20 },
    { label: "All time", value: data.allTime },
  ];

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted uppercase tracking-widest">
        Win Rate Trend
      </h3>
      <div className="flex gap-6">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col items-center">
            <span className="text-2xl font-bold tabular-nums">
              {(item.value * 100).toFixed(1)}%
            </span>
            <span className="text-xs text-muted">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
