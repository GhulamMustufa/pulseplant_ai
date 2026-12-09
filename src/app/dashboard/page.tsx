"use client";

import Link from "next/link";
import { Activity, AlertTriangle, ArrowRight, Brain, Boxes, ChevronRight, Gauge, Pause, Play, Radio, Scale, Sparkles, Thermometer, TrendingUp, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { AppShell } from "@/components/AppShell";
import { HealthGauge } from "@/components/dashboard/HealthGauge";
import { ReadingTile } from "@/components/dashboard/ReadingTile";
import { ReasoningPipeline } from "@/components/dashboard/ReasoningPipeline";
import { ForecastSparkline } from "@/components/dashboard/ForecastSparkline";
import { NetworkMonitor } from "@/components/dashboard/NetworkMonitor";
import { GuidedDemoLauncher, GuidedDemoController } from "@/components/dashboard/GuidedDemo";
import { TourGuideOverlay } from "@/components/dashboard/TourGuideOverlay";
import { PULSEPLANT_ASSET, PUMP_BASELINE } from "@/lib/demo-data";
import { useAppState } from "@/lib/app-state";
import { getStageGuidance, simulationStageLabel } from "@/lib/simulation";
import { buildReasoningTrace, buildTrendForecast } from "@/lib/reasoning";

export default function DashboardPage() {
  const {
    latest,
    finding,
    findingChanged,
    activeAlertCodes,
    stage,
    activeScenario,
    started,
    streaming,
    recoveryStatus,
    readings,
    workOrder,
    aiNarrative,
    startScenario,
    pauseStream,
    resumeStream,
    createInspectionTask,
    reset,
    guidedDemoActive,
  } = useAppState();

  const guidance = getStageGuidance(stage, started, workOrder?.status, recoveryStatus);
  const reasoningTrace = buildReasoningTrace(readings, finding);
  const forecasts = buildTrendForecast(readings);

  const canCreateTask =
    stage === "warning-paused" &&
    finding.code === "PUMP_DETERIORATION" &&
    !workOrder;

  const isAlert = stage === "warning-paused" || stage === "repair-pending";
  const isComplete = stage === "demo-complete";

  return (
    <AppShell>
      <main id="main-content" className="flex-1 px-4 py-4 sm:px-6">
        {/* Compact header */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold tracking-tight">{PULSEPLANT_ASSET.building}</h1>
            {streaming && (
              <span className="flex items-center gap-1 text-[10px] text-sky-500">
                <Radio className="h-3 w-3 animate-pulse" /> streaming
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-[9px]">SIMULATED</Badge>
            <Badge variant={isAlert ? "warning" : isComplete ? "success" : "outline"} className="text-[9px]">
              {simulationStageLabel(stage)}
            </Badge>
          </div>
        </div>

        {/* Phase 3: Guided Demo launcher or controller */}
        {guidedDemoActive ? (
          <div className="mt-3">
            <GuidedDemoController />
          </div>
        ) : (
          <div className="mt-3">
            <GuidedDemoLauncher />
          </div>
        )}

        {/* ═══════════════════════════════════════════════════
            ZONE 1 + ZONE 2 side by side on desktop
            Zone 1: The Pump (gauge + readings)
            Zone 2: The AI Brain (reasoning pipeline + forecast)
            ═══════════════════════════════════════════════════ */}
        <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">

          {/* ─── ZONE 1: THE PUMP ─── */}
          <div className="space-y-4">
            {/* Gauge card */}
            <Card id="tour-health-gauge" className="flex flex-col items-center pb-6">
              <CardHeader className="w-full">
                <div className="flex items-center justify-between">
                  <CardDescription className="text-xs">{PULSEPLANT_ASSET.name}</CardDescription>
                  <Badge variant={finding.healthStatus === "healthy" ? "success" : finding.healthStatus === "unknown" ? "secondary" : "warning"} className="text-[8px]">
                    {finding.healthStatus}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col items-center">
                <HealthGauge
                  score={finding.healthScore}
                  status={finding.healthStatus}
                  streaming={streaming}
                />
                <div className="mt-3 text-center text-xs text-muted-foreground">
                  {latest.pumpState === "stopped" ? "Stopped" : latest.pumpState === "starting" ? "Starting" : "Running"}
                  {latest.linkMode === "disconnected" && " · Disconnected"}
                </div>
              </CardContent>
            </Card>

            {/* Live reading tiles */}
            <div className="grid grid-cols-3 gap-3">
              <ReadingTile
                label="Temp"
                value={latest.temperatureC}
                unit="°C"
                baseline={PUMP_BASELINE.temperatureC}
                warningThreshold={38.5}
                icon={<Thermometer className="h-4 w-4" />}
                iconColor="text-orange-500"
                streaming={streaming}
              />
              <div id="tour-vibration-tile">
                <ReadingTile
                  label="Vibration"
                  value={latest.vibrationMmS}
                  unit="mm/s"
                  baseline={PUMP_BASELINE.vibrationMmS}
                  warningThreshold={3.0}
                  icon={<Activity className="h-4 w-4" />}
                  iconColor="text-amber-500"
                  streaming={streaming}
                />
              </div>
              <ReadingTile
                label="Power"
                value={latest.powerKw}
                unit="kW"
                baseline={PUMP_BASELINE.powerKw}
                warningThreshold={19.0}
                icon={<Gauge className="h-4 w-4" />}
                iconColor="text-sky-500"
                streaming={streaming}
              />
            </div>
          </div>

          {/* ─── ZONE 2: THE AI BRAIN ─── */}
          <div className="space-y-4">
            {/* Reasoning pipeline — the intelligence made visible */}
            <Card id="tour-detection-engine" className={isAlert ? "border-amber-500/20" : isComplete ? "border-emerald-500/20" : "border-sky-500/15"}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Brain className="h-4 w-4 text-sky-500" /> Detection Engine
                  </CardTitle>
                  {streaming && (
                    <span className="flex items-center gap-1 text-[9px] text-sky-500">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" /> evaluating
                    </span>
                  )}
                  {findingChanged && (
                    <span className="flex items-center gap-1 text-[9px] text-violet-500">
                      <Sparkles className="h-3 w-3" /> new finding
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <ReasoningPipeline
                  steps={reasoningTrace.steps}
                  conclusion={reasoningTrace.conclusion}
                  streaming={streaming}
                />
              </CardContent>
            </Card>

            {/* AI explanation — compact, only shows when there's something to say */}
            {started && aiNarrative.status !== "idle" && (
              <Card>
                <CardContent className="flex items-start gap-3 p-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-500/12">
                    <Sparkles className="h-4 w-4 text-violet-500" />
                  </div>
                  <div className="min-w-0 flex-1">
                    {aiNarrative.status === "fetching" && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-500" /> AI analysing...
                      </div>
                    )}
                    {aiNarrative.status === "live" && aiNarrative.explanation && (
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="success" className="text-[8px]">AI</Badge>
                          <span className="text-xs text-muted-foreground">{aiNarrative.explanation.likelyCause}</span>
                        </div>
                        <p className="mt-1 text-xs leading-5 text-foreground">{aiNarrative.explanation.summary}</p>
                      </div>
                    )}
                    {aiNarrative.status === "fallback" && (
                      <div>
                        <Badge variant="secondary" className="text-[8px]">Engine</Badge>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">{finding.likelyCause}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Predictive forecast sparklines */}
            {started && forecasts.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <TrendingUp className="h-4 w-4 text-sky-500" /> Forecast
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ForecastSparkline forecasts={forecasts} />
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════
            ZONE 3: THE ACTION — single context-aware card
            ═══════════════════════════════════════════════════ */}
        <Card
          className={`mt-4 ${
            !started ? "border-emerald-500/20"
            : isAlert ? "border-amber-500/30"
            : isComplete ? "border-emerald-500/30"
            : "border-sky-500/20"
          }`}
        >
          <CardContent className="p-4">
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              {/* Status text — minimal */}
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  !started || isComplete ? "bg-emerald-500/12"
                  : isAlert ? "bg-amber-500/12"
                  : "bg-sky-500/12"
                }`}>
                  {!started || isComplete ? (
                    <span className="text-lg text-emerald-500">✓</span>
                  ) : isAlert ? (
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                  ) : streaming ? (
                    <Radio className="h-5 w-5 text-sky-500 animate-pulse" />
                  ) : (
                    <Brain className="h-5 w-5 text-sky-500" />
                  )}
                </div>
                <div>
                  <div className={`text-sm font-semibold ${
                    isAlert ? "text-amber-500" : isComplete ? "text-emerald-500" : "text-foreground"
                  }`}>
                    {guidance.shortMessage}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {guidance.nextAction}
                  </div>
                </div>
              </div>

              {/* Action buttons — one prominent CTA */}
              <div className="flex items-center gap-2">
                {!started && (
                  <Button size="lg" onClick={startScenario} className="bg-emerald-600 from-emerald-600 to-teal-600">
                    <Play className="h-4 w-4" /> Start Demo
                  </Button>
                )}
                {started && streaming && (
                  <Button size="md" variant="outline" onClick={pauseStream}>
                    <Pause className="h-4 w-4" /> Pause
                  </Button>
                )}
                {started && !streaming && stage === "streaming" && (
                  <Button size="md" variant="outline" onClick={resumeStream}>
                    <Play className="h-4 w-4" /> Resume
                  </Button>
                )}
                {canCreateTask && (
                  <Button size="lg" onClick={createInspectionTask} className="bg-amber-600 from-amber-600 to-orange-600">
                    <Wrench className="h-4 w-4" /> Create Task
                  </Button>
                )}
                {workOrder && (
                  <Link href="/maintenance">
                    <Button size="md" variant="outline">
                      <Wrench className="h-4 w-4" /> {workOrder.id}
                      <ChevronRight className="h-3 w-3" />
                    </Button>
                  </Link>
                )}
                {started && (
                  <Button size="md" variant="ghost" onClick={reset}>
                    Reset
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Phase 3: Network Monitor */}
        <div className="mt-4">
          <NetworkMonitor />
        </div>

        {/* ─── Quick links to detail screens ─── */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { href: "/digital-twin", icon: Boxes, label: "Digital Twin", sub: "3D view", tourId: "tour-link-digital-twin" },
            { href: "/equipment", icon: Activity, label: "Equipment", sub: "Sensor history", tourId: undefined },
            { href: "/diagnostics", icon: Brain, label: "Diagnostics", sub: finding.title, tourId: undefined },
            { href: "/maintenance", icon: Wrench, label: "Tasks", sub: workOrder ? workOrder.id : "None", tourId: "tour-link-maintenance" },
            { href: "/scenario-lab", icon: Radio, label: "Scenario Lab", sub: activeScenario, tourId: undefined },
            { href: "/impact-analysis", icon: Scale, label: "Impact", sub: "What-if", tourId: "tour-link-impact" },
          ].map((link) => {
            const Icon = link.icon;
            return (
              <Link key={link.href} href={link.href}>
                <Card id={link.tourId} className="group flex items-center gap-3 p-3 transition hover:border-emerald-500/30">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted/50">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold">{link.label}</div>
                    <div className="truncate text-[10px] text-muted-foreground">{link.sub}</div>
                  </div>
                  <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
                </Card>
              </Link>
            );
          })}
        </div>
      </main>

      {/* Spotlight Tour Guide Overlay */}
      <TourGuideOverlay />
    </AppShell>
  );
}
