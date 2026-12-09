"use client";

import { Brain, Boxes, Radio, Sparkles, TrendingUp, Wrench, AlertTriangle, ArrowRight, ArrowDown, Activity, Gauge, ChevronRight, RotateCcw, Play, Pause, Wifi } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ReasoningPipeline } from "@/components/dashboard/ReasoningPipeline";
import { ForecastSparkline } from "@/components/dashboard/ForecastSparkline";
import { DependencyGraph } from "@/components/dashboard/DependencyGraph";
import { NetworkMonitor } from "@/components/dashboard/NetworkMonitor";
import { useAppState } from "@/lib/app-state";
import { scenarioLabels } from "@/lib/plain-language";
import { DemoScenario, simulationStageLabel } from "@/lib/simulation";
import { buildReasoningTrace, buildTrendForecast } from "@/lib/reasoning";
import { getAffectedEquipment, EQUIPMENT_TYPE_LABELS } from "@/lib/equipment";

const scenarios: DemoScenario[] = [
  "deterioration",
  "heatwave",
  "startup-spike",
  "sensor-disconnection",
  "power-interruption",
  "internet-disconnection",
  "invalid-values",
  "insufficient-history",
];

const CASCADE_STEPS = [
  { label: "Normal Operation", description: "All equipment operating normally", color: "emerald" },
  { label: "Early Deterioration", description: "Pump develops abnormal vibration", color: "sky" },
  { label: "AI Detection", description: "PulsePlant detects the abnormal pattern", color: "sky" },
  { label: "Failure Propagation", description: "Reduced pump performance impacts cooling flow", color: "amber" },
  { label: "Downstream Impact", description: "Chiller and cooling infrastructure degrade", color: "amber" },
  { label: "Root Cause Identified", description: "Pump identified as original source", color: "violet" },
  { label: "Maintenance Recommended", description: "Inspect pump before escalation", color: "amber" },
  { label: "Recovery", description: "After maintenance, readings recover", color: "emerald" },
];

