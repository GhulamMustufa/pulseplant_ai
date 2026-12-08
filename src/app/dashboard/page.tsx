"use client";

import Link from "next/link";
import { Activity, AlertTriangle, ArrowRight, ChevronRight, Gauge, Lightbulb, Radio, Thermometer, Wrench } from "lucide-react";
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

export default function DashboardPage() {
  const {
    latest,
    finding,
    activeAlertCodes,
    connectivity,
    healthTrend,
    workOrders,
    workOrder,
    events,
    stage,
    activeScenario,
    started,
    autoPlay,
    recoveryStatus,
    startScenario,
    nextStep,
    autoPlayScenario,
    pause,
    reset,
    createInspectionTask,
  } = useAppState();

  const equipmentStatus = getEquipmentStatus(finding);
  const guidance = getStageGuidance(stage, started, workOrder?.status, recoveryStatus);
  const hasSensorDataIssue = finding.code === "DATA_QUALITY" || finding.code === "INVALID_SENSOR_VALUES";
  const sensorConnection =
    latest.linkMode === "disconnected" || connectivity === "disconnected"
      ? "Disconnected"
      : hasSensorDataIssue
        ? "Sensor data issue"
        : connectivity === "paused"
          ? "Paused"
          : "Connected";

  const canAdvance =
    started &&
    activeScenario === "deterioration" &&
    ((stage === "healthy" || stage === "early-changes" || stage === "warning-detected") ||
      (stage === "repair" && workOrder?.status === "repair_complete"));

  const canCreateTask =
    ["warning-detected", "maintenance-action"].includes(stage) &&
    finding.code === "PUMP_DETERIORATION" &&
    !workOrder;

  const canAutoPlay =
    started &&
    !autoPlay &&
    activeScenario === "deterioration" &&
    stage !== "scenario-result" &&
    stage !== "recovery-verification" &&
    stage !== "maintenance-action";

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

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs text-muted-foreground">{PULSEPLANT_ASSET.building}</div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">Building Overview</h1>
            <div className="mt-1 text-xs text-muted-foreground">
              {PULSEPLANT_ASSET.name} · {PULSEPLANT_ASSET.location} · Reading {latest.timestamp.slice(11, 19)}
            </div>
          </div>
          <div className="mt-2 flex gap-2">
            <Badge variant="secondary">SIMULATED DATA</Badge>
            <Badge variant="outline">{simulationStageLabel(stage)} · {activeScenario}</Badge>
          </div>
        </div>

        {/* Guided Demo Panel — primary control centre */}
        <Card className={`mb-4 ${!started ? "border-emerald-500/25" : guidance.stageIndex >= 4 ? "border-sky-500/25" : guidance.stageIndex >= 2 ? "border-amber-500/25" : "border-border"}`}>
          <CardContent className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${conditionColor}/15`}>
                <Lightbulb className={`h-4 w-4 ${conditionTextColor}`} />
              </div>
              <div className="min-w-0 flex-1">
                <div className={`text-sm font-semibold ${conditionTextColor}`}>
                  {guidance.shortMessage}
                </div>
                <div className="mt-1 text-xs leading-5 text-muted-foreground">
                  {guidance.explanation}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
                  <span className="font-medium">Next action:</span>
                  <Badge variant={guidance.stageIndex >= 2 && guidance.stageIndex <= 3 ? "warning" : "secondary"} className="text-[9px]">
                    {guidance.nextAction}
                  </Badge>
                  {guidance.stageIndex >= 0 && (
                    <span>Stage {guidance.stageIndex + 1} of {guidance.totalStages}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Inline simulation controls */}
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {!started && (
                <Button size="sm" onClick={startScenario}>
                  Start Demo
                </Button>
              )}
              {started && canAdvance && (
                <Button size="sm" onClick={nextStep}>
                  Next Event
                </Button>
              )}
              {canCreateTask && (
                <Button size="sm" onClick={createInspectionTask}>
                  <Wrench className="h-3.5 w-3.5" /> Create Inspection Task
                </Button>
              )}
              {canAutoPlay && (
                <Button size="sm" variant="outline" onClick={autoPlayScenario}>
                  Auto Play
                </Button>
              )}
              {autoPlay && (
                <Button size="sm" variant="outline" onClick={pause}>
                  Pause
                </Button>
              )}
              {started && (
                <Button size="sm" variant="ghost" onClick={reset}>
                  Reset
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Stage progress bar */}
        {started && activeScenario === "deterioration" && (
          <div className="mb-4 flex items-center gap-1.5 rounded-lg border border-border bg-card/40 px-4 py-2.5">
            {["Healthy", "Changes", "Warning", "Action", "Repair", "Verify"].map((label, index) => {
              const isActive = guidance.stageIndex === index;
              const isPassed = guidance.stageIndex > index;
              return (
                <div key={label} className="flex flex-1 items-center">
                  <div className={`flex h-6 items-center justify-center rounded-full px-2 text-[10px] font-bold transition ${
                    isActive
                      ? "bg-amber-500 text-black"
                      : isPassed
                        ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                        : "border border-border text-muted-foreground"
                  }`}>
                    {index + 1}
                  </div>
                  <span className={`ml-1.5 hidden text-[10px] sm:inline ${isActive ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                    {label}
                  </span>
                  {index < 5 && <div className={`mx-1 h-px flex-1 ${isPassed ? "bg-emerald-500/30" : "bg-border"}`} />}
                </div>
              );
            })}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-[1.1fr_1.9fr]">
          {/* Pump condition card — clickable to diagnostics */}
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
                    className={`h-full rounded-full ${conditionColor}`}
                    style={{ width: `${finding.healthStatus === "unknown" ? 20 : finding.healthScore}%` }}
                  />
                </div>
                <div className="mt-3 text-xs text-muted-foreground">{equipmentStatus.detail}</div>
                <div className="mt-4 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Equipment status</span>
                  <span className="font-medium">{latest.pumpState === "stopped" ? "Stopped" : latest.pumpState === "starting" ? "Starting" : "Running"}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Sensor connection</span>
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

          {/* Current readings card — clickable to equipment */}
          <Link href="/equipment" className="group">
            <Card className="h-full transition group-hover:border-emerald-500/30">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Current readings</CardTitle>
                  <span className="text-xs text-emerald-500 opacity-0 transition group-hover:opacity-100">
                    View pump details <ArrowRight className="inline h-3 w-3" />
                  </span>
                </div>
                <CardDescription>Latest simulated equipment readings</CardDescription>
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
                        <div className="mt-2 text-xl font-bold">{value as string}</div>
                        <div className="mt-1 text-[10px] text-muted-foreground">{baseline as string}</div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Pump condition over time</CardTitle>
              <CardDescription>Illustrative condition score across recent reading periods</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex h-36 items-end gap-3 border-b border-border">
                {healthTrend.map(({ score, timestamp }) => (
                  <div key={timestamp} className="flex h-full flex-1 items-end justify-center">
                    <div
                      className={`w-full max-w-12 rounded-t-md ${score < 80 ? "bg-amber-500" : "bg-emerald-500/50"}`}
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

          {/* Active alerts / findings — clickable */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Recent warnings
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
                    ? "No active alert. Continue monitoring."
                    : "No active alert. Start the demo to see how alerts appear."}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {/* Maintenance card — clickable */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Wrench className="h-4 w-4 text-sky-500" /> Current maintenance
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
                    : "No inspection task has been created. Tasks appear after a sustained warning is detected."}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Event timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent event timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {events.length ? events.slice(0, 5).map((event) => (
                  <div key={event.id} className="grid grid-cols-[48px_1fr] gap-3 text-xs">
                    <span className="font-mono text-muted-foreground">{event.timestamp.slice(11, 16)}</span>
                    <div className="font-medium">{event.message}</div>
                  </div>
                )) : <div className="text-xs text-muted-foreground">
                  {started
                    ? "Events will appear as the scenario advances."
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
