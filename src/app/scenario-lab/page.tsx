"use client";

import Link from "next/link";
import { Brain, Radio, Sparkles, TrendingUp, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { useAppState } from "@/lib/app-state";
import { scenarioLabels } from "@/lib/plain-language";
import { DemoScenario, getStageGuidance, simulationStageLabel } from "@/lib/simulation";
import { buildReasoningTrace, buildTrendForecast, getTopForecast } from "@/lib/reasoning";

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
    role,
    latest,
    finding,
    events,
    sampleCount,
    readings,
    deteriorationCycle,
    workOrder,
    aiNarrative,
    recoveryStatus,
    selectScenario,
    setRole,
    startScenario,
    createInspectionTask,
    verifyRecovery,
  } = useAppState();

  const guidance = getStageGuidance(stage, started, workOrder?.status, recoveryStatus);
  const reasoningTrace = buildReasoningTrace(readings, finding);
  const forecasts = buildTrendForecast(readings);
  const topForecast = getTopForecast(forecasts);
  const canCreateTask = stage === "warning-paused" && finding.code === "PUMP_DETERIORATION" && !workOrder;
  const isRecoveryReady = stage === "recovery-verification" && workOrder?.status === "repair_complete";
  const connectionStatus = latest.linkMode === "disconnected" ? "Disconnected" : started ? (streaming ? "Streaming" : "Paused") : "Ready";

  const stepStatusColor: Record<string, string> = {
    pass: "text-emerald-500",
    info: "text-sky-500",
    warn: "text-amber-500",
    reject: "text-rose-500",
  };

  const stepDotColor: Record<string, string> = {
    pass: "bg-emerald-500",
    info: "bg-sky-500",
    warn: "bg-amber-500",
    reject: "bg-rose-500",
  };

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs text-muted-foreground">Judge demonstration console</div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">Live Monitor & Demo</h1>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge variant="warning">SIMULATED DATA · Illustrative example values</Badge>
              <Badge variant="secondary">{simulationStageLabel(stage)}</Badge>
              {streaming && <Badge variant="success"><span className="mr-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> Streaming</Badge>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Scenario selector"
              value={selectedScenario}
              onChange={(event) => selectScenario(event.target.value as DemoScenario)}
              className="h-9 rounded-lg border border-border bg-card px-3 text-xs"
            >
              {scenarios.map((scenario) => (
                <option key={scenario} value={scenario}>{scenarioLabels[scenario]}</option>
              ))}
            </select>
            <select
              aria-label="Demonstration role"
              value={role}
              onChange={(event) => setRole(event.target.value as typeof role)}
              className="h-9 rounded-lg border border-border bg-card px-3 text-xs"
            >
              <option value="facility-manager">Facility manager</option>
              <option value="maintenance-technician">Maintenance technician</option>
            </select>
          </div>
        </div>

        {/* Guidance banner */}
        <div className="mb-4 rounded-xl border border-border bg-card/60 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-xs text-muted-foreground">Current scenario</div>
              <div className="mt-1 font-semibold">
                {scenarioLabels[started ? activeScenario as DemoScenario : selectedScenario]}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {guidance.shortMessage} — {guidance.nextAction}
              </div>
              <div className="mt-1 text-xs font-medium text-foreground">{guidance.explanation}</div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">Phase</span>
              <span className="font-semibold">
                {guidance.stageIndex >= 0 ? `${guidance.stageIndex + 1} / ${guidance.totalStages}` : "Ready"}
              </span>
              <span className="text-muted-foreground">·</span>
              <span>{sampleCount} readings</span>
              {streaming && <span className="text-sky-500">· cycle {deteriorationCycle}</span>}
            </div>
          </div>
          {!started && (
            <div className="mt-3">
              <Button size="sm" onClick={startScenario}>Start Demo</Button>
            </div>
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-[0.7fr_1.3fr]">
          {/* Scenario selector */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Scenarios</CardTitle>
              <CardDescription>Select a scenario, then use Start Demo above or on the dashboard.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {scenarios.map((scenario) => (
                <button
                  key={scenario}
                  onClick={() => selectScenario(scenario)}
                  className={`w-full rounded-lg border p-3 text-left text-sm transition ${
                    selectedScenario === scenario ? "border-emerald-500/40 bg-emerald-500/8" : "border-border hover:bg-muted/50"
                  }`}
                >
                  <span className="font-medium">{scenarioLabels[scenario]}</span>
                  {selectedScenario === scenario && <Badge variant="success" className="float-right text-[9px]">Selected</Badge>}
                </button>
              ))}
            </CardContent>
          </Card>

          <div className="space-y-4">
            {/* Live readings */}
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardDescription>Shared simulated readings</CardDescription>
                    <CardTitle className="mt-1 text-base">CHW-P-02 · Chiller pump</CardTitle>
                  </div>
                  <Badge variant={latest.linkMode === "disconnected" ? "warning" : streaming ? "success" : "secondary"}>
                    <Radio className="mr-1 h-3 w-3" /> {connectionStatus}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["Temperature", `${latest.temperatureC?.toFixed(1) ?? "Unavailable"}°C`],
                    ["Vibration", `${latest.vibrationMmS?.toFixed(1) ?? "Unavailable"} mm/s`],
                    ["Power", `${latest.powerKw?.toFixed(1) ?? "Unavailable"} kW`],
                    ["Pump state", latest.pumpState],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-border p-3">
                      <div className="text-[10px] text-muted-foreground">{label}</div>
                      <div className="mt-1 font-semibold capitalize tabular-nums">{value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-muted-foreground">
                  <span>Source: simulated</span>
                  <span>·</span>
                  <span>Link: {latest.linkMode === "disconnected" ? "disconnected (simulated)" : "simulated link"}</span>
                  <span>·</span>
                  <span>Timestamp: {latest.timestamp.slice(11, 19)}Z</span>
                </div>
                <div className="mt-2 text-[10px] text-muted-foreground">
                  Example warning conditions: vibration above 3.0 mm/s and power above 19.0 kW. These are illustrative values, not universal engineering limits.
                </div>
              </CardContent>
            </Card>

            {/* Detection reasoning trace */}
            <Card className="border-sky-500/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Brain className="h-4 w-4 text-sky-500" /> Detection reasoning
                  </CardTitle>
                  {streaming && (
                    <span className="flex items-center gap-1 text-[10px] text-sky-500">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" /> evaluating
                    </span>
                  )}
                </div>
                <CardDescription>Step-by-step logic the engine runs on each reading</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2.5">
                  {reasoningTrace.steps.map((step) => (
                    <div key={step.step} className="flex items-start gap-3">
                      <div className="mt-0.5 flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${stepDotColor[step.status]}`} />
                        <span className="text-[10px] font-mono text-muted-foreground">{step.step}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className={`text-xs font-medium ${stepStatusColor[step.status]}`}>{step.label}</span>
                        <div className="text-[11px] leading-4 text-muted-foreground">{step.detail}</div>
                      </div>
                    </div>
                  ))}
                  <div className="mt-3 rounded-md border border-border bg-muted/30 px-3 py-2">
                    <span className="text-[10px] font-medium text-muted-foreground">Conclusion: </span>
                    <span className="text-xs font-semibold text-foreground">{reasoningTrace.conclusion}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Predictive forecast */}
            {started && topForecast && (
              <Card className="border-sky-500/20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <TrendingUp className="h-4 w-4 text-sky-500" /> Predictive forecast
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {forecasts.map((f) => (
                      <div key={f.metric} className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-xs">
                        <span className="capitalize text-muted-foreground">{f.metric}</span>
                        <span className={`font-medium ${f.cyclesToThreshold !== null ? "text-amber-500" : f.current > f.threshold ? "text-rose-500" : "text-emerald-500"}`}>
                          {f.current.toFixed(1)} {f.metric === "temperature" ? "°C" : f.metric === "vibration" ? "mm/s" : "kW"}
                          {f.cyclesToThreshold !== null && (
                            <span className="ml-1 text-amber-500">→ {f.cyclesToThreshold} cycle{f.cyclesToThreshold === 1 ? "" : "s"}</span>
                          )}
                        </span>
                      </div>
                    ))}
                    <div className="mt-2 rounded-md bg-muted/50 px-3 py-2 text-[11px] leading-4 text-muted-foreground">
                      {topForecast.summary}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* AI narrative */}
            {started && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4 text-violet-500" /> AI explanation
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs leading-5 text-muted-foreground">
                  {aiNarrative.status === "fetching" && (
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-500" /> AI is analysing the latest finding...
                    </div>
                  )}
                  {aiNarrative.status === "live" && aiNarrative.explanation && (
                    <div className="space-y-2">
                      <Badge variant="success" className="text-[9px]">Live AI explanation</Badge>
                      <div className="text-xs leading-5 text-foreground">{aiNarrative.explanation.summary}</div>
                      <div className="text-[11px]"><span className="font-medium">Likely cause: </span>{aiNarrative.explanation.likelyCause}</div>
                      <div className="text-[11px]"><span className="font-medium">Recommendation: </span>{aiNarrative.explanation.recommendedAction}</div>
                    </div>
                  )}
                  {aiNarrative.status === "fallback" && (
                    <div className="space-y-2">
                      <Badge variant="secondary" className="text-[9px]">Deterministic fallback</Badge>
                      <div className="text-xs leading-5">{finding.evidence.join(" ")}</div>
                      <div className="text-[11px]"><span className="font-medium">Likely cause: </span>{finding.likelyCause}</div>
                      <div className="text-[10px]">AI provider not configured. Showing deterministic evidence.</div>
                    </div>
                  )}
                  {aiNarrative.status === "idle" && (
                    <div>AI explanation will appear automatically when a finding is detected.</div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Maintenance actions */}
            {canCreateTask && (
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/25 bg-amber-500/5 p-4 text-sm">
                <span>Deterioration warning detected. Create an inspection task.</span>
                <Button size="sm" onClick={createInspectionTask}>
                  <Wrench className="h-3.5 w-3.5" /> Create Inspection Task
                </Button>
              </div>
            )}
            {workOrder && (
              <Link href="/maintenance" className="block">
                <Button size="sm" variant="outline">Open {workOrder.id} · {workOrder.status.replaceAll("_", " ")} in Maintenance</Button>
              </Link>
            )}
            {isRecoveryReady && (
              <Button size="sm" onClick={verifyRecovery}>
                Verify Recovery · {recoveryStatus === "met" ? "Verified" : "Check readings"}
              </Button>
            )}

            {/* Event history */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Event history</CardTitle>
                  <Link href="/dashboard" className="text-xs text-emerald-500 hover:underline">Building Overview</Link>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {events.length ? events.slice(0, 8).map((event) => (
                  <div key={event.id} className="rounded-md border border-border px-3 py-2 text-xs text-muted-foreground">
                    <span className="mr-2 font-mono">{event.timestamp.slice(11, 16)}</span>{event.message}
                  </div>
                )) : <div className="text-xs text-muted-foreground">Start the scenario to record events.</div>}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </AppShell>
  );
}
