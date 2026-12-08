"use client";

import { TrendForecast } from "@/lib/reasoning";

interface ForecastSparklineProps {
  forecasts: TrendForecast[];
}

function Sparkline({
  data,
  threshold,
  current,
  color,
  height = 40,
}: {
  data: number[];
  threshold: number;
  current: number;
  color: string;
  height?: number;
}) {
  if (data.length < 2) return null;

  const allValues = [...data, threshold];
  const min = Math.min(...allValues) - 0.5;
  const max = Math.max(...allValues) + 0.5;
  const range = max - min || 1;

  const width = 100;
  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((val - min) / range) * height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  // Threshold line Y position
  const thresholdY = height - ((threshold - min) / range) * height;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }} preserveAspectRatio="none">
      {/* Threshold line */}
      <line
        x1="0"
        y1={thresholdY}
        x2={width}
        y2={thresholdY}
        stroke="#f59e0b"
        strokeWidth="0.5"
        strokeDasharray="2 2"
        opacity="0.6"
      />
      {/* Data line */}
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Last point dot */}
      <circle
        cx={width}
        cy={height - ((current - min) / range) * height}
        r="2"
        fill={color}
      />
    </svg>
  );
}

export function ForecastSparkline({ forecasts }: ForecastSparklineProps) {
  if (forecasts.length === 0) return null;

  return (
    <div className="space-y-2.5">
      {forecasts.map((f) => {
        const isAboveThreshold = f.current > f.threshold;
        const isApproaching = f.cyclesToThreshold !== null;
        const color = isAboveThreshold ? "#ef4444" : isApproaching ? "#f59e0b" : "#10b981";
        const unit = f.metric === "temperature" ? "°C" : f.metric === "vibration" ? "mm/s" : "kW";

        return (
          <div key={f.metric} className="flex items-center gap-3">
            {/* Label */}
            <div className="w-16 shrink-0">
              <div className="text-[10px] font-medium capitalize text-muted-foreground">{f.metric}</div>
              <div className={`text-sm font-bold tabular-nums ${isAboveThreshold ? "text-rose-500" : isApproaching ? "text-amber-500" : "text-emerald-500"}`}>
                {f.current.toFixed(1)}
              </div>
            </div>

            {/* Sparkline */}
            <div className="flex-1">
              <Sparkline
                data={forecasts.length > 0 ? f.trendPerCycle > 0
                  ? Array.from({ length: 5 }, (_, i) => f.current - f.trendPerCycle * (4 - i))
                  : [f.current, f.current, f.current, f.current, f.current]
                  : [f.current]}
                threshold={f.threshold}
                current={f.current}
                color={color}
              />
            </div>

            {/* Status badge */}
            <div className="w-auto shrink-0 text-right">
              {isAboveThreshold ? (
                <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[9px] font-semibold text-rose-500">
                  ABOVE
                </span>
              ) : isApproaching ? (
                <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[9px] font-semibold text-amber-500">
                  ~{f.cyclesToThreshold}c
                </span>
              ) : (
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9px] font-semibold text-emerald-500">
                  OK
                </span>
              )}
              <div className="mt-0.5 text-[8px] text-muted-foreground">
                limit {f.threshold}{unit}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
