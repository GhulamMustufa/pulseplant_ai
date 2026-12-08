"use client";

import { useEffect, useRef, useState } from "react";

interface ReadingTileProps {
  label: string;
  value: number | null;
  unit: string;
  baseline: number;
  warningThreshold: number;
  icon: React.ReactNode;
  iconColor: string;
  streaming: boolean;
}

type ValueStatus = "normal" | "elevated" | "warning";

function getValueStatus(value: number | null, baseline: number, warningThreshold: number): ValueStatus {
  if (value === null) return "warning";
  if (value >= warningThreshold) return "warning";
  if (value > baseline + (warningThreshold - baseline) * 0.5) return "elevated";
  return "normal";
}

const STATUS_STYLES: Record<ValueStatus, { border: string; glow: string; text: string }> = {
  normal: { border: "border-border", glow: "", text: "" },
  elevated: { border: "border-sky-500/30", glow: "shadow-sky-500/10", text: "text-sky-500" },
  warning: { border: "border-amber-500/40", glow: "shadow-amber-500/15", text: "text-amber-500" },
};

export function ReadingTile({
  label,
  value,
  unit,
  baseline,
  warningThreshold,
  icon,
  iconColor,
  streaming,
}: ReadingTileProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValue = useRef(value);

  // Animate the number transitioning
  useEffect(() => {
    if (value === null || prevValue.current === null) {
      setDisplayValue(value);
      prevValue.current = value;
      return;
    }
    if (value === prevValue.current) return;

    const diff = value - prevValue.current;
    const steps = 10;
    const stepSize = diff / steps;
    let frame = 0;

    const interval = setInterval(() => {
      frame++;
      if (frame >= steps) {
        setDisplayValue(value);
        clearInterval(interval);
      } else {
        setDisplayValue(Math.round((prevValue.current! + stepSize * frame) * 10) / 10);
      }
    }, 25);

    prevValue.current = value;
    return () => clearInterval(interval);
  }, [value]);

  const status = getValueStatus(value, baseline, warningThreshold);
  const styles = STATUS_STYLES[status];
  const percentOfThreshold = value === null ? 0 : Math.min((value / warningThreshold) * 100, 100);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border ${styles.border} bg-card p-4 shadow-sm transition-all duration-500 ${styles.glow}`}
    >
      {/* Icon + label */}
      <div className="flex items-center gap-2">
        <span className={iconColor}>{icon}</span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
      </div>

      {/* Big number */}
      <div className="mt-2 flex items-baseline gap-1">
        <span className={`text-3xl font-bold tabular-nums transition-colors duration-500 ${styles.text}`}>
          {displayValue !== null ? displayValue.toFixed(1) : "—"}
        </span>
        <span className="text-xs text-muted-foreground">{unit}</span>
      </div>

      {/* Progress bar toward threshold */}
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted/50">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            status === "warning"
              ? "bg-amber-500"
              : status === "elevated"
                ? "bg-sky-500"
                : "bg-emerald-500/60"
          }`}
          style={{ width: `${percentOfThreshold}%` }}
        />
      </div>

      {/* Threshold line indicator */}
      <div className="mt-1 flex items-center justify-between text-[8px] text-muted-foreground">
        <span>{baseline}</span>
        <span className="text-amber-500/70">⚠ {warningThreshold}</span>
      </div>

      {/* Streaming pulse indicator */}
      {streaming && (
        <span className="absolute right-3 top-3 flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-sky-500" />
        </span>
      )}
    </div>
  );
}
