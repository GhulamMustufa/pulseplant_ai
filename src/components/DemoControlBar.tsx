"use client";

import { Pause, Play, RotateCcw, Radio, ChevronLeft, ChevronRight, X, Sparkles } from "lucide-react";
import { useAppState } from "@/lib/app-state";
import { getStageGuidance, simulationStageLabel, GUIDED_DEMO_STAGES } from "@/lib/simulation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export function DemoControlBar() {
  const {
    started,
    stage,
    streaming,
    activeScenario,
    workOrder,
    recoveryStatus,
    startScenario,
    pauseStream,
    resumeStream,
    reset,
    guidedDemoActive,
    guidedDemoStage,
    guidedDemoPaused,
    guidedDemoNext,
    guidedDemoPrev,
    guidedDemoPause,
    guidedDemoResume,
    guidedDemoExit,
    networkCondition,
  } = useAppState();

  const guidance = getStageGuidance(
    stage,
    started,
    workOrder?.status,
    recoveryStatus,
  );

  const statusColor =
    !started || stage === "idle"
      ? "text-emerald-500"
      : stage === "streaming"
        ? "text-sky-500"
        : stage === "warning-paused"
          ? "text-amber-500"
          : stage === "repair-pending"
            ? "text-amber-500"
            : stage === "recovery-verification"
              ? recoveryStatus === "met"
                ? "text-emerald-500"
                : "text-sky-500"
              : stage.startsWith("guided-")
                ? "text-violet-500"
                : "text-emerald-500";

  const dotColor =
    !started || stage === "idle"
      ? "bg-emerald-500"
      : stage === "streaming"
        ? "bg-sky-500"
        : stage === "warning-paused"
          ? "bg-amber-500"
          : stage === "repair-pending"
            ? "bg-amber-500"
            : stage.startsWith("guided-")
              ? "bg-violet-500"
              : recoveryStatus === "met"
                ? "bg-emerald-500"
                : "bg-sky-500";

  // Guided Demo mode controls
  if (guidedDemoActive) {
    const currentStageInfo = GUIDED_DEMO_STAGES[guidedDemoStage];
    return (
      <div
        className="sticky top-0 z-30 border-b border-violet-500/20 bg-violet-500/5 backdrop-blur-md"
        aria-label="Demo control bar"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-violet-500" />
            <span className="text-[9px] font-semibold uppercase tracking-wider text-violet-500">
              Guided Demo
            </span>
            <span className={`text-xs font-semibold ${statusColor}`}>
              Stage {guidedDemoStage + 1}: {currentStageInfo?.label}
            </span>
            <span className="hidden text-[10px] text-muted-foreground sm:inline">
              {guidedDemoStage + 1} / {GUIDED_DEMO_STAGES.length}
              {networkCondition !== "normal" && (
                <> · Network: {networkCondition}</>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="ghost" onClick={guidedDemoPrev} disabled={guidedDemoStage === 0}>
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            {guidedDemoPaused ? (
              <Button size="sm" variant="outline" onClick={guidedDemoResume}>
                <Play className="h-3.5 w-3.5" /> Resume
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={guidedDemoPause}>
                <Pause className="h-3.5 w-3.5" /> Pause
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={guidedDemoNext} disabled={guidedDemoStage === GUIDED_DEMO_STAGES.length - 1}>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" variant="ghost" onClick={guidedDemoExit}>
              <X className="h-3.5 w-3.5" /> Exit
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md"
      aria-label="Demo control bar"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/* Live streaming indicator */}
          {streaming && (
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-500" />
            </span>
          )}
          {!streaming && started && (
            <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
          )}
          <div className="flex items-center gap-2">
            <span className={`text-xs font-semibold ${statusColor}`}>
              {guidance.shortMessage}
            </span>
          </div>
          <span className="hidden text-[10px] text-muted-foreground sm:inline">
            {simulationStageLabel(stage)}
            {guidance.stageIndex >= 0 && (
              <> · Phase {guidance.stageIndex + 1} / {guidance.totalStages}</>
            )}
            {networkCondition !== "normal" && started && (
              <> · Network: {networkCondition}</>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!started && (
            <Button size="sm" onClick={startScenario}>
              <Play className="h-3.5 w-3.5" /> Start Demo
            </Button>
          )}
          {started && streaming && (
            <Button size="sm" variant="outline" onClick={pauseStream}>
              <Pause className="h-3.5 w-3.5" /> Pause
            </Button>
          )}
          {started && !streaming && stage === "streaming" && (
            <Button size="sm" variant="outline" onClick={resumeStream}>
              <Play className="h-3.5 w-3.5" /> Resume
            </Button>
          )}
          {started && (
            <Button size="sm" variant="ghost" onClick={reset}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