export default function ScenarioLabPage() {
  const {
    selectedScenario,
    activeScenario,
    started,
    streaming,
    stage,
    latest,
    finding,
    sampleCount,
    readings,
    deteriorationCycle,
    workOrder,
    aiNarrative,
    recoveryStatus,
    equipmentGraph,
    selectScenario,
    startScenario,
    createInspectionTask,
    verifyRecovery,
    pauseStream,
    resumeStream,
    reset,
    selectedEquipmentId,
    selectEquipment,
  } = useAppState();

  const reasoningTrace = buildReasoningTrace(readings, finding);
  const forecasts = buildTrendForecast(readings);
  const canCreateTask = stage === "warning-paused" && finding.code === "PUMP_DETERIORATION" && !workOrder;
  const isRecoveryReady = stage === "recovery-verification" && workOrder?.status === "repair_complete";
  const connectionStatus = latest.linkMode === "disconnected" ? "Disconnected" : started ? (streaming ? "Streaming" : "Paused") : "Ready";

  // Cascade simulation state
  const affectedEquipment = getAffectedEquipment(equipmentGraph, "CHW-P-02");
  const affectedNodes = equipmentGraph.nodes.filter((n) => affectedEquipment.includes(n.id));
  const rootCauseNode = equipmentGraph.nodes.find((n) => n.isRootCause);
  const isCascadeActive = finding.healthStatus === "warning" || finding.healthStatus === "critical";

  // Determine current cascade step
  const cascadeStepIndex = !started ? 0 :
    stage === "streaming" ? (finding.code === "HEALTHY" ? 1 : 2) :
    stage === "warning-paused" ? (affectedNodes.length > 0 ? 5 : 2) :
    stage === "repair-pending" ? 6 :
    stage === "recovery-verification" ? 7 :
    stage === "demo-complete" ? 7 : 0;

  return (
    <AppShell>
      <main id="main-content" className="flex-1 px-4 py-4 sm:px-6">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground">Judge demonstration console</div>
            <h1 className="mt-0.5 text-lg font-bold tracking-tight">Scenario Lab & Cascading Failure Simulation</h1>
          </div>
          <div className="flex items-center gap-2">
            {streaming && (
              <span className="flex items-center gap-1 text-[10px] text-sky-500">
                <Radio className="h-3 w-3 animate-pulse" /> streaming
              </span>
            )}
            <Badge variant="secondary" className="text-[9px]">{simulationStageLabel(stage)}</Badge>
            <Badge variant="secondary" className="text-[9px]">{sampleCount} readings</Badge>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[0.55fr_1.45fr]">
          {/* ═══ Left column: scenario picker + cascade timeline ═══ */}
          <div className="space-y-3">
            {/* Scenario picker */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Scenarios</CardTitle>
                <CardDescription className="text-[10px]">Select then start the demo</CardDescription>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {scenarios.map((scenario) => {
                  const isSelected = selectedScenario === scenario;
                  const isActive = started && activeScenario === scenario;
                  return (
                    <button
                      key={scenario}
                      onClick={() => selectScenario(scenario)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                        isSelected
                          ? "border-emerald-500/40 bg-emerald-500/8"
                          : "border-border hover:bg-muted/50"
                      }`}
                    >
                      <span className="font-medium">{scenarioLabels[scenario]}</span>
                      {isActive && (
                        <span className="flex items-center gap-1 text-[9px] text-sky-500">
                          <span className="h-1 w-1 animate-pulse rounded-full bg-sky-500" /> active
                        </span>
                      )}
                      {isSelected && !isActive && (
                        <Badge variant="success" className="text-[8px]">Selected</Badge>
                      )}
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {/* Start/pause/reset controls */}
            <div className="flex gap-2">
              {!started && (
                <Button size="lg" onClick={startScenario} className="flex-1 bg-emerald-600 from-emerald-600 to-teal-600">
                  <Play className="h-4 w-4" /> Start Demo
                </Button>
              )}
              {started && streaming && (
                <Button size="md" variant="outline" onClick={pauseStream} className="flex-1">
                  <Pause className="h-4 w-4" /> Pause
                </Button>
              )}
              {started && !streaming && stage === "streaming" && (
                <Button size="md" variant="outline" onClick={resumeStream} className="flex-1">
                  <Play className="h-4 w-4" /> Resume
                </Button>
              )}
              {started && (
                <Button size="md" variant="ghost" onClick={reset}>
                  <RotateCcw className="h-4 w-4" /> Reset
                </Button>
              )}
            </div>

            {/* Connection status */}
            <Card>
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs">
                    <Radio className={`h-4 w-4 ${latest.linkMode === "disconnected" ? "text-rose-500" : "text-emerald-500"}`} />
                    Connection
                  </span>
                  <Badge variant={latest.linkMode === "disconnected" ? "warning" : streaming ? "success" : "secondary"} className="text-[8px]">
                    {connectionStatus}
                  </Badge>
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>Link: {latest.linkMode === "disconnected" ? "disconnected" : "simulated"}</span>
                  <span className="font-mono">{latest.timestamp.slice(11, 19)}</span>
                </div>
                {streaming && (
                  <div className="mt-1 text-[10px] text-sky-500">Cycle {deteriorationCycle}</div>
                )}
              </CardContent>
            </Card>

            {/* Cascade simulation timeline */}
            {selectedScenario === "deterioration" && (
              <Card className="border-sky-500/15">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Activity className="h-4 w-4 text-sky-500" /> Cascade Timeline
                  </CardTitle>
                  <CardDescription className="text-[10px]">
                    How a pump fault propagates through connected equipment
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    {CASCADE_STEPS.map((step, index) => {
                      const isCurrent = index === cascadeStepIndex;
                      const isComplete = index < cascadeStepIndex;
                      const colorClass =
                        step.color === "emerald" ? "text-emerald-500" :
                        step.color === "sky" ? "text-sky-500" :
                        step.color === "amber" ? "text-amber-500" :
                        step.color === "violet" ? "text-violet-500" : "text-muted-foreground";
                      return (
                        <div key={step.label} className="flex gap-2">
                          <div className="flex flex-col items-center">
                            <div className={`flex h-5 w-5 items-center justify-center rounded-full text-[8px] font-bold ${
                              isCurrent ? "bg-sky-500 text-white ring-2 ring-sky-500/30" :
                              isComplete ? "bg-emerald-500 text-white" :
                              "bg-muted text-muted-foreground"
                            }`}>
                              {isComplete ? "✓" : index + 1}
                            </div>
                            {index < CASCADE_STEPS.length - 1 && (
                              <div className={`h-4 w-0.5 ${isComplete ? "bg-emerald-500/40" : "bg-border"}`} />
                            )}
                          </div>
                          <div className={`flex-1 pb-1 ${isCurrent ? "" : isComplete ? "opacity-60" : "opacity-40"}`}>
                            <div className={`text-[10px] font-semibold ${isCurrent ? colorClass : ""}`}>{step.label}</div>
                            <div className="text-[9px] leading-3 text-muted-foreground">{step.description}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* ═══ Right column: cascade simulation + reasoning + AI ═══ */}
          <div className="space-y-3">
            {/* Cascade impact overview */}
            {isCascadeActive && (
              <Card className="border-amber-500/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <AlertTriangle className="h-4 w-4 text-amber-500" /> Cascading Impact Detected
                    </CardTitle>
                    <Badge variant="warning" className="text-[8px]">
                      {affectedNodes.length + 1} equipment affected
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {/* Root cause */}
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5">
                      <div className="text-[8px] font-semibold uppercase tracking-wider text-amber-500">Root Cause</div>
                      <div className="mt-0.5 text-[11px] font-bold">{rootCauseNode?.name ?? "CHW-P-02"}</div>
                      <div className="text-[9px] text-muted-foreground">{rootCauseNode?.metrics.healthScore ?? finding.healthScore} health</div>
                    </div>
                    {/* Affected equipment */}
                    {affectedNodes.map((node) => (
                      <div key={node.id} className={`rounded-lg border p-2.5 ${
                        node.metrics.healthStatus === "warning" ? "border-amber-500/20 bg-amber-500/3" : "border-border"
                      }`}>
                        <div className="text-[8px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Depth {node.propagationDepth}
                        </div>
                        <div className="mt-0.5 text-[11px] font-bold truncate">{node.name}</div>
                        <div className={`text-[9px] ${
                          node.metrics.healthStatus === "warning" ? "text-amber-500" : "text-muted-foreground"
                        }`}>{node.metrics.healthScore} health</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-2 rounded-md border border-border/60 px-3 py-2">
                    <Brain className="h-3.5 w-3.5 shrink-0 text-violet-500" />
                    <span className="text-[10px] text-muted-foreground">
                      PulsePlant identified <span className="font-semibold text-foreground">{rootCauseNode?.name ?? "the pump"}</span> as the likely original source, distinguishing it from {affectedNodes.length} indirectly affected equipment.
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Reasoning pipeline */}
            <Card className="border-sky-500/15">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Brain className="h-4 w-4 text-sky-500" /> Detection Engine
                  </CardTitle>
                  {streaming && (
                    <span className="flex items-center gap-1 text-[9px] text-sky-500">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" /> evaluating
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

            {/* Forecast sparklines */}
            {started && forecasts.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <TrendingUp className="h-4 w-4 text-sky-500" /> Forecast
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ForecastSparkline forecasts={forecasts} />
                </CardContent>
              </Card>
            )}

            {/* AI explanation */}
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

            {/* Phase 3: Network Monitor */}
            {started && <NetworkMonitor />}

            {/* Dependency graph */}
            <DependencyGraph
              graph={equipmentGraph}
              selectedId={selectedEquipmentId ?? (rootCauseNode?.id ?? "CHW-P-02")}
              onSelect={selectEquipment}
            />

            {/* Action bar */}
            {canCreateTask && (
              <Card className="border-amber-500/25">
                <CardContent className="flex items-center justify-between p-4">
                  <span className="text-sm font-medium text-amber-600 dark:text-amber-400">
                    Deterioration warning detected
                  </span>
                  <Button size="md" onClick={createInspectionTask} className="bg-amber-600 from-amber-600 to-orange-600">
                    <Wrench className="h-4 w-4" /> Create Task
                  </Button>
                </CardContent>
              </Card>
            )}
            {isRecoveryReady && (
              <Card className="border-emerald-500/20">
                <CardContent className="flex items-center justify-between p-4">
                  <span className="text-sm font-medium">
                    Recovery: {recoveryStatus === "met" ? "Verified" : "Check readings"}
                  </span>
                  <Button size="md" onClick={verifyRecovery}>
                    Verify Recovery
                  </Button>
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
                  <div className="text-xs font-semibold">View in 3D Digital Twin</div>
                  <div className="text-[10px] text-muted-foreground">
                    {isCascadeActive ? "See cascading failure in 3D" : "Interactive equipment view"}
                  </div>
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
