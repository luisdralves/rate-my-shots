import type { EloDistributionBucket } from "@/lib/stats";

export function EloHistogram({ data }: { data: EloDistributionBucket[] }) {
  if (data.length === 0) {
    return <p className="text-muted text-sm">No data yet.</p>;
  }

  const maxCount = Math.max(...data.map((d) => d.count));
  const bucketSize = data.length > 1 ? data[1].bucket - data[0].bucket : 50;

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-muted uppercase tracking-widest">
        ELO Distribution
      </h3>
      <div className="flex flex-col">
        {/* Bars */}
        <div className="flex items-end h-40">
          {data.map((bucket) => {
            const pct = maxCount > 0 ? (bucket.count / maxCount) * 100 : 0;
            return (
              <div
                key={bucket.bucket}
                className="flex flex-col items-center justify-end flex-1 h-full"
              >
                {bucket.count > 0 && (
                  <div className="text-[10px] text-muted tabular-nums mb-0.5">
                    {bucket.count}
                  </div>
                )}
                <div
                  className="w-full bg-accent"
                  style={{ height: `${pct}%` }}
                />
              </div>
            );
          })}
        </div>
        {/* Edge labels */}
        <div className="flex">
          {data.map((bucket, i) => (
            <div key={bucket.bucket} className="flex-1 relative">
              {/* Left edge of each bar */}
              <span className="absolute -left-2 text-[10px] text-muted tabular-nums">
                {bucket.bucket}
              </span>
              {/* Right edge of last bar */}
              {i === data.length - 1 && (
                <span className="absolute -right-2 text-[10px] text-muted tabular-nums">
                  {bucket.bucket + bucketSize}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
