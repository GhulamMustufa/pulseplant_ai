"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { useAppState } from "@/lib/app-state";
import { GUIDED_DEMO_STAGES } from "@/lib/simulation";
import { Button } from "@/components/ui/Button";

const AUTO_ADVANCE_MS = 8000;

export function TourGuideOverlay() {
  const {
    guidedDemoActive,
    guidedDemoStage,
    guidedDemoPaused,
    guidedDemoSpeed,
    guidedDemoNext,
    guidedDemoPrev,
    guidedDemoPause,
    guidedDemoResume,
    guidedDemoExit,
  } = useAppState();

  const [calloutPos, setCalloutPos] = useState<{
    top: number;
    left: number;
    placement: "below" | "above";
  } | null>(null);

  const targetElementRef = useRef<HTMLElement | null>(null);

  const currentStage = GUIDED_DEMO_STAGES[guidedDemoStage];
  const isLastStage = guidedDemoStage === GUIDED_DEMO_STAGES.length - 1;

  // Find target element, scroll to it, apply spotlight, compute callout position
  const focusTarget = useCallback(() => {
    if (!guidedDemoActive || !currentStage) return;

    const target = document.getElementById(currentStage.scrollTargetId);

    // Remove spotlight from previous target
    if (targetElementRef.current && targetElementRef.current !== target) {
      targetElementRef.current.classList.remove("tour-spotlight-active");
    }

    if (!target) {
      // Graceful fallback: no spotlight, callout centered
      targetElementRef.current = null;
      setCalloutPos(null);
      return;
    }

    targetElementRef.current = target;
    target.classList.add("tour-spotlight-active");

    // Scroll target into view
    target.scrollIntoView({ behavior: "smooth", block: "center" });

    // Compute callout position after a brief delay for scroll to settle
    const computePos = () => {
      const rect = target.getBoundingClientRect();
      const calloutWidth = 380;
      const calloutHeight = 200;
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      // Decide placement: below if target is in top half, above if bottom half
      const targetCenter = rect.top + rect.height / 2;
      const placement: "below" | "above" =
        targetCenter < viewportHeight * 0.45 ? "below" : "above";

      // Horizontal: try to center relative to target, clamped to viewport
      let left = rect.left + rect.width / 2 - calloutWidth / 2;
      left = Math.max(16, Math.min(left, viewportWidth - calloutWidth - 16));

      const top =
        placement === "below"
          ? rect.bottom + 12
          : Math.max(16, rect.top - calloutHeight - 12);

      setCalloutPos({ top, left, placement });
    };

    // Recompute after scroll animation starts settling
    setTimeout(computePos, 100);
    setTimeout(computePos, 400);
  }, [guidedDemoActive, currentStage]);

  // Focus target on stage change
  useEffect(() => {
    if (guidedDemoActive) {
      focusTarget();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guidedDemoStage, guidedDemoActive]);

  // Recompute callout position on window resize/scroll
  useEffect(() => {
    if (!guidedDemoActive) return;
    const handler = () => {
      if (targetElementRef.current) {
        const rect = targetElementRef.current.getBoundingClientRect();
        const calloutWidth = 380;
        const calloutHeight = 200;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const targetCenter = rect.top + rect.height / 2;
        const placement: "below" | "above" =
          targetCenter < viewportHeight * 0.45 ? "below" : "above";
        let left = rect.left + rect.width / 2 - calloutWidth / 2;
        left = Math.max(16, Math.min(left, viewportWidth - calloutWidth - 16));
        const top =
          placement === "below"
            ? rect.bottom + 12
            : Math.max(16, rect.top - calloutHeight - 12);
        setCalloutPos({ top, left, placement });
      }
    };
    window.addEventListener("resize", handler);
    window.addEventListener("scroll", handler, true);
    return () => {
      window.removeEventListener("resize", handler);
      window.removeEventListener("scroll", handler, true);
    };
  }, [guidedDemoActive]);

  // Auto-advance timer
  useEffect(() => {
    if (!guidedDemoActive || guidedDemoPaused || isLastStage) return;
    const delay = AUTO_ADVANCE_MS / guidedDemoSpeed;
    const timer = setTimeout(() => {
      guidedDemoNext();
    }, delay);
    return () => clearTimeout(timer);
  }, [
    guidedDemoActive,
    guidedDemoPaused,
    guidedDemoStage,
    guidedDemoSpeed,
    isLastStage,
    guidedDemoNext,
  ]);

  // Cleanup: remove spotlight class on unmount
  useEffect(() => {
    return () => {
      if (targetElementRef.current) {
        targetElementRef.current.classList.remove("tour-spotlight-active");
      }
    };
  }, []);

  if (!guidedDemoActive || !currentStage) return null;

  return (
    <>
      {/* Click-away backdrop (invisible, just catches clicks to prevent interaction with dimmed content) */}
      <div
        className="fixed inset-0 z-40"
        style={{ pointerEvents: "none" }}
        aria-hidden="true"
      />

      {/* Callout bubble */}
      {calloutPos && (
        <div
          role="dialog"
          aria-label={`Tour stage ${guidedDemoStage + 1}: ${currentStage.label}`}
          className="tour-callout-enter fixed z-50 w-[340px] rounded-xl border border-violet-500/30 bg-card/95 shadow-2xl shadow-violet-500/10 backdrop-blur-xl sm:w-[380px]"
          style={{
            top: `${calloutPos.top}px`,
            left: `${calloutPos.left}px`,
          }}
        >
          {/* Pointer arrow */}
          <div
            className="absolute h-3 w-3 rotate-45 border-violet-500/30 bg-card/95"
            style={
              calloutPos.placement === "below"
                ? { top: "-6px", left: "50%", marginLeft: "-6px", borderTop: "1px solid", borderLeft: "1px solid" }
                : { bottom: "-6px", left: "50%", marginLeft: "-6px", borderBottom: "1px solid", borderRight: "1px solid" }
            }
          />

          {/* Header */}
          <div className="flex items-center justify-between border-b border-violet-500/15 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-violet-500" />
              <span className="text-[9px] font-bold uppercase tracking-wider text-violet-500">
                Tour · Stage {guidedDemoStage + 1} / {GUIDED_DEMO_STAGES.length}
              </span>
            </div>
            <button
              onClick={guidedDemoExit}
              className="rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              aria-label="Exit tour"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Content */}
          <div className="px-4 py-3">
            <div className="text-sm font-bold text-foreground">
              {currentStage.label}
            </div>
            <div className="mt-0.5 text-xs font-medium text-violet-600 dark:text-violet-400">
              {currentStage.calloutTitle}
            </div>
            <p className="mt-2 text-[11px] leading-4 text-muted-foreground">
              {currentStage.explanation}
            </p>
          </div>

          {/* Auto-advance progress bar */}
          {!guidedDemoPaused && !isLastStage && (
            <div className="h-0.5 w-full overflow-hidden bg-muted/40">
              <div
                key={guidedDemoStage}
                className="h-full bg-violet-500/60"
                style={{
                  animation: `tour-progress-fill ${AUTO_ADVANCE_MS / guidedDemoSpeed}ms linear forwards`,
                }}
              />
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center justify-between border-t border-violet-500/15 px-3 py-2">
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={guidedDemoPrev}
                disabled={guidedDemoStage === 0}
                className="px-2 py-1"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              {guidedDemoPaused ? (
                <Button size="sm" variant="ghost" onClick={guidedDemoResume} className="px-2 py-1">
                  <Play className="h-3.5 w-3.5" />
                </Button>
              ) : (
                <Button size="sm" variant="ghost" onClick={guidedDemoPause} className="px-2 py-1">
                  <Pause className="h-3.5 w-3.5" />
                </Button>
              )}
              {!isLastStage && (
                <Button
                  size="sm"
                  onClick={guidedDemoNext}
                  className="bg-violet-600 px-2.5 py-1 text-[11px]"
                >
                  Next <ChevronRight className="h-3 w-3" />
                </Button>
              )}
              {isLastStage && (
                <Button
                  size="sm"
                  onClick={guidedDemoExit}
                  className="bg-emerald-600 px-2.5 py-1 text-[11px]"
                >
                  <CheckCircle2 className="h-3 w-3" /> Complete
                </Button>
              )}
            </div>
            <span className="text-[9px] text-muted-foreground">
              {guidedDemoPaused ? "Paused" : "Auto-advancing"}
            </span>
          </div>
        </div>
      )}
    </>
  );
}
