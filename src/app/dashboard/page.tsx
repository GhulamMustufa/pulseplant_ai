"use client";

import Link from "next/link";
import { Activity, AlertTriangle, ArrowRight, Gauge, Radio, Thermometer, Wrench } from "lucide-react";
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
import { simulationStageLabel } from "@/lib/simulation";

export default function DashboardPage() {
  const {
    latest,
    finding,
    activeAlertCodes,
    connectivity,
    healthTrend,
    workOrders,
    events,
    stage,
    activeScenario,
  } = useAppState();
  const equipmentStatus = getEquipmentStatus(finding);
  const hasSensorDataIssue = finding.code === "DATA_QUALITY" || finding.code === "INVALID_SENSOR_VALUES";
  const sensorConnection =
    latest.linkMode === "disconnected" || connectivity === "disconnected"
      ? "Disconnected"
      : hasSensorDataIssue
        ? "Sensor data issue"
        : connectivity === "paused"
          ? "Paused"
          : "Connected";

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs text-muted-foreground">{PULSEPLANT_ASSET.building}</div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">Building Overview</h1>
          </div>
          <div className="text-xs text-muted-foreground">
            {PULSEPLANT_ASSET.name} · {PULSEPLANT_ASSET.location} · Scenario reading {latest.timestamp.slice(11, 19)}
          </div>
          <div className="mt-2 flex gap-2">
            <Badge variant="secondary">SIMULATED DATA</Badge>
            <Badge variant="outline">{simulationStageLabel(stage)} · {activeScenario}</Badge>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.1fr_1.9fr]">
          <Card className="border-amber-500/25">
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
                  className={`h-full rounded-full ${finding.healthStatus === "healthy" ? "bg-emerald-500" : finding.healthStatus === "unknown" ? "bg-muted-foreground" : "bg-amber-500"}`}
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
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Current readings</CardTitle>
                <Link href="/equipment" className="text-xs text-emerald-500 hover:underline">
                  View pump details <ArrowRight className="inline h-3 w-3" />
                </Link>
              </div>
              <CardDescription>Latest simulated equipment readings</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  [Thermometer, "Temperature", `${latest.temperatureC?.toFixed(1) ?? "—"}°C`, `Example baseline ${PUMP_BASELINE.temperatureC}°C`, "text-orange-500"],
                  [Activity, "Vibration", `${latest.vibrationMmS?.toFixed(1) ?? "—"} mm/s`, `Example baseline ${PUMP_BASELINE.vibrationMmS} mm/s`, "text-amber-500"],
                  [Gauge, "Power", `${latest.powerKw?.toFixed(1) ?? "—"} kW`, `Example baseline ${PUMP_BASELINE.powerKw} kW`, "text-sky-500"],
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
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Pump condition over time</CardTitle>
              <CardDescription>Illustrative condition score across the last six reading periods</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex h-36 items-end gap-3 border-b border-border">
                {healthTrend.map(({ score, timestamp }, index) => (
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

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Recent warnings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {activeAlertCodes.length > 0 ? (
                <div className="rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold">{finding.title}</div>
                    <Badge variant={finding.severity === "warning" ? "warning" : "secondary"} className="text-[9px]">
                      {finding.severity}
                    </Badge>
                  </div>
                  <div className="mt-1 text-[11px] leading-4 text-muted-foreground">{finding.evidence.join(" ")}</div>
                  <Link href="/diagnostics" className="mt-3 flex items-center gap-1 text-xs text-emerald-500 hover:underline">
                    See what's happening <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ) : (
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-muted-foreground">
                  No active repeated alert. Continue routine monitoring.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Wrench className="h-4 w-4 text-sky-500" /> Current maintenance
              </CardTitle>
            </CardHeader>
            <CardContent>
              {workOrders.length > 0 ? workOrders.map((task) => (
                <div key={task.id} className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground">{task.id}</span>
                      <Badge variant="warning" className="text-[9px]">{task.priority} priority</Badge>
                    </div>
                    <div className="mt-1 text-sm font-semibold">{task.title}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{task.assignee ?? "Unassigned"} · {task.scheduledWindow ?? "No window scheduled"}</div>
                  </div>
                  <Link href="/maintenance">
                    <Button variant="outline" size="sm">View task · {task.status.replaceAll("_", " ")}</Button>
                  </Link>
                </div>
              )) : (
                <div className="rounded-lg border border-border p-4 text-xs text-muted-foreground">
                  No inspection task has been created. Tasks are created from an active finding after human review.
                </div>
              )}
            </CardContent>
          </Card>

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
                )) : <div className="text-xs text-muted-foreground">Simulation events will appear here as the scenario advances.</div>}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </AppShell>
  );
}
