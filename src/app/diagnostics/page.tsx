"use client";

import { AlertTriangle, ArrowRight, ArrowDown, Brain, CheckCircle2, Eye, Sparkles, Wrench, Activity, Thermometer, Gauge, TrendingDown, ClipboardCheck, Boxes, Database, WifiOff, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ReasoningPipeline } from "@/components/dashboard/ReasoningPipeline";
import { DependencyGraph } from "@/components/dashboard/DependencyGraph";
import { NetworkMonitor } from "@/components/dashboard/NetworkMonitor";
import { useAppState } from "@/lib/app-state";
import { simulationStageLabel } from "@/lib/simulation";
import { buildReasoningTrace } from "@/lib/reasoning";
import { getAffectedEquipment, getPropagationPath } from "@/lib/equipment";

const RCA_STEPS = [
  { label: "Sensor Anomaly", icon: Activity, description: "Abnormal sensor readings detected by the monitoring engine" },
  { label: "Contextual Analysis", icon: Thermometer, description: "Ambient conditions, operating context, and data quality evaluated" },
  { label: "Root Cause Identification", icon: Brain, description: "Pattern matching against known failure modes" },
  { label: "Failure Risk Assessment", icon: TrendingDown, description: "Projected impact and urgency evaluated" },
  { label: "Recommended Intervention", icon: ClipboardCheck, description: "Specific inspection action proposed for human review" },
];

