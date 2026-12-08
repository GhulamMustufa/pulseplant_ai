"use client";

import { useEffect, useState } from "react";

interface HealthGaugeProps {
  score: number;
  status: "healthy" | "warning" | "critical" | "unknown";
  streaming: boolean;
}

const STATUS_COLORS = {
  healthy: { stroke: "#10b981", glow: "#10b98133", text: "text-emerald-500" },
  warning: { stroke: "#f59e0b", glow: "#f59e0b33", text: "text-amber-500" },
  critical: { stroke: "#ef4444", glow: "#ef444433", text: "text-rose-500" },
  unknown: { stroke: "#64748b", glow: "#64748b33", text: "text-muted-foreground" },
};

export function HealthGauge({ score, status, streaming }: HealthGaugeProps) {
  const [displayScore, setDisplayScore] = useState(score);
  const colors = STATUS_COLORS[status];

  // Animate the score number counting toward the target
  useEffect(() => {
    if (displayScore === score) return;
    const diff = score - displayScore;
    const step = diff / 12;
    let frame = 0;
    const interval = setInterval(() => {
      frame++;
      if (frame >= 12) {
        setDisplayScore(score);
        clearInterval(interval);
      } else {
        setDisplayScore((prev) => Math.round(prev + step));
      }
    }, 30);
    return () => clearInterval(interval);
  }, [score]); // eslint-disable-line react-hooks/exhaustive-deps

  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (displayScore / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center">
      {/* Glow ring */}
      <div
        className="absolute inset-0 rounded-full blur-xl transition-colors duration-700"
        style={{ backgroundColor: colors.glow }}
      />

      <svg width="180" height="180" viewBox="0 0 180 180" className="relative -rotate-90">
        {/* Background circle */}
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          className="text-muted/30"
        />
        {/* Score arc */}
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke={colors.stroke}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
          style={{
            filter: `drop-shadow(0 0 6px ${colors.glow})`,
          }}
        />
      </svg>

      {/* Center content */}
      <div className="absolute flex flex-col items-center">
        <span className={`text-5xl font-bold tabular-nums ${colors.text} transition-colors duration-500`}>
          {status === "unknown" ? "—" : displayScore}
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Health Score
        </span>
        {streaming && (
          <span className="mt-1 flex items-center gap-1 text-[9px] text-sky-500">
            <span className="h-1 w-1 animate-pulse rounded-full bg-sky-500" />
            live
          </span>
        )}
      </div>
    </div>
  );
}
