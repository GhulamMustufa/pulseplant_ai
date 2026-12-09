"use client";

import { Activity, ArrowRight, Boxes, ChevronRight, Gauge, Radio, Thermometer, TrendingUp, AlertTriangle, CheckCircle2, Wrench, History, Zap, WifiOff, Database } from "lucide-react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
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
import { DependencyGraph } from "@/components/dashboard/DependencyGraph";
import { NetworkMonitor } from "@/components/dashboard/NetworkMonitor";
import { PULSEPLANT_ASSET, PUMP_BASELINE } from "@/lib/demo-data";
import { useAppState } from "@/lib/app-state";
import { simulationStageLabel } from "@/lib/simulation";
import { scenarioLabels } from "@/lib/plain-language";
import { EQUIPMENT_TYPE_LABELS } from "@/lib/equipment";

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
          <AreaChart data={readings}>
            <defs>
              <linearGradient id={`grad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
            <XAxis dataKey="timestamp" tick={{ fontSize: 9 }} tickFormatter={(v) => (typeof v === "string" ? v.slice(11, 16) : "")} />
            <YAxis tick={{ fontSize: 9 }} width={30} />
            <Tooltip
              contentStyle={{ fontSize: "11px", borderRadius: "8px", border: "1px solid hsl(var(--border))" }}
              labelFormatter={(v) => (typeof v === "string" ? v.slice(11, 19) : "")}
            />
            <ReferenceLine y={baseline} stroke="#94a3b8" strokeDasharray="4 4" label={{ value: "baseline", fontSize: 8, fill: "#94a3b8" }} />
            <ReferenceLine y={warningThreshold} stroke="#f59e0b" strokeDasharray="2 2" label={{ value: "warning", fontSize: 8, fill: "#f59e0b" }} />
            <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2.5} fill={`url(#grad-${dataKey})`} dot={{ r: 2 }} isAnimationActive />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export default function EquipmentPage() {
  const {
    latest,
    finding,
    connectivity,
    stage,
    activeScenario,
    started,
    streaming,
    readings,
    equipmentGraph,
    selectedEquipmentId,
    selectEquipment,
    faultClassification,
    dataQuality,
  } = useAppState();

  // Determine the currently focused equipment for the detail view
  const focusedEquipment = selectedEquipmentId
    ? equipmentGraph.nodes.find((n) => n.id === selectedEquipmentId)
    : equipmentGraph.nodes.find((n) => n.isPrimaryAsset);
  const isPrimaryPump = focusedEquipment?.isPrimaryAsset ?? false;

  // Anomaly indicators derived from actual sensor data
  const anomalies: Array<{ metric: string; value: string; status: "normal" | "elevated" | "warning" }> = [];
  if (latest.vibrationMmS !== null) {
    anomalies.push({
      metric: "Vibration",
      value: `${latest.vibrationMmS.toFixed(1)} mm/s`,
      status: latest.vibrationMmS >= 3.0 ? "warning" : latest.vibrationMmS > 2.7 ? "elevated" : "normal",
    });
  }
  if (latest.powerKw !== null) {
    anomalies.push({
      metric: "Power",
      value: `${latest.powerKw.toFixed(1)} kW`,
      status: latest.powerKw >= 19.0 ? "warning" : latest.powerKw > 18.8 ? "elevated" : "normal",
    });
  }
  if (latest.temperatureC !== null) {
    anomalies.push({
      metric: "Temperature",
      value: `${latest.temperatureC.toFixed(1)} °C`,
      status: latest.temperatureC >= 38.5 ? "warning" : latest.temperatureC > 38.2 ? "elevated" : "normal",
    });
  }

  // Failure risk assessment based on finding
  const failureRisk = finding.healthStatus === "warning" ? "Elevated" : finding.healthStatus === "critical" ? "High" : "Low";
  const riskColor = failureRisk === "High" ? "text-rose-500" : failureRisk === "Elevated" ? "text-amber-500" : "text-emerald-500";

  // Operating history from actual readings
  const operatingHistory = readings.slice(-8).map((r) => ({
    time: r.timestamp.slice(11, 16),
    temp: r.temperatureC,
    vibration: r.vibrationMmS,
    power: r.powerKw,
  }));

  return (
    <AppShell>
      <main id="main-content" className="flex-1 px-4 py-4 sm:px-6">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground">
              {focusedEquipment?.name ?? PULSEPLANT_ASSET.name} · {EQUIPMENT_TYPE_LABELS[focusedEquipment?.type ?? "pump"]}
            </div>
            <h1 className="mt-0.5 text-lg font-bold tracking-tight">Equipment Intelligence</h1>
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

        {/* Equipment identity bar */}
        <div className="mb-4 flex flex-wrap gap-2">
          <Badge variant="outline" className="text-[9px]">{focusedEquipment?.specs.manufacturer} {focusedEquipment?.specs.model}</Badge>
          <Badge variant="outline" className="text-[9px]">{focusedEquipment?.specs.location}</Badge>
          <Badge variant="outline" className="text-[9px]">S/N: {focusedEquipment?.specs.serialNumber}</Badge>
          <Badge variant="outline" className="text-[9px]">Installed: {focusedEquipment?.specs.installDate}</Badge>
          <Badge variant={latest.pumpState === "stopped" ? "warning" : "success"} className="text-[9px]">
            {latest.pumpState === "stopped" ? "Stopped" : latest.pumpState === "starting" ? "Starting" : "Running"}
          </Badge>
          <Badge variant={connectivity === "disconnected" ? "warning" : "outline"} className="text-[9px]">
            {connectivity === "disconnected" ? "Disconnected" : "Connected"} · {latest.timestamp.slice(11, 19)}
          </Badge>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_0.6fr]">
          {/* Left: Sensor data + charts */}
          <div className="space-y-4">
            {/* Reading tiles */}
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

            {/* Sensor history charts */}
            <div className="grid gap-3 lg:grid-cols-3">
              <SensorChart title="Temperature history" dataKey="temperatureC" baseline={PUMP_BASELINE.temperatureC} warningThreshold={38.5} unit="°C" color="#f97316" />
              <SensorChart title="Vibration history" dataKey="vibrationMmS" baseline={PUMP_BASELINE.vibrationMmS} warningThreshold={3} unit="mm/s" color="#f59e0b" />
              <SensorChart title="Power history" dataKey="powerKw" baseline={PUMP_BASELINE.powerKw} warningThreshold={19} unit="kW" color="#38bdf8" />
            </div>

            {/* Operating history table */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <History className="h-4 w-4 text-sky-500" /> Operating History
                </CardTitle>
                <CardDescription className="text-[10px]">Recent sensor readings from the live simulation</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-[10px]">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="pb-1.5 text-left font-medium">Time</th>
                        <th className="pb-1.5 text-right font-medium">Temp (°C)</th>
                        <th className="pb-1.5 text-right font-medium">Vibration (mm/s)</th>
                        <th className="pb-1.5 text-right font-medium">Power (kW)</th>
                        <th className="pb-1.5 text-right font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {operatingHistory.reverse().map((row, i) => (
                        <tr key={i} className="border-b border-border/40">
                          <td className="py-1.5 font-mono">{row.time}</td>
                          <td className="py-1.5 text-right tabular-nums">{row.temp?.toFixed(1) ?? "—"}</td>
                          <td className={`py-1.5 text-right tabular-nums ${(row.vibration ?? 0) >= 3.0 ? "text-amber-500 font-semibold" : ""}`}>
                            {row.vibration?.toFixed(1) ?? "—"}
                          </td>
                          <td className={`py-1.5 text-right tabular-nums ${(row.power ?? 0) >= 19.0 ? "text-amber-500 font-semibold" : ""}`}>
                            {row.power?.toFixed(1) ?? "—"}
                          </td>
                          <td className="py-1.5 text-right">
                            <span className={`inline-block h-1.5 w-1.5 rounded-full ${(row.vibration ?? 0) >= 3.0 ? "bg-amber-500" : "bg-emerald-500"}`} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right: Intelligence panel */}
          <div className="space-y-4">
            {/* Health & risk summary */}
            <Card className={finding.healthStatus === "warning" ? "border-amber-500/20" : "border-emerald-500/20"}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Health & Risk Assessment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border p-3">
                    <div className="text-[9px] text-muted-foreground">Health Score</div>
                    <div className={`mt-1 text-2xl font-bold tabular-nums ${
                      finding.healthStatus === "warning" ? "text-amber-500" : finding.healthStatus === "healthy" ? "text-emerald-500" : "text-muted-foreground"
                    }`}>
                      {finding.healthStatus === "unknown" ? "—" : finding.healthScore}
                    </div>
                    <div className="text-[9px] text-muted-foreground">{finding.healthStatus}</div>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <div className="text-[9px] text-muted-foreground">Failure Risk</div>
                    <div className={`mt-1 text-2xl font-bold ${riskColor}`}>{failureRisk}</div>
                    <div className="text-[9px] text-muted-foreground">Uncertainty: {finding.uncertainty}</div>
                  </div>
                </div>

                {/* Anomaly indicators */}
                <div>
                  <div className="mb-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Anomaly Indicators</div>
                  <div className="space-y-1.5">
                    {anomalies.map((a) => (
                      <div key={a.metric} className="flex items-center justify-between rounded-md border border-border/60 px-2.5 py-1.5">
                        <span className="text-[11px] text-muted-foreground">{a.metric}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold tabular-nums">{a.value}</span>
                          {a.status === "warning" ? (
                            <AlertTriangle className="h-3 w-3 text-amber-500" />
                          ) : a.status === "elevated" ? (
                            <TrendingUp className="h-3 w-3 text-sky-500" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Context row */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-border p-2.5">
                    <div className="text-[9px] text-muted-foreground">Cooling load</div>
                    <div className="mt-0.5 text-sm font-bold tabular-nums">{latest.coolingLoadPercent}%</div>
                  </div>
                  <div className="rounded-lg border border-border p-2.5">
                    <div className="text-[9px] text-muted-foreground">Ambient temp</div>
                    <div className="mt-0.5 text-sm font-bold tabular-nums">{latest.ambientTemperatureC?.toFixed(1) ?? "—"}°C</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Maintenance recommendation */}
            <Card className={finding.code !== "HEALTHY" && finding.code !== "NO_TELEMETRY" ? "border-amber-500/20" : "border-border"}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Wrench className="h-4 w-4 text-amber-500" /> Maintenance Recommendation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-[11px] leading-5 text-foreground">{finding.recommendedAction}</p>
                {finding.illustrativeRiskWindow && (
                  <div className="mt-2 flex items-center gap-1.5 text-[9px] text-muted-foreground">
                    <Zap className="h-3 w-3" /> {finding.illustrativeRiskWindow}
                  </div>
                )}
                <Link href="/diagnostics" className="mt-3 flex items-center gap-1 text-[10px] font-medium text-emerald-500 hover:underline">
                  View full diagnostic <ArrowRight className="h-3 w-3" />
                </Link>
              </CardContent>
            </Card>

            {/* Phase 3: Fault classification banner */}
            {faultClassification && faultClassification.category !== "none" && faultClassification.category !== "mechanical" && (
              <Card className={`border ${
                faultClassification.category === "network" ? "border-rose-500/20 bg-rose-500/5" :
                faultClassification.category === "sensor" ? "border-violet-500/20 bg-violet-500/5" :
                "border-sky-500/20 bg-sky-500/5"
              }`}>
                <CardContent className="flex items-start gap-3 p-3">
                  {faultClassification.category === "network" ? <WifiOff className="h-4 w-4 shrink-0 text-rose-500" /> :
                   faultClassification.category === "sensor" ? <Activity className="h-4 w-4 shrink-0 text-violet-500" /> :
                   <Database className="h-4 w-4 shrink-0 text-sky-500" />}
                  <div>
                    <div className="text-[10px] font-bold">{faultClassification.label}</div>
                    <p className="text-[10px] leading-3 text-muted-foreground">{faultClassification.description}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Link to Digital Twin */}
            <Link href="/digital-twin">
              <Card className="group flex items-center gap-3 border-emerald-500/20 p-3 transition hover:border-emerald-500/40">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12">
                  <Boxes className="h-4 w-4 text-emerald-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold">View in Digital Twin</div>
                  <div className="text-[10px] text-muted-foreground">3D interactive equipment view</div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1" />
              </Card>
            </Link>
          </div>
        </div>

        {/* Phase 3: Network monitor */}
        {started && (
          <div className="mt-4">
            <NetworkMonitor compact />
          </div>
        )}

        {/* Dependency graph */}
        <div className="mt-4">
          <DependencyGraph
            graph={equipmentGraph}
            selectedId={selectedEquipmentId}
            onSelect={selectEquipment}
          />
        </div>
      </main>
    </AppShell>
  );
}
