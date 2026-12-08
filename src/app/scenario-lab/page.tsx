"use client";

import { Brain, Radio, Sparkles, TrendingUp, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ReasoningPipeline } from "@/components/dashboard/ReasoningPipeline";
import { ForecastSparkline } from "@/components/dashboard/ForecastSparkline";
import { useAppState } from "@/lib/app-state";
import { scenarioLabels } from "@/lib/plain-language";
import { DemoScenario, simulationStageLabel } from "@/lib/simulation";
import { buildReasoningTrace, buildTrendForecast } from "@/lib/reasoning";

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
    selectScenario,
    startScenario,
    createInspectionTask,
    verifyRecovery,
  } = useAppState();

  const reasoningTrace = buildReasoningTrace(readings, finding);
  const forecasts = buildTrendForecast(readings);
  const canCreateTask = stage === "warning-paused" && finding.code === "PUMP_DETERIORATION" && !workOrder;
  const isRecoveryReady = stage === "recovery-verification" && workOrder?.status === "repair_complete";
  const connectionStatus = latest.linkMode === "disconnected" ? "Disconnected" : started ? (streaming ? "Streaming" : "Paused") : "Ready";

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        {/* Compact header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground">Judge demonstration console</div>
            <h1 className="mt-0.5 text-lg font-bold tracking-tight">Live Monitor & Demo</h1>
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

        <div className="grid gap-4 lg:grid-cols-[0.7fr_1.3fr]">
          {/* ═══ Left column: scenario picker + status ═══ */}
          <div className="space-y-3">
            {/* Scenario picker — visual cards */}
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

            {/* Connection status — compact */}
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

            {/* Start button — only when not started */}
            {!started && (
              <Button size="lg" onClick={startScenario} className="w-full bg-emerald-600 from-emerald-600 to-teal-600">
                Start Demo
              </Button>
            )}
          </div>

          {/* ═══ Right column: reasoning + forecast + AI ═══ */}
          <div className="space-y-3">
            {/* Reasoning pipeline — visual flow */}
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

            {/* AI explanation — compact single row */}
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

            {/* Action bar — context-aware */}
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
          </div>
        </div>
      </main>
    </AppShell>
  );
}
