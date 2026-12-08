"use client";

import Link from "next/link";
import { Activity, AlertTriangle, ArrowRight, Gauge, Radio, Thermometer, Wrench, Waves } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { AppShell } from "@/components/AppShell";
import {
  DEMO_EVENTS,
  DEMO_MAINTENANCE,
  PULSEPLANT_ASSET,
} from "@/lib/demo-data";
import { useAppState } from "@/lib/app-state";
import { getEquipmentStatus } from "@/lib/plain-language";

export default function DashboardPage() {
  const { latest, finding, activeAlertCodes, connectivity, readings } = useAppState();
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
                  [Thermometer, "Temperature", `${latest.temperatureC?.toFixed(1) ?? "—"}°C`, "Baseline 38°C", "text-orange-500"],
                  [Activity, "Vibration", `${latest.vibrationMmS?.toFixed(1) ?? "—"} mm/s`, "Baseline 2.4 mm/s", "text-amber-500"],
                  [Gauge, "Power", `${latest.powerKw?.toFixed(1) ?? "—"} kW`, "Baseline 18.6 kW", "text-sky-500"],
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
                {[94, 92, 88, 84, 81, 78].map((score, index) => (
                  <div key={score} className="flex h-full flex-1 items-end justify-center">
                    <div
                      className={`w-full max-w-12 rounded-t-md ${index === 5 ? "bg-amber-500" : "bg-emerald-500/50"}`}
                      style={{ height: `${score}%` }}
                      title={`${readings[index]?.timestamp.slice(11, 16) ?? "—"}: ${score}`}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
                {readings.map((reading) => <span key={reading.timestamp}>{reading.timestamp.slice(11, 16)}</span>)}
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
              {DEMO_MAINTENANCE.map((task) => (
                <div key={task.id} className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground">{task.id}</span>
                      <Badge variant="warning" className="text-[9px]">{task.priority}</Badge>
                    </div>
                    <div className="mt-1 text-sm font-semibold">{task.title}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{task.assignee} · {task.window}</div>
                  </div>
                  <Link href="/maintenance">
                    <Button variant="outline" size="sm">View work order</Button>
                  </Link>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent event timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {DEMO_EVENTS.map((event) => (
                  <div key={`${event.time}-${event.title}`} className="grid grid-cols-[48px_1fr] gap-3 text-xs">
                    <span className="font-mono text-muted-foreground">{event.time}</span>
                    <div>
                      <div className="font-medium">{event.title}</div>
                      <div className="text-muted-foreground">{event.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </AppShell>
  );
}
