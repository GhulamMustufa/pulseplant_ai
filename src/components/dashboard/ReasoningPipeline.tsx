"use client";

import { ReasoningStep } from "@/lib/reasoning";

interface ReasoningPipelineProps {
  steps: ReasoningStep[];
  conclusion: string;
  streaming: boolean;
}

const STATUS_STYLES: Record<ReasoningStep["status"], { bg: string; border: string; dot: string; text: string; icon: string }> = {
  pass: {
    bg: "bg-emerald-500/8",
    border: "border-emerald-500/25",
    dot: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
    icon: "✓",
  },
  info: {
    bg: "bg-sky-500/8",
    border: "border-sky-500/25",
    dot: "bg-sky-500",
    text: "text-sky-600 dark:text-sky-400",
    icon: "i",
  },
  warn: {
    bg: "bg-amber-500/8",
    border: "border-amber-500/30",
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    icon: "!",
  },
  reject: {
    bg: "bg-rose-500/8",
    border: "border-rose-500/30",
    dot: "bg-rose-500",
    text: "text-rose-600 dark:text-rose-400",
    icon: "✕",
  },
};

export function ReasoningPipeline({ steps, conclusion, streaming }: ReasoningPipelineProps) {
  // Determine the "active" step — the last one (most recently evaluated)
  const activeStepIndex = steps.length - 1;
  // Determine if conclusion is a warning/rejection
  const isAlert = conclusion.includes("Warning") || conclusion.includes("Cannot assess") || conclusion.includes("not running");

  return (
    <div className="space-y-3">
      {/* Pipeline of step cards — horizontal on desktop, vertical on mobile */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-stretch lg:gap-1">
        {steps.map((step, index) => {
          const styles = STATUS_STYLES[step.status];
          const isActive = index === activeStepIndex && streaming;
          const isLast = index === steps.length - 1;

          return (
            <div key={step.step} className="flex items-stretch gap-1 lg:flex-1 lg:flex-col">
              {/* Step card */}
              <div
                className={`relative flex-1 rounded-lg border ${styles.border} ${styles.bg} px-3 py-2.5 transition-all duration-500 ${
                  isActive ? "ring-2 ring-sky-500/40 ring-offset-1 ring-offset-background" : ""
                }`}
              >
                {/* Step number + status dot */}
                <div className="flex items-center gap-2">
                  <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${styles.dot} text-[9px] font-bold text-white`}>
                    {styles.icon}
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {step.step}
                  </span>
                </div>

                {/* Label */}
                <div className={`mt-1 text-[11px] font-semibold ${styles.text}`}>
                  {step.label}
                </div>

                {/* Detail — truncated on horizontal, full on vertical */}
                <div className="mt-0.5 text-[10px] leading-4 text-muted-foreground lg:hidden xl:block">
                  {step.detail}
                </div>

                {/* Active pulse indicator */}
                {isActive && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-500" />
                  </span>
                )}
              </div>

              {/* Connector arrow between steps */}
              {!isLast && (
                <div className="flex items-center justify-center lg:h-auto">
                  <div className="h-px w-3 bg-border lg:h-4 lg:w-px" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Conclusion banner */}
      <div
        className={`flex items-center gap-3 rounded-lg border px-4 py-3 transition-all duration-500 ${
          isAlert
            ? "border-amber-500/30 bg-amber-500/8"
            : "border-emerald-500/25 bg-emerald-500/8"
        }`}
      >
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
            isAlert ? "bg-amber-500/15" : "bg-emerald-500/15"
          }`}
        >
          <span className={`text-sm font-bold ${isAlert ? "text-amber-500" : "text-emerald-500"}`}>
            {isAlert ? "!" : "✓"}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
            Conclusion
          </div>
          <div className={`text-sm font-semibold ${isAlert ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}>
            {conclusion}
          </div>
        </div>
      </div>
    </div>
  );
}
