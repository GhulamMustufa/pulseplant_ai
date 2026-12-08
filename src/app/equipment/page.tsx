"use client";

import { Activity, ArrowRight, Gauge, Radio, Thermometer } from "lucide-react";
import Link from "next/link";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { PULSEPLANT_ASSET, PUMP_BASELINE } from "@/lib/demo-data";
import { useAppState } from "@/lib/app-state";
import { getStageGuidance, simulationStageLabel } from "@/lib/simulation";
import { scenarioLabels } from "@/lib/plain-language";

function SensorChart({
  title,
  dataKey,
  baseline,
  warningThreshold,
  unit,
  color,
}: {
  title: string;
  dataKey: "temperatureC" | "vibrationMmS" | "powerKw";
  baseline: number;
  warningThreshold?: number;
  unit: string;
  color: string;
}) {
  const { readings } = useAppState();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{title}</CardTitle>
        <CardDescription>Baseline: {baseline} {unit}{warningThreshold ? ` · Warning: ${warningThreshold} ${unit}` : ""}</CardDescription>
      </CardHeader>
      <CardContent className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={readings}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
            <XAxis dataKey="timestamp" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} width={34} />
            <Tooltip />
            <ReferenceLine y={baseline} stroke="#94a3b8" strokeDasharray="4 4" />
            {warningThreshold && <ReferenceLine y={warningThreshold} stroke="#f59e0b" strokeDasharray="2 2" />}
            <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export default function EquipmentPage() {
  const { latest, finding, connectivity, events, stage, activeScenario, started, streaming, workOrder, recoveryStatus, readings } = useAppState();
  const guidance = getStageGuidance(stage, started, workOrder?.status, recoveryStatus);

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6">
          <div className="text-xs text-muted-foreground">{PULSEPLANT_ASSET.building}</div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Pump Details</h1>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <Badge variant="secondary">SIMULATED DATA · Illustrative example readings</Badge>
            <Badge variant="outline">{scenarioLabels[activeScenario as keyof typeof scenarioLabels] ?? activeScenario} · {simulationStageLabel(stage)}</Badge>
            {streaming && <Badge variant="success"><span className="mr-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> Live streaming</Badge>}
          </div>
        </div>

        {/* Stage guidance banner */}
        <div className="mb-4 rounded-lg border border-border bg-card/40 p-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">{guidance.shortMessage}</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-xs text-muted-foreground">Next: {guidance.nextAction}</span>
          </div>
          <div className="mt-1 text-xs leading-5 text-muted-foreground">{guidance.explanation}</div>
        </div>

        <div className="grid gap-4 lg:grid-cols-4">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardDescription>Pump information</CardDescription>
              <CardTitle className="text-base">{PULSEPLANT_ASSET.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Pump</span><span>{PULSEPLANT_ASSET.description}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Plant room</span><span>{PULSEPLANT_ASSET.location}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Manufacturer</span><span>{PULSEPLANT_ASSET.manufacturer}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Model</span><span>{PULSEPLANT_ASSET.model}</span></div>
            </CardContent>
          </Card>

          {[
            [Thermometer, "Temperature", `${latest.temperatureC?.toFixed(1) ?? "—"}°C`, finding.healthStatus === "unknown" ? "Sensor evidence unavailable" : "Compared with baseline"],
            [Activity, "Vibration", `${latest.vibrationMmS?.toFixed(1) ?? "—"} mm/s`, finding.healthStatus === "unknown" ? "Sensor evidence unavailable" : "Compared with baseline"],
            [Gauge, "Power", `${latest.powerKw?.toFixed(1) ?? "—"} kW`, finding.healthStatus === "unknown" ? "Sensor evidence unavailable" : "Compared with baseline"],
          ].map(([Icon, label, value, detail]) => {
            const ReadingIcon = Icon as typeof Thermometer;
            return (
              <Card key={label as string}>
                <CardHeader>
                  <CardDescription className="flex items-center gap-2">
                    <ReadingIcon className="h-4 w-4 text-emerald-500" /> {label as string}
                  </CardDescription>
                  <CardTitle className="text-2xl">{value as string}</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">{detail as string}</CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <SensorChart title="Temperature history" dataKey="temperatureC" baseline={PUMP_BASELINE.temperatureC} warningThreshold={38.5} unit="°C" color="#f97316" />
          <SensorChart title="Vibration history" dataKey="vibrationMmS" baseline={PUMP_BASELINE.vibrationMmS} warningThreshold={3} unit="mm/s" color="#f59e0b" />
          <SensorChart title="Power history" dataKey="powerKw" baseline={PUMP_BASELINE.powerKw} warningThreshold={19} unit="kW" color="#38bdf8" />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">What is happening around the pump</CardTitle>
              <CardDescription>Normal operating conditions and simulated sensor connection</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              {[
                ["Cooling load", `${latest.coolingLoadPercent}%`, "Elevated"],
                ["Ambient", `${latest.ambientTemperatureC?.toFixed(1) ?? "—"}°C`, finding.code === "HEATWAVE_LOAD" ? "Heatwave context" : "Operating context"],
                [
                  "Pump state",
                  latest.pumpState === "stopped" ? "Stopped" : latest.pumpState === "starting" ? "Starting" : "Running",
                  latest.pumpState === "stopped" ? "Power or stop event" : latest.pumpState === "starting" ? "Startup in progress" : "Operating",
                ],
              ].map(([label, value, detail]) => (
                <div key={label} className="rounded-lg border border-border p-3">
                  <div className="text-xs text-muted-foreground">{label}</div>
                  <div className="mt-1 font-semibold">{value}</div>
                  <div className="mt-1 text-[10px] text-muted-foreground">{detail}</div>
                </div>
              ))}
              <div className="sm:col-span-3 flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs">
                <span className="flex items-center gap-2"><Radio className="h-4 w-4 text-emerald-500" /> Sensors receiving data</span>
                <Badge variant={connectivity === "disconnected" ? "secondary" : "success"}>
                  {connectivity === "disconnected" ? "Disconnected" : finding.healthStatus === "unknown" ? "Insufficient" : "Fresh"} · {latest.timestamp.slice(11, 19)}
                </Badge>
              </div>
              <div className="sm:col-span-3 flex items-center gap-4 text-xs">
                <Link href="/diagnostics" className="flex items-center gap-1 text-emerald-500 hover:underline">
                  See what's happening <ArrowRight className="h-3 w-3" />
                </Link>
                {finding.code === "PUMP_DETERIORATION" && (
                  <Link href="/maintenance" className="flex items-center gap-1 text-emerald-500 hover:underline">
                    Open maintenance <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Event timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {events.length ? events.slice(0, 6).map((event) => (
                <div key={event.id} className="grid grid-cols-[44px_1fr] gap-2 text-xs">
                  <span className="font-mono text-muted-foreground">{event.timestamp.slice(11, 16)}</span>
                  <div className="font-medium">{event.message}</div>
                </div>
              )) : <div className="text-xs text-muted-foreground">Simulation events will appear here as the scenario advances.</div>}
            </CardContent>
          </Card>
        </div>
      </main>
    </AppShell>
  );
}
