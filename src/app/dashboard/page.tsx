"use client";

import Link from "next/link";
import { Activity, AlertTriangle, ArrowRight, Brain, ChevronRight, Gauge, Radio, Sparkles, Thermometer, TrendingUp, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { AppShell } from "@/components/AppShell";
import {
  PULSEPLANT_ASSET,
  PUMP_BASELINE,
} from "@/lib/demo-data";
import { useAppState } from "@/lib/app-state";
import { getEquipmentStatus } from "@/lib/plain-language";
import { getStageGuidance, simulationStageLabel } from "@/lib/simulation";
import { buildReasoningTrace, buildTrendForecast, getTopForecast } from "@/lib/reasoning";

export default function DashboardPage() {
  const {
    latest,
    finding,
    findingChanged,
    activeAlertCodes,
    connectivity,
    healthTrend,
    workOrders,
    workOrder,
    events,
    stage,
    activeScenario,
    started,
    streaming,
    recoveryStatus,
    readings,
    deteriorationCycle,
    aiNarrative,
    startScenario,
    pauseStream,
    resumeStream,
    createInspectionTask,
    reset,
  } = useAppState();

  const equipmentStatus = getEquipmentStatus(finding);
  const guidance = getStageGuidance(stage, started, workOrder?.status, recoveryStatus);
  const reasoningTrace = buildReasoningTrace(readings, finding);
  const forecasts = buildTrendForecast(readings);
  const topForecast = getTopForecast(forecasts);

  const hasSensorDataIssue = finding.code === "DATA_QUALITY" || finding.code === "INVALID_SENSOR_VALUES";
  const sensorConnection =
    latest.linkMode === "disconnected" || connectivity === "disconnected"
      ? "Disconnected"
      : hasSensorDataIssue
        ? "Sensor data issue"
        : connectivity === "paused"
          ? "Paused"
          : "Connected";

  const canCreateTask =
    stage === "warning-paused" &&
    finding.code === "PUMP_DETERIORATION" &&
    !workOrder;

  const conditionColor =
    finding.healthStatus === "healthy"
      ? "bg-emerald-500"
      : finding.healthStatus === "unknown"
        ? "bg-muted-foreground"
        : finding.severity === "critical"
          ? "bg-rose-500"
          : "bg-amber-500";

  const conditionTextColor =
    finding.healthStatus === "healthy"
      ? "text-emerald-500"
      : finding.healthStatus === "unknown"
        ? "text-muted-foreground"
        : finding.severity === "critical"
          ? "text-rose-500"
          : "text-amber-500";

  const stepStatusColor: Record<string, string> = {
    pass: "text-emerald-500",
    info: "text-sky-500",
    warn: "text-amber-500",
    reject: "text-rose-500",
  };

  const stepDotColor: Record<string, string> = {
    pass: "bg-emerald-500",
    info: "bg-sky-500",
    warn: "bg-amber-500",
    reject: "bg-rose-500",
  };

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs text-muted-foreground">{PULSEPLANT_ASSET.building}</div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">Building Overview</h1>
            <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
              {PULSEPLANT_ASSET.name} · {PULSEPLANT_ASSET.location}
              {streaming && (
                <span className="flex items-center gap-1 text-sky-500">
                  <Radio className="h-3 w-3 animate-pulse" /> Live data streaming
                </span>
              )}
            </div>
          </div>
          <div className="mt-2 flex gap-2">
            <Badge variant="secondary">SIMULATED DATA</Badge>
            <Badge variant="outline">{simulationStageLabel(stage)} · {activeScenario}</Badge>
          </div>
        </div>

        {/* AI Intelligence Panel — the centrepiece */}
        <Card className={`mb-4 ${!started ? "border-emerald-500/25" : stage === "warning-paused" || stage === "repair-pending" ? "border-amber-500/25" : stage === "demo-complete" ? "border-emerald-500/25" : "border-sky-500/25"}`}>
          <CardContent className="p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${conditionColor}/15`}>
                  <Brain className={`h-5 w-5 ${conditionTextColor}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-semibold ${conditionTextColor}`}>
                      {guidance.shortMessage}
                    </span>
                    {findingChanged && (
                      <span className="flex items-center gap-1 text-[10px] text-sky-500">
                        <Sparkles className="h-3 w-3" /> New finding
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs leading-5 text-muted-foreground">
                    {guidance.explanation}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
                    <span className="font-medium">Next:</span>
                    <Badge variant={stage === "warning-paused" || stage === "repair-pending" ? "warning" : "secondary"} className="text-[9px]">
                      {guidance.nextAction}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Minimal controls — Start / Pause / Reset only */}
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {!started && (
                  <Button size="sm" onClick={startScenario}>
                    Start Demo
                  </Button>
                )}
                {started && streaming && (
                  <Button size="sm" variant="outline" onClick={pauseStream}>
                    Pause Stream
                  </Button>
                )}
                {started && !streaming && stage === "streaming" && (
                  <Button size="sm" variant="outline" onClick={resumeStream}>
                    Resume Stream
                  </Button>
                )}
                {canCreateTask && (
                  <Button size="sm" onClick={createInspectionTask}>
                    <Wrench className="h-3.5 w-3.5" /> Create Inspection Task
                  </Button>
                )}
                {started && (
                  <Button size="sm" variant="ghost" onClick={reset}>
                    Reset
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          {/* Left column: Readings + condition */}
          <div className="space-y-4">
            {/* Pump condition card */}
            <Link href="/diagnostics" className="group">
              <Card className="h-full border-amber-500/25 transition group-hover:border-emerald-500/30">
                <CardHeader>
                  <CardDescription>Pump condition</CardDescription>
                  <div className="flex items-end justify-between">
                    <CardTitle className="text-5xl">{finding.healthStatus === "unknown" ? "—" : finding.healthScore}</CardTitle>
                    <Badge variant={equipmentStatus.variant}>
                      {equipmentStatus.label}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${conditionColor}`}
                      style={{ width: `${finding.healthStatus === "unknown" ? 20 : finding.healthScore}%` }}
                    />
                  </div>
                  <div className="mt-3 text-xs text-muted-foreground">{equipmentStatus.detail}</div>
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Equipment</span>
                    <span className="font-medium">{latest.pumpState === "stopped" ? "Stopped" : latest.pumpState === "starting" ? "Starting" : "Running"}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Sensor link</span>
                    <span className={`flex items-center gap-1.5 font-medium ${sensorConnection === "Disconnected" || sensorConnection === "Sensor data issue" ? "text-rose-500" : sensorConnection === "Paused" ? "text-muted-foreground" : "text-emerald-500"}`}>
                      <Radio className="h-3 w-3" /> {sensorConnection}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-1 text-xs text-emerald-500 opacity-0 transition group-hover:opacity-100">
                    View finding details <ArrowRight className="h-3 w-3" />
                  </div>
                </CardContent>
              </Card>
            </Link>

            {/* Current readings — live values */}
            <Link href="/equipment" className="group">
              <Card className="transition group-hover:border-emerald-500/30">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Live readings</CardTitle>
                    {streaming && (
                      <span className="flex items-center gap-1 text-[10px] text-sky-500">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" /> updating
                      </span>
                    )}
                  </div>
                  <CardDescription>Latest simulated sensor values</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                      [Thermometer, "Temperature", `${latest.temperatureC?.toFixed(1) ?? "—"}°C`, `Baseline ${PUMP_BASELINE.temperatureC}°C`, "text-orange-500"],
                      [Activity, "Vibration", `${latest.vibrationMmS?.toFixed(1) ?? "—"} mm/s`, `Baseline ${PUMP_BASELINE.vibrationMmS} mm/s`, "text-amber-500"],
                      [Gauge, "Power", `${latest.powerKw?.toFixed(1) ?? "—"} kW`, `Baseline ${PUMP_BASELINE.powerKw} kW`, "text-sky-500"],
                    ].map(([Icon, label, value, baseline, color]) => {
                      const ReadingIcon = Icon as typeof Thermometer;
                      return (
                        <div key={label as string} className="rounded-lg border border-border bg-background/30 p-4">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <ReadingIcon className={`h-4 w-4 ${color}`} />
                            {label as string}
                          </div>
                          <div className="mt-2 text-xl font-bold tabular-nums transition-all">{value as string}</div>
                          <div className="mt-1 text-[10px] text-muted-foreground">{baseline as string}</div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </Link>

            {/* Predictive forecast */}
            {started && topForecast && (
              <Card className="border-sky-500/20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <TrendingUp className="h-4 w-4 text-sky-500" /> Predictive forecast
                  </CardTitle>
                  <CardDescription>Trend projection from recent readings</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {forecasts.map((f) => (
                      <div key={f.metric} className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-xs">
                        <span className="capitalize text-muted-foreground">{f.metric}</span>
                        <span className={`font-medium ${f.cyclesToThreshold !== null ? "text-amber-500" : f.current > f.threshold ? "text-rose-500" : "text-emerald-500"}`}>
                          {f.current.toFixed(1)} {f.metric === "temperature" ? "°C" : f.metric === "vibration" ? "mm/s" : "kW"}
                          {f.cyclesToThreshold !== null && (
                            <span className="ml-1 text-amber-500">→ {f.cyclesToThreshold} cycle{f.cyclesToThreshold === 1 ? "" : "s"}</span>
                          )}
                        </span>
                      </div>
                    ))}
                    <div className="mt-2 rounded-md bg-muted/50 px-3 py-2 text-[11px] leading-4 text-muted-foreground">
                      {topForecast.summary}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right column: Reasoning trace + AI narrative */}
          <div className="space-y-4">
            {/* Live reasoning trace — the intelligence made visible */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Brain className="h-4 w-4 text-sky-500" /> Detection reasoning
                  </CardTitle>
                  {streaming && (
                    <span className="flex items-center gap-1 text-[10px] text-sky-500">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" /> evaluating
                    </span>
                  )}
                </div>
                <CardDescription>Step-by-step logic the engine runs on each reading</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2.5">
                  {reasoningTrace.steps.map((step) => (
                    <div key={step.step} className="flex items-start gap-3">
                      <div className="mt-0.5 flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${stepDotColor[step.status]}`} />
                        <span className="text-[10px] font-mono text-muted-foreground">{step.step}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className={`text-xs font-medium ${stepStatusColor[step.status]}`}>{step.label}</span>
                        <div className="text-[11px] leading-4 text-muted-foreground">{step.detail}</div>
                      </div>
                    </div>
                  ))}
                  <div className="mt-3 rounded-md border border-border bg-muted/30 px-3 py-2">
                    <span className="text-[10px] font-medium text-muted-foreground">Conclusion: </span>
                    <span className="text-xs font-semibold text-foreground">{reasoningTrace.conclusion}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* AI narrative — auto-fetched when finding changes */}
            {started && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4 text-violet-500" /> AI explanation
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {aiNarrative.status === "fetching" && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-500" /> AI is analysing the latest finding...
                    </div>
                  )}
                  {aiNarrative.status === "live" && aiNarrative.explanation && (
                    <div className="space-y-2">
                      <Badge variant="success" className="text-[9px]">Live AI explanation</Badge>
                      <div className="text-xs leading-5 text-foreground">{aiNarrative.explanation.summary}</div>
                      <div className="text-[11px] leading-4 text-muted-foreground">
                        <span className="font-medium">Likely cause: </span>{aiNarrative.explanation.likelyCause}
                      </div>
                      <div className="text-[11px] leading-4 text-muted-foreground">
                        <span className="font-medium">Recommendation: </span>{aiNarrative.explanation.recommendedAction}
                      </div>
                    </div>
                  )}
                  {aiNarrative.status === "fallback" && (
                    <div className="space-y-2">
                      <Badge variant="secondary" className="text-[9px]">Deterministic fallback</Badge>
                      <div className="text-xs leading-5 text-muted-foreground">
                        {finding.evidence.join(" ")}
                      </div>
                      <div className="text-[11px] leading-4 text-muted-foreground">
                        <span className="font-medium">Likely cause: </span>{finding.likelyCause}
                      </div>
                      <div className="text-[11px] leading-4 text-muted-foreground">
                        <span className="font-medium">Recommendation: </span>{finding.recommendedAction}
                      </div>
                      <div className="text-[10px] text-muted-foreground">AI provider not configured. Showing deterministic evidence.</div>
                    </div>
                  )}
                  {aiNarrative.status === "idle" && (
                    <div className="text-xs text-muted-foreground">AI explanation will appear automatically when a finding is detected.</div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Bottom row: trend chart + alerts + maintenance + events */}
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Condition score over time</CardTitle>
              <CardDescription>Health score computed by the detection engine for each reading</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex h-36 items-end gap-2 border-b border-border">
                {healthTrend.map(({ score, timestamp }) => (
                  <div key={timestamp} className="flex h-full flex-1 items-end justify-center">
                    <div
                      className={`w-full max-w-10 rounded-t-md transition-all duration-500 ${score < 80 ? "bg-amber-500" : score < 90 ? "bg-sky-500/60" : "bg-emerald-500/50"}`}
                      style={{ height: `${Math.max(score, 4)}%` }}
                      title={`${timestamp.slice(11, 16)}: ${score}`}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
                {healthTrend.map((reading) => <span key={reading.timestamp}>{reading.timestamp.slice(11, 16)}</span>)}
              </div>
            </CardContent>
          </Card>

          {/* Active alerts */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Active alerts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {activeAlertCodes.length > 0 ? (
                <Link href="/diagnostics" className="block rounded-lg border border-border p-3 transition hover:border-emerald-500/30">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold">{finding.title}</div>
                    <Badge variant={finding.severity === "warning" ? "warning" : "secondary"} className="text-[9px]">
                      {finding.severity}
                    </Badge>
                  </div>
                  <div className="mt-1 text-[11px] leading-4 text-muted-foreground">{finding.evidence.join(" ")}</div>
                  <div className="mt-2 flex items-center gap-1 text-xs text-emerald-500">
                    See what's happening <ArrowRight className="h-3 w-3" />
                  </div>
                </Link>
              ) : (
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-muted-foreground">
                  {started
                    ? "No active alert. The detection engine is monitoring the data stream."
                    : "No active alert. Start the demo to begin live monitoring."}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {/* Maintenance card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Wrench className="h-4 w-4 text-sky-500" /> Maintenance
              </CardTitle>
            </CardHeader>
            <CardContent>
              {workOrders.length > 0 ? workOrders.map((task) => (
                <Link key={task.id} href="/maintenance" className="mb-2 flex flex-col gap-3 rounded-lg border border-border p-4 transition hover:border-emerald-500/30 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground">{task.id}</span>
                      <Badge variant="warning" className="text-[9px]">{task.priority} priority</Badge>
                    </div>
                    <div className="mt-1 text-sm font-semibold">{task.title}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{task.assignee ?? "Unassigned"} · {task.scheduledWindow ?? "No window scheduled"}</div>
                  </div>
                  <span className="flex items-center gap-1 text-xs text-emerald-500">
                    View task · {task.status.replaceAll("_", " ")} <ChevronRight className="h-3 w-3" />
                  </span>
                </Link>
              )) : (
                <div className="rounded-lg border border-border p-4 text-xs text-muted-foreground">
                  {canCreateTask
                    ? "A deterioration warning is active. Create an inspection task from this finding."
                    : "No inspection task needed. Tasks are created automatically when a warning is detected."}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Event timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Event timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {events.length ? events.slice(0, 6).map((event) => (
                  <div key={event.id} className="grid grid-cols-[48px_1fr] gap-3 text-xs">
                    <span className="font-mono text-muted-foreground">{event.timestamp.slice(11, 16)}</span>
                    <div className="font-medium">{event.message}</div>
                  </div>
                )) : <div className="text-xs text-muted-foreground">
                  {started
                    ? "Events will appear as the data stream flows."
                    : "Start the demo to build an event timeline."}
                </div>}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </AppShell>
  );
}
