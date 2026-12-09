"use client";

import { useState, lazy, Suspense } from "react";
import { ArrowRight, Boxes, Eye, Gauge, Maximize2, RotateCcw, Activity, Thermometer, Zap, Wrench, AlertTriangle, CheckCircle2, ChevronRight } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { NetworkMonitor } from "@/components/dashboard/NetworkMonitor";
import { useAppState } from "@/lib/app-state";
import { EQUIPMENT_TYPE_LABELS, EquipmentNode, getDownstream, getUpstream } from "@/lib/equipment";
import { simulationStageLabel } from "@/lib/simulation";

const DigitalTwinScene = lazy(() =>
  import("@/components/digital-twin/DigitalTwinScene").then((m) => ({ default: m.DigitalTwinScene }))
);

function EquipmentSelectionPanel({ node }: { node: EquipmentNode }) {
  const { equipmentGraph } = useAppState();
  const downstream = getDownstream(equipmentGraph, node.id);
  const upstream = getUpstream(equipmentGraph, node.id);

  const healthColor =
    node.metrics.healthStatus === "critical" ? "text-rose-500" :
    node.metrics.healthStatus === "warning" ? "text-amber-500" :
    node.metrics.healthStatus === "healthy" ? "text-emerald-500" : "text-muted-foreground";

  return (
    <Card className="border-emerald-500/15">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">{node.name}</CardTitle>
          <Badge variant={node.isSimulated ? "secondary" : "success"} className="text-[8px]">
            {node.isSimulated ? "SIM" : "PRIMARY"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Type & status */}
        <div className="grid grid-cols-2 gap-2 text-[10px]">
          <div className="rounded-lg border border-border p-2">
            <div className="text-muted-foreground">Type</div>
            <div className="font-medium">{EQUIPMENT_TYPE_LABELS[node.type]}</div>
          </div>
          <div className="rounded-lg border border-border p-2">
            <div className="text-muted-foreground">Status</div>
            <div className="font-medium capitalize">{node.status}</div>
          </div>
        </div>

        {/* Health score */}
        <div className="flex items-center justify-between rounded-lg border border-border p-3">
          <span className="text-[10px] text-muted-foreground">Health Score</span>
          <span className={`text-2xl font-bold tabular-nums ${healthColor}`}>
            {node.metrics.healthScore}
          </span>
        </div>

        {/* Sensor readings */}
        <div>
          <div className="mb-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Sensor Readings</div>
          <div className="grid grid-cols-2 gap-1.5">
            {node.metrics.temperatureC !== null && (
              <div className="flex items-center justify-between rounded-md border border-border/60 px-2 py-1.5">
                <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Thermometer className="h-3 w-3" /> Temp</span>
                <span className="text-[11px] font-semibold tabular-nums">{node.metrics.temperatureC.toFixed(1)}°C</span>
              </div>
            )}
            {node.metrics.vibrationMmS !== null && (
              <div className="flex items-center justify-between rounded-md border border-border/60 px-2 py-1.5">
                <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Activity className="h-3 w-3" /> Vibration</span>
                <span className="text-[11px] font-semibold tabular-nums">{node.metrics.vibrationMmS.toFixed(1)} mm/s</span>
              </div>
            )}
            {node.metrics.powerKw !== null && (
              <div className="flex items-center justify-between rounded-md border border-border/60 px-2 py-1.5">
                <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Zap className="h-3 w-3" /> Power</span>
                <span className="text-[11px] font-semibold tabular-nums">{node.metrics.powerKw.toFixed(1)} kW</span>
              </div>
            )}
            {node.metrics.flowRateLpm !== null && node.metrics.flowRateLpm !== undefined && (
              <div className="flex items-center justify-between rounded-md border border-border/60 px-2 py-1.5">
                <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Gauge className="h-3 w-3" /> Flow</span>
                <span className="text-[11px] font-semibold tabular-nums">{node.metrics.flowRateLpm} L/min</span>
              </div>
            )}
            {node.metrics.efficiencyPercent !== null && node.metrics.efficiencyPercent !== undefined && (
              <div className="flex items-center justify-between rounded-md border border-border/60 px-2 py-1.5">
                <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Activity className="h-3 w-3" /> Efficiency</span>
                <span className="text-[11px] font-semibold tabular-nums">{node.metrics.efficiencyPercent}%</span>
              </div>
            )}
            {node.metrics.coolingCapacityKw !== null && node.metrics.coolingCapacityKw !== undefined && (
              <div className="flex items-center justify-between rounded-md border border-border/60 px-2 py-1.5">
                <span className="flex items-center gap-1 text-[10px] text-muted-foreground"><Zap className="h-3 w-3" /> Cooling</span>
                <span className="text-[11px] font-semibold tabular-nums">{node.metrics.coolingCapacityKw} kW</span>
              </div>
            )}
          </div>
        </div>

        {/* Active anomalies */}
        {node.anomalies && node.anomalies.length > 0 && (
          <div>
            <div className="mb-1.5 text-[9px] font-semibold uppercase tracking-wider text-amber-500">Active Anomalies</div>
            <div className="space-y-1">
              {node.anomalies.map((anomaly, i) => (
                <div key={i} className="flex items-start gap-1.5 rounded-md border border-amber-500/20 bg-amber-500/5 px-2 py-1.5">
                  <AlertTriangle className="mt-0.5 h-2.5 w-2.5 shrink-0 text-amber-500" />
                  <span className="text-[10px] leading-3">{anomaly}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI diagnostic summary */}
        <div className="rounded-lg border border-violet-500/15 bg-violet-500/5 p-3">
          <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-wider text-violet-500">
            <Eye className="h-3 w-3" /> AI Diagnostic Summary
          </div>
          <p className="mt-1.5 text-[11px] leading-4 text-foreground">{node.diagnosticSummary}</p>
        </div>

        {/* Recommended inspection */}
        <div className="rounded-lg border border-border p-3">
          <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Wrench className="h-3 w-3" /> Recommended Inspection
          </div>
          <p className="mt-1.5 text-[11px] leading-4">{node.recommendedAction}</p>
        </div>

        {/* Dependencies */}
        <div className="grid grid-cols-2 gap-2 text-[10px]">
          <div className="rounded-md border border-border/60 p-2">
            <div className="text-muted-foreground">Upstream</div>
            <div className="mt-0.5 font-semibold">{upstream.length} connection{upstream.length !== 1 ? "s" : ""}</div>
          </div>
          <div className="rounded-md border border-border/60 p-2">
            <div className="text-muted-foreground">Downstream</div>
            <div className="mt-0.5 font-semibold">{downstream.length} connection{downstream.length !== 1 ? "s" : ""}</div>
          </div>
        </div>

        {/* Link to equipment detail */}
        {node.isPrimaryAsset && (
          <Link href="/equipment" className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2.5 transition hover:bg-emerald-500/10">
            <span className="text-[11px] font-medium text-emerald-500">View equipment detail</span>
            <ArrowRight className="h-3 w-3 text-emerald-500" />
          </Link>
        )}
        {node.isRootCause && (
          <Link href="/diagnostics" className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-amber-500/5 p-2.5 transition hover:bg-amber-500/10">
            <span className="text-[11px] font-medium text-amber-500">View full diagnostic</span>
            <ArrowRight className="h-3 w-3 text-amber-500" />
          </Link>
        )}
      </CardContent>
    </Card>
  );
}

export default function DigitalTwinPage() {
  const { equipmentGraph, selectedEquipmentId, selectEquipment, stage, finding } = useAppState();
  const [resetKey, setResetKey] = useState(0);

  const selectedNode = selectedEquipmentId
    ? equipmentGraph.nodes.find((n) => n.id === selectedEquipmentId)
    : null;

  const rootCauseNode = equipmentGraph.nodes.find((n) => n.isRootCause);
  const defaultNode = rootCauseNode ?? equipmentGraph.nodes.find((n) => n.isPrimaryAsset)!;

  return (
    <AppShell>
      <main id="main-content" className="flex-1 px-4 py-4 sm:px-6">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground">Plant Room B · Interactive 3D view</div>
            <h1 className="mt-0.5 text-lg font-bold tracking-tight">Digital Twin</h1>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-[9px]">{simulationStageLabel(stage)}</Badge>
            {finding.code !== "HEALTHY" && finding.code !== "NO_TELEMETRY" && (
              <Badge variant="warning" className="text-[9px]">Fault detected</Badge>
            )}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_0.35fr]">
          {/* 3D Canvas */}
          <div className="relative">
            <Card className="overflow-hidden p-0">
              <div className="relative h-[500px] w-full lg:h-[600px]">
                <Suspense fallback={
                  <div className="flex h-full items-center justify-center">
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
                      Loading 3D Digital Twin...
                    </div>
                  </div>
                }>
                  <DigitalTwinScene
                    key={resetKey}
                    graph={equipmentGraph}
                    selectedId={selectedEquipmentId}
                    onSelect={selectEquipment}
                  />
                </Suspense>

                {/* Overlay controls */}
                <div className="absolute right-3 top-3 flex flex-col gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setResetKey((k) => k + 1)}
                    className="bg-card/80 backdrop-blur"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset View
                  </Button>
                </div>

                {/* Instructions overlay */}
                <div className="absolute bottom-3 left-3 rounded-lg border border-border/60 bg-card/80 px-3 py-2 backdrop-blur">
                  <div className="text-[9px] text-muted-foreground">
                    <span className="font-semibold">Drag</span> to orbit · <span className="font-semibold">Scroll</span> to zoom · <span className="font-semibold">Right-drag</span> to pan · <span className="font-semibold">Click</span> equipment to select
                  </div>
                </div>

                {/* Equipment list overlay */}
                <div className="absolute left-3 top-3 flex flex-col gap-1">
                  {equipmentGraph.nodes.map((node) => (
                    <button
                      key={node.id}
                      onClick={() => selectEquipment(selectedEquipmentId === node.id ? null : node.id)}
                      className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[10px] font-medium backdrop-blur transition ${
                        selectedEquipmentId === node.id
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "border-border/60 bg-card/70 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${
                        node.metrics.healthStatus === "critical" ? "bg-rose-500" :
                        node.metrics.healthStatus === "warning" ? "bg-amber-500" :
                        node.metrics.healthStatus === "healthy" ? "bg-emerald-500" : "bg-muted-foreground"
                      }`} />
                      {node.name}
                      {node.isRootCause && <AlertTriangle className="h-2.5 w-2.5 text-amber-500" />}
                    </button>
                  ))}
                </div>
              </div>
            </Card>

            {/* Phase 3: Network monitor */}
            <div className="mt-3">
              <NetworkMonitor compact />
            </div>

            {/* Equipment status grid below the 3D view */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {equipmentGraph.nodes.map((node) => (
                <button
                  key={node.id}
                  onClick={() => selectEquipment(selectedEquipmentId === node.id ? null : node.id)}
                  className={`rounded-lg border p-2.5 text-left transition ${
                    selectedEquipmentId === node.id ? "border-emerald-500/40 bg-emerald-500/8" : "border-border hover:bg-muted/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-medium text-muted-foreground">{node.name}</span>
                    {node.isRootCause && <AlertTriangle className="h-2.5 w-2.5 text-amber-500" />}
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className={`text-lg font-bold tabular-nums ${
                      node.metrics.healthStatus === "critical" ? "text-rose-500" :
                      node.metrics.healthStatus === "warning" ? "text-amber-500" :
                      "text-emerald-500"
                    }`}>{node.metrics.healthScore}</span>
                    <span className={`text-[8px] uppercase ${
                      node.metrics.healthStatus === "critical" ? "text-rose-500" :
                      node.metrics.healthStatus === "warning" ? "text-amber-500" :
                      "text-emerald-500"
                    }`}>{node.metrics.healthStatus}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Selection panel */}
          <div className="space-y-3">
            {selectedNode ? (
              <EquipmentSelectionPanel node={selectedNode} />
            ) : (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted/50">
                    <Boxes className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold">Select Equipment</div>
                    <div className="mt-1 text-[10px] text-muted-foreground">
                      Click any equipment in the 3D view to see its details, sensor readings, and diagnostic summary.
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Default: show root cause or primary asset */}
            {!selectedNode && (
              <EquipmentSelectionPanel node={defaultNode} />
            )}

            {/* Quick links */}
            <Link href="/diagnostics" className="block">
              <Card className="group flex items-center gap-3 border-sky-500/15 p-3 transition hover:border-sky-500/30">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/12">
                  <Eye className="h-4 w-4 text-sky-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold">View Diagnostics</div>
                  <div className="text-[10px] text-muted-foreground">AI root cause analysis</div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1" />
              </Card>
            </Link>
            <Link href="/scenario-lab" className="block">
              <Card className="group flex items-center gap-3 border-amber-500/15 p-3 transition hover:border-amber-500/30">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/12">
                  <Activity className="h-4 w-4 text-amber-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold">Run Simulation</div>
                  <div className="text-[10px] text-muted-foreground">Cascading failure demo</div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1" />
              </Card>
            </Link>
          </div>
        </div>
      </main>
    </AppShell>
  );
}
