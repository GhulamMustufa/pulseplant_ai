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
import { ReadingTile } from "@/components/dashboard/ReadingTile";
import { PULSEPLANT_ASSET, PUMP_BASELINE } from "@/lib/demo-data";
import { useAppState } from "@/lib/app-state";
import { simulationStageLabel } from "@/lib/simulation";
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
  warningThreshold: number;
  unit: string;
  color: string;
}) {
  const { readings } = useAppState();
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{title}</CardTitle>
        <CardDescription className="text-[10px]">
          Baseline {baseline} {unit} · Warning {warningThreshold} {unit}
        </CardDescription>
      </CardHeader>
      <CardContent className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={readings}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
            <XAxis dataKey="timestamp" tick={{ fontSize: 9 }} tickFormatter={(v) => (typeof v === "string" ? v.slice(11, 16) : "")} />
            <YAxis tick={{ fontSize: 9 }} width={30} />
            <Tooltip
              contentStyle={{ fontSize: "11px", borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
              labelFormatter={(v) => (typeof v === "string" ? v.slice(11, 19) : "")}
            />
            <ReferenceLine y={baseline} stroke="#94a3b8" strokeDasharray="4 4" />
            <ReferenceLine y={warningThreshold} stroke="#f59e0b" strokeDasharray="2 2" />
            <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2.5} dot={{ r: 2 }} isAnimationActive />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export default function EquipmentPage() {
  const { latest, finding, connectivity, stage, activeScenario, started, streaming } = useAppState();

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        {/* Compact header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground">{PULSEPLANT_ASSET.name} · {PULSEPLANT_ASSET.description}</div>
            <h1 className="mt-0.5 text-lg font-bold tracking-tight">Pump Details</h1>
          </div>
          <div className="flex items-center gap-2">
            {streaming && (
              <span className="flex items-center gap-1 text-[10px] text-sky-500">
                <Radio className="h-3 w-3 animate-pulse" /> streaming
              </span>
            )}
            <Badge variant="secondary" className="text-[9px]">
              {scenarioLabels[activeScenario as keyof typeof scenarioLabels] ?? activeScenario} · {simulationStageLabel(stage)}
            </Badge>
          </div>
        </div>

        {/* Asset badge row — replaces the 4-row key-value list */}
        <div className="mb-4 flex flex-wrap gap-2">
          <Badge variant="outline" className="text-[9px]">{PULSEPLANT_ASSET.manufacturer} {PULSEPLANT_ASSET.model}</Badge>
          <Badge variant="outline" className="text-[9px]">{PULSEPLANT_ASSET.location}</Badge>
          <Badge variant="outline" className="text-[9px]">
            {connectivity === "disconnected" ? "Disconnected" : "Connected"} · {latest.timestamp.slice(11, 19)}
          </Badge>
          <Badge variant={latest.pumpState === "stopped" ? "warning" : "success"} className="text-[9px]">
            {latest.pumpState === "stopped" ? "Stopped" : latest.pumpState === "starting" ? "Starting" : "Running"}
          </Badge>
        </div>

        {/* 3 reading tiles — same visual language as dashboard */}
        <div className="mb-4 grid grid-cols-3 gap-3">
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

        {/* 3 sensor history charts — the main visual content */}
        <div className="grid gap-3 lg:grid-cols-3">
          <SensorChart title="Temperature history" dataKey="temperatureC" baseline={PUMP_BASELINE.temperatureC} warningThreshold={38.5} unit="°C" color="#f97316" />
          <SensorChart title="Vibration history" dataKey="vibrationMmS" baseline={PUMP_BASELINE.vibrationMmS} warningThreshold={3} unit="mm/s" color="#f59e0b" />
          <SensorChart title="Power history" dataKey="powerKw" baseline={PUMP_BASELINE.powerKw} warningThreshold={19} unit="kW" color="#38bdf8" />
        </div>

        {/* Context row — compact, no text paragraphs */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-3">
            <div className="text-[10px] text-muted-foreground">Cooling load</div>
            <div className="mt-1 text-lg font-bold tabular-nums">{latest.coolingLoadPercent}%</div>
          </div>
          <div className="rounded-lg border border-border bg-card p-3">
            <div className="text-[10px] text-muted-foreground">Ambient temp</div>
            <div className="mt-1 text-lg font-bold tabular-nums">{latest.ambientTemperatureC?.toFixed(1) ?? "—"}°C</div>
            {finding.code === "HEATWAVE_LOAD" && (
              <div className="text-[9px] text-amber-500">Heatwave context</div>
            )}
          </div>
          <Link href="/diagnostics" className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 transition hover:bg-emerald-500/10">
            <span className="text-xs font-medium text-emerald-500">View finding</span>
            <ArrowRight className="h-4 w-4 text-emerald-500" />
          </Link>
        </div>
      </main>
    </AppShell>
  );
}
