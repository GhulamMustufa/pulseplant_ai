"use client";

import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X, Sparkles, CheckCircle2, Gauge } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { useAppState } from "@/lib/app-state";

export function GuidedDemoLauncher() {
  const { startGuidedDemo } = useAppState();

  return (
    <Card className="border-violet-500/20 bg-gradient-to-br from-violet-500/8 to-transparent">
      <CardContent className="flex items-center gap-4 p-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet-500/15">
          <Sparkles className="h-6 w-6 text-violet-500" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold">One-Click Guided Demonstration</div>
          <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
            Walk through the complete predictive maintenance lifecycle: normal operation → deterioration → AI detection → cascading failure → impact → maintenance → recovery.
          </p>
        </div>
        <Button
          size="lg"
          onClick={startGuidedDemo}
          className="shrink-0 bg-violet-600 from-violet-600 to-purple-600"
        >
          <Play className="h-4 w-4" /> Start Full System Demonstration
        </Button>
      </CardContent>
    </Card>
  );
}

export function GuidedDemoController() {
  const {
    guidedDemoStage,
    guidedDemoPaused,
    guidedDemoSpeed,
    guidedDemoStages,
    guidedDemoNext,
    guidedDemoPrev,
    guidedDemoPause,
    guidedDemoResume,
    guidedDemoSetSpeed,
    guidedDemoRestart,
    guidedDemoExit,
  } = useAppState();

  const currentStage = guidedDemoStages[guidedDemoStage];
  const isLastStage = guidedDemoStage === guidedDemoStages.length - 1;

  return (
    <Card className="border-violet-500/20">
      <CardContent className="p-3">
        {/* Compact header with stage + progress timeline */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-[8px]">
              Stage {guidedDemoStage + 1} of {guidedDemoStages.length}
            </Badge>
            <span className="text-sm font-bold">{currentStage.label}</span>
            <span className="hidden text-[10px] text-muted-foreground sm:inline">
              {currentStage.shortDescription}
            </span>
          </div>
          <Button size="sm" variant="ghost" onClick={guidedDemoExit}>
            <X className="h-3.5 w-3.5" /> Exit
          </Button>
        </div>

        {/* Progress timeline */}
        <div className="mt-2 flex items-center gap-1">
          {guidedDemoStages.map((stage, index) => (
            <button
              key={index}
              onClick={() => {
                const diff = index - guidedDemoStage;
                if (diff > 0) {
                  for (let i = 0; i < diff; i++) guidedDemoNext();
                } else if (diff < 0) {
                  for (let i = 0; i < Math.abs(diff); i++) guidedDemoPrev();
                }
              }}
              className="group relative flex flex-1 flex-col items-center"
              aria-label={`Go to stage ${index + 1}: ${stage.label}`}
            >
              <div
                className={`h-1.5 w-full rounded-full transition-all ${
                  index === guidedDemoStage
                    ? "bg-violet-500 ring-2 ring-violet-500/30"
                    : index < guidedDemoStage
                      ? "bg-emerald-500"
                      : "bg-muted"
                }`}
              />
            </button>
          ))}
        </div>

        {/* Compact controls */}
        <div className="mt-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={guidedDemoPrev}
              disabled={guidedDemoStage === 0}
            >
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
            <Button size="sm" variant="ghost" onClick={guidedDemoRestart}>
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
            {!isLastStage && (
              <Button size="sm" onClick={guidedDemoNext} className="bg-violet-600 from-violet-600 to-purple-600">
                Next <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            )}
            {isLastStage && (
              <Button size="sm" onClick={guidedDemoExit} className="bg-emerald-600 from-emerald-600 to-teal-600">
                <CheckCircle2 className="h-3.5 w-3.5" /> Complete
              </Button>
            )}
          </div>

          {/* Playback speed */}
          <div className="flex items-center gap-1">
            <Gauge className="h-3 w-3 text-muted-foreground" />
            {[0.5, 1, 2].map((speed) => (
              <button
                key={speed}
                onClick={() => guidedDemoSetSpeed(speed)}
                className={`rounded-md px-1.5 py-0.5 text-[9px] font-medium transition ${
                  guidedDemoSpeed === speed
                    ? "bg-violet-500/15 text-violet-600 dark:text-violet-400"
                    : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