export default function DiagnosticsPage() {
  const {
    finding,
    readings,
    recurrence,
    stage,
    started,
    streaming,
    workOrder,
    recoveryStatus,
    aiNarrative,
    createInspectionTask,
    latest,
    equipmentGraph,
    selectedEquipmentId,
    selectEquipment,
    faultClassification,
    dataQuality,
  } = useAppState();

  const canCreateTask = finding.code === "PUMP_DETERIORATION" && stage === "warning-paused" && !workOrder;
  const reasoningTrace = buildReasoningTrace(readings, finding);

  const severityLabel = finding.healthStatus === "unknown" ? "Unknown" : finding.severity === "critical" ? "Urgent" : "Needs attention";
  const isAlert = finding.healthStatus === "warning" || finding.healthStatus === "critical";

  // Root cause analysis data
  const affectedEquipment = getAffectedEquipment(equipmentGraph, "CHW-P-02");
  const propagationPath = selectedEquipmentId
    ? getPropagationPath(equipmentGraph, "CHW-P-02", selectedEquipmentId)
    : [];

  // Determine which sensor readings support the finding
  const supportingReadings: Array<{ sensor: string; value: string; baseline: string; status: "normal" | "warning" }> = [];
  if (latest.temperatureC !== null) {
    supportingReadings.push({
      sensor: "Temperature",
      value: `${latest.temperatureC.toFixed(1)} °C`,
      baseline: "38.0 °C",
      status: latest.temperatureC >= 38.5 ? "warning" : "normal",
    });
  }
  if (latest.vibrationMmS !== null) {
    supportingReadings.push({
      sensor: "Vibration",
      value: `${latest.vibrationMmS.toFixed(1)} mm/s`,
      baseline: "2.4 mm/s",
      status: latest.vibrationMmS >= 3.0 ? "warning" : "normal",
    });
  }
  if (latest.powerKw !== null) {
    supportingReadings.push({
      sensor: "Power",
      value: `${latest.powerKw.toFixed(1)} kW`,
      baseline: "18.6 kW",
      status: latest.powerKw >= 19.0 ? "warning" : "normal",
    });
  }

  // Operating context considered
  const operatingContext: Array<{ factor: string; value: string; considered: boolean }> = [
    { factor: "Ambient temperature", value: `${latest.ambientTemperatureC?.toFixed(0) ?? "—"} °C`, considered: true },
    { factor: "Cooling load", value: `${latest.coolingLoadPercent}%`, considered: true },
    { factor: "Pump state", value: latest.pumpState, considered: true },
    { factor: "Sensor data quality", value: latest.linkMode === "disconnected" ? "Disconnected" : "Good", considered: true },
    { factor: "Reading history depth", value: `${readings.length} readings`, considered: true },
  ];

  // Consequence if delayed
  const delayedConsequence = finding.healthStatus === "warning"
    ? "Continued operation without inspection may accelerate bearing wear, increase vibration amplitude, and eventually cause coupling failure. Downstream cooling capacity will degrade proportionally."
    : finding.healthStatus === "critical"
      ? "Immediate intervention required. Failure is likely imminent and continued operation risks catastrophic equipment damage."
      : "No immediate risk identified. Continue routine monitoring.";

  return (
    <AppShell>
      <main id="main-content" className="flex-1 px-4 py-4 sm:px-6">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground">CHW-P-02 · Detection analysis</div>
            <h1 className="mt-0.5 text-lg font-bold tracking-tight">Explainable AI Diagnostics</h1>
          </div>
          <div className="flex items-center gap-2">
            {streaming && (
              <span className="flex items-center gap-1 text-[10px] text-sky-500">
                <Brain className="h-3 w-3 animate-pulse" /> evaluating
              </span>
            )}
            <Badge variant="secondary" className="text-[9px]">{simulationStageLabel(stage)}</Badge>
          </div>
        </div>

        {/* ═══ Finding Summary Card ═══ */}
        <Card className={isAlert ? "border-amber-500/25" : finding.healthStatus === "healthy" ? "border-emerald-500/20" : "border-border"}>
          <CardContent className="p-4">
            <div className="flex items-start gap-4">
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
                isAlert ? "bg-amber-500/12" : finding.healthStatus === "healthy" ? "bg-emerald-500/12" : "bg-muted/50"
              }`}>
                <AlertTriangle className={`h-6 w-6 ${
                  isAlert ? "text-amber-500" : finding.healthStatus === "healthy" ? "text-emerald-500" : "text-muted-foreground"
                }`} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={finding.healthStatus === "healthy" ? "success" : finding.healthStatus === "unknown" ? "secondary" : "warning"} className="text-[8px]">
                    {finding.healthStatus === "unknown" ? "Unknown" : finding.healthStatus}
                  </Badge>
                  <Badge variant="secondary" className="text-[8px]">{severityLabel}</Badge>
                  <Badge variant="outline" className="text-[8px]">Uncertainty: {finding.uncertainty}</Badge>
                  {recurrence && <Badge variant="destructive" className="text-[8px]">Recurring</Badge>}
                  <Badge variant="outline" className="text-[8px]">
                    <Eye className="mr-1 h-2.5 w-2.5" /> Human review
                  </Badge>
                </div>
                <h2 className="mt-2 text-base font-semibold">{finding.title}</h2>
              </div>
              <div className="shrink-0 text-right">
                <div className={`text-2xl font-bold tabular-nums ${
                  isAlert ? "text-amber-500" : finding.healthStatus === "healthy" ? "text-emerald-500" : "text-muted-foreground"
                }`}>
                  {finding.healthStatus === "unknown" ? "—" : finding.healthScore}
                </div>
                <div className="text-[9px] text-muted-foreground">health score</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Phase 3: Fault Classification — mechanical vs sensor vs network vs insufficient data */}
        {faultClassification && faultClassification.category !== "none" && (
          <Card className="mt-3 border-violet-500/20">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  faultClassification.category === "mechanical" ? "bg-amber-500/12" :
                  faultClassification.category === "sensor" ? "bg-violet-500/12" :
                  faultClassification.category === "network" ? "bg-rose-500/12" :
                  "bg-sky-500/12"
                }`}>
                  {faultClassification.category === "mechanical" ? <AlertTriangle className="h-5 w-5 text-amber-500" /> :
                   faultClassification.category === "sensor" ? <Activity className="h-5 w-5 text-violet-500" /> :
                   faultClassification.category === "network" ? <WifiOff className="h-5 w-5 text-rose-500" /> :
                   <Database className="h-5 w-5 text-sky-500" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-[8px]">Fault Classification</Badge>
                    <span className="text-sm font-bold">{faultClassification.label}</span>
                    {faultClassification.assessmentLimited && (
                      <Badge variant="warning" className="text-[8px]">
                        <ShieldAlert className="mr-0.5 h-2.5 w-2.5" /> Assessment limited
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] leading-4 text-foreground">{faultClassification.description}</p>
                  <p className="mt-1 text-[10px] italic leading-3 text-muted-foreground">{faultClassification.reasoning}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Phase 3: AI Trust Labels */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Data source labels:</span>
          <Badge variant="outline" className="text-[8px] border-sky-500/30 text-sky-600 dark:text-sky-400">
            <Database className="mr-0.5 h-2.5 w-2.5" /> Observed
          </Badge>
          <Badge variant="outline" className="text-[8px]">
            Simulated
          </Badge>
          <Badge variant="outline" className="text-[8px] border-amber-500/30 text-amber-600 dark:text-amber-400">
            <TrendingDown className="mr-0.5 h-2.5 w-2.5" /> Predicted
          </Badge>
          <Badge variant="outline" className="text-[8px] border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
            <ClipboardCheck className="mr-0.5 h-2.5 w-2.5" /> Recommended
          </Badge>
        </div>

        {/* ═══ Root Cause Analysis Visual Sequence ═══ */}
        <Card className="mt-3 border-sky-500/15">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Brain className="h-4 w-4 text-sky-500" /> Root Cause Analysis Sequence
            </CardTitle>
            <CardDescription className="text-[10px]">
              Sensor Anomaly → Contextual Analysis → Root Cause → Risk Assessment → Intervention
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-1.5 lg:flex-row lg:items-stretch">
              {RCA_STEPS.map((step, index) => {
                const Icon = step.icon;
                const isActive = streaming && index === RCA_STEPS.length - 1;
                return (
                  <div key={step.label} className="flex items-stretch gap-1.5 lg:flex-1 lg:flex-col">
                    <div
                      className={`relative flex-1 rounded-lg border px-3 py-2.5 transition-all ${
                        isActive ? "border-sky-500/40 bg-sky-500/8 ring-2 ring-sky-500/30" : "border-border bg-card/50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          isActive ? "bg-sky-500 text-white" : "bg-muted text-muted-foreground"
                        }`}>
                          <Icon className="h-3 w-3" />
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground">{index + 1}</span>
                      </div>
                      <div className="mt-1.5 text-[11px] font-semibold">{step.label}</div>
                      <div className="mt-0.5 text-[9px] leading-3 text-muted-foreground">{step.description}</div>
                    </div>
                    {index < RCA_STEPS.length - 1 && (
                      <div className="flex items-center justify-center">
                        <ArrowRight className="h-3 w-3 text-muted-foreground lg:hidden" />
                        <ArrowDown className="hidden h-3 w-3 text-muted-foreground lg:block" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* ═══ Four-Panel Evidence Breakdown ═══ */}
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          {/* Panel 1: Observed Evidence */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Activity className="h-4 w-4 text-sky-500" /> Observed Evidence
              </CardTitle>
              <CardDescription className="text-[10px]">Raw sensor readings supporting this finding</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {supportingReadings.map((r) => (
                  <div key={r.sensor} className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2">
                    <div>
                      <div className="text-[11px] font-medium">{r.sensor}</div>
                      <div className="text-[9px] text-muted-foreground">Baseline: {r.baseline}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-bold tabular-nums ${r.status === "warning" ? "text-amber-500" : "text-foreground"}`}>
                        {r.value}
                      </span>
                      {r.status === "warning" && <AlertTriangle className="h-3 w-3 text-amber-500" />}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-md border border-border/40 bg-muted/20 p-2.5">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Engine Evidence Log</div>
                <ul className="mt-1.5 space-y-1">
                  {finding.evidence.map((item, i) => (
                    <li key={i} className="flex gap-1.5 text-[10px] leading-4">
                      <CheckCircle2 className="mt-0.5 h-2.5 w-2.5 shrink-0 text-amber-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Panel 2: AI Interpretation */}
          <Card className="border-violet-500/15">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Sparkles className="h-4 w-4 text-violet-500" /> AI Interpretation
              </CardTitle>
              <CardDescription className="text-[10px]">How the engine interprets the evidence</CardDescription>
            </CardHeader>
            <CardContent>
              {/* AI narrative or fallback */}
              {started && aiNarrative.status !== "idle" && (
                <div className="mb-3 flex items-start gap-3 rounded-md border border-violet-500/15 bg-violet-500/5 p-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-500/12">
                    <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                  </div>
                  <div className="min-w-0 flex-1">
                    {aiNarrative.status === "fetching" && (
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-500" /> AI analysing...
                      </div>
                    )}
                    {aiNarrative.status === "live" && aiNarrative.explanation && (
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="success" className="text-[8px]">AI</Badge>
                          <span className="text-[10px] text-muted-foreground">{aiNarrative.explanation.likelyCause}</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-4 text-foreground">{aiNarrative.explanation.summary}</p>
                      </div>
                    )}
                    {aiNarrative.status === "fallback" && (
                      <div>
                        <Badge variant="secondary" className="text-[8px]">Engine</Badge>
                        <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{finding.likelyCause}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Likely cause ranking */}
              <div className="rounded-md border border-border/60 p-3">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Likely Cause (Ranked #1)</div>
                <div className="mt-1.5 text-[11px] font-medium leading-4">{finding.likelyCause}</div>
              </div>

              {/* Alternatives */}
              {finding.alternatives.length > 0 && (
                <div className="mt-2 rounded-md border border-border/60 p-3">
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Alternative Causes</div>
                  <div className="mt-1.5 space-y-1">
                    {finding.alternatives.map((alt, i) => (
                      <div key={i} className="flex items-center gap-2 text-[10px]">
                        <span className="text-muted-foreground">#{i + 2}</span>
                        <span>{alt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Operating context considered */}
              <div className="mt-2 rounded-md border border-border/60 p-3">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Context Considered</div>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  {operatingContext.map((ctx) => (
                    <div key={ctx.factor} className="flex items-center justify-between text-[10px]">
                      <span className="text-muted-foreground">{ctx.factor}</span>
                      <span className="font-medium">{ctx.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Panel 3: Predicted Outcome */}
          <Card className={isAlert ? "border-amber-500/15" : "border-border"}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <TrendingDown className="h-4 w-4 text-amber-500" /> Predicted Outcome
              </CardTitle>
              <CardDescription className="text-[10px]">What could happen if intervention is delayed</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] leading-5 text-foreground">{delayedConsequence}</p>
              {finding.illustrativeRiskWindow && (
                <div className="mt-3 flex items-center gap-2 rounded-md border border-amber-500/20 bg-amber-500/5 px-3 py-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span className="text-[10px] text-amber-600 dark:text-amber-400">{finding.illustrativeRiskWindow}</span>
                </div>
              )}
              {/* Downstream impact summary */}
              {affectedEquipment.length > 0 && (
                <div className="mt-3">
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Downstream Impact</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {affectedEquipment.map((id) => {
                      const eq = equipmentGraph.nodes.find((n) => n.id === id);
                      return eq ? (
                        <Badge key={id} variant={eq.metrics.healthStatus === "healthy" ? "success" : "warning"} className="text-[8px]">
                          {eq.name}
                        </Badge>
                      ) : null;
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Panel 4: Recommended Action */}
          <Card className={canCreateTask ? "border-amber-500/25" : "border-border"}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <ClipboardCheck className="h-4 w-4 text-emerald-500" /> Recommended Intervention
              </CardTitle>
              <CardDescription className="text-[10px]">Specific inspection action for human review</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] leading-5 font-medium text-foreground">{finding.recommendedAction}</p>
              <div className="mt-3 flex items-center gap-2 rounded-md border border-border/60 px-3 py-2">
                <Wrench className="h-3.5 w-3.5 text-amber-500" />
                <span className="text-[10px] text-muted-foreground">
                  {canCreateTask ? "Ready to create task" : workOrder ? `Task ${workOrder.id} active` : "No action needed"}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {canCreateTask && (
                  <Button size="md" onClick={createInspectionTask} className="bg-amber-600 from-amber-600 to-orange-600">
                    <Wrench className="h-4 w-4" /> Create Task
                  </Button>
                )}
                {workOrder && (
                  <Link href="/maintenance">
                    <Button size="md" variant="outline">
                      {workOrder.id} <ArrowRight className="h-3 w-3" />
                    </Button>
                  </Link>
                )}
                <Link href="/digital-twin">
                  <Button size="md" variant="outline">
                    <Boxes className="h-4 w-4" /> View in 3D
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Phase 3: Network Monitor */}
        {started && (
          <div className="mt-3">
            <NetworkMonitor />
          </div>
        )}

        {/* ═══ Reasoning Pipeline ═══ */}
        <Card className="mt-3 border-sky-500/15">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Brain className="h-4 w-4 text-sky-500" /> Detection Engine Trace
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

        {/* ═══ Dependency Graph with root cause highlighting ═══ */}
        <div className="mt-3">
          <DependencyGraph
            graph={equipmentGraph}
            selectedId={selectedEquipmentId ?? "CHW-P-02"}
            onSelect={selectEquipment}
          />
        </div>

        {/* Propagation path detail */}
        {propagationPath.length > 1 && (
          <Card className="mt-3 border-amber-500/15">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Failure Propagation Path</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 flex-wrap">
                {propagationPath.map((id, i) => {
                  const eq = equipmentGraph.nodes.find((n) => n.id === id);
                  if (!eq) return null;
                  return (
                    <div key={id} className="flex items-center gap-2">
                      <div className={`rounded-lg border px-3 py-1.5 ${
                        i === 0 ? "border-amber-500/40 bg-amber-500/8" : "border-border"
                      }`}>
                        <div className="text-[10px] font-medium">{eq.name}</div>
                        <div className={`text-[9px] ${eq.metrics.healthStatus === "warning" ? "text-amber-500" : "text-muted-foreground"}`}>
                          Health: {eq.metrics.healthScore}
                        </div>
                      </div>
                      {i < propagationPath.length - 1 && (
                        <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </AppShell>
  );
}
