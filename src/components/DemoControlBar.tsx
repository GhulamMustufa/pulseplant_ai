"use client";

import { Pause, Play, RotateCcw, SkipForward, X } from "lucide-react";
import { useAppState } from "@/lib/app-state";
import { getStageGuidance, simulationStageLabel } from "@/lib/simulation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export function DemoControlBar() {
  const {
    started,
    stage,
    autoPlay,
    activeScenario,
    workOrder,
    recoveryStatus,
    startScenario,
    nextStep,
    autoPlayScenario,
    pause,
    reset,
  } = useAppState();

  const guidance = getStageGuidance(
    stage,
    started,
    workOrder?.status,
    recoveryStatus,
  );

  const canAdvance =
    started &&
    activeScenario === "deterioration" &&
    ((stage === "healthy" || stage === "early-changes" || stage === "warning-detected") ||
      (stage === "repair" && workOrder?.status === "repair_complete"));

  const canAutoPlay =
    started &&
    !autoPlay &&
    activeScenario === "deterioration" &&
    stage !== "scenario-result" &&
    stage !== "recovery-verification" &&
    stage !== "maintenance-action";

  const statusColor =
    !started || stage === "healthy"
      ? "text-emerald-500"
      : stage === "early-changes"
        ? "text-sky-500"
        : stage === "warning-detected" || stage === "maintenance-action"
          ? "text-amber-500"
          : stage === "repair"
            ? "text-sky-500"
            : recoveryStatus === "met"
              ? "text-emerald-500"
              : "text-muted-foreground";

  return (
    <div
      className="sticky top-[57px] z-30 border-b border-border bg-card/95 backdrop-blur-md"
      aria-label="Demo control bar"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-semibold ${statusColor}`}>
              {guidance.shortMessage}
            </span>
          </div>
          <span className="hidden text-[10px] text-muted-foreground sm:inline">
            {simulationStageLabel(stage)}
            {guidance.stageIndex >= 0 && (
              <> · Stage {guidance.stageIndex + 1} / {guidance.totalStages}</>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!started && (
            <Button size="sm" onClick={startScenario}>
              <Play className="h-3.5 w-3.5" /> Start Demo
            </Button>
          )}
          {started && canAdvance && (
            <Button size="sm" variant="outline" onClick={nextStep}>
              <SkipForward className="h-3.5 w-3.5" /> Next Event
            </Button>
          )}
          {canAutoPlay && (
            <Button size="sm" variant="outline" onClick={autoPlayScenario}>
              <Play className="h-3.5 w-3.5" /> Auto Play
            </Button>
          )}
          {autoPlay && (
            <Button size="sm" variant="outline" onClick={pause}>
              <Pause className="h-3.5 w-3.5" /> Pause
            </Button>
          )}
          {started && (
            <Button size="sm" variant="ghost" onClick={reset}>
              {guidance.stageIndex >= 0 && guidance.nextAction === "Demo Complete" ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" /> Restart
                </>
              ) : (
                <>
                  <X className="h-3.5 w-3.5" /> Exit Demo
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
