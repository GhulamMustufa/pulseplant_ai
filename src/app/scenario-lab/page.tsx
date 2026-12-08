"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Pause, Play, Radio, RotateCcw, SkipForward, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { useAppState } from "@/lib/app-state";
import { scenarioLabels } from "@/lib/plain-language";
import { DemoScenario, SimulationStage, simulationStageLabel } from "@/lib/simulation";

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

const stageOrder: SimulationStage[] = [
  "healthy",
  "early-changes",
  "warning-detected",
  "maintenance-action",
  "repair",
  "recovery-verification",
];

const stageDescriptions: Record<SimulationStage, string> = {
  healthy: "Baseline example readings. No mechanical warning is active.",
  "early-changes": "Illustrative temperature and vibration readings have begun to rise; no serious warning yet.",
  "warning-detected": "Deterministic rules found sustained changes in the illustrative readings.",
  "maintenance-action": "Review the finding and create an inspection task. No work is approved automatically.",
  repair: "A technician recorded a simulated repair; readings are moving toward baseline.",
  "recovery-verification": "Compare the latest example readings with the configured recovery criteria.",
  "scenario-result": "This optional scenario result is calculated from its repeatable example readings.",
};

export default function ScenarioLabPage() {
  const {
    selectedScenario,
    activeScenario,
    started,
    stage,
    autoPlay,
    role,
    selectScenario,
    startScenario,
    nextStep,
    autoPlayScenario,
    pause,
    reset,
    setRole,
    latest,
    finding,
    events,
    sampleCount,
    workOrder,
    createInspectionTask,
    completeRepair,
    verifyRecovery,
    recoveryStatus,
  } = useAppState();
  const [aiStatus, setAiStatus] = useState<"checking" | "live" | "unavailable">("checking");
  const [aiSummary, setAiSummary] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const fallback = `${finding.title}. ${finding.evidence.join(" ")}`;

    async function requestExplanation() {
      try {
        const response = await fetch("/api/diagnose", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(finding),
          signal: controller.signal,
        });
        const result = await response.json();
        if (result.status === "live" && result.explanation?.summary) {
          setAiStatus("live");
          setAiSummary(result.explanation.summary);
        } else {
          setAiStatus("unavailable");
          setAiSummary(fallback);
        }
      } catch {
        if (!controller.signal.aborted) {
          setAiStatus("unavailable");
          setAiSummary(fallback);
        }
      }
    }

    void requestExplanation();
    return () => controller.abort();
  }, [finding]);

  const stageIndex = stageOrder.indexOf(stage);
  const canAdvance =
    started &&
    activeScenario === "deterioration" &&
    ((stage === "healthy" || stage === "early-changes" || stage === "warning-detected") ||
      (stage === "repair" && workOrder?.status === "repair_complete"));
  const canCreateTask =
    ["warning-detected", "maintenance-action"].includes(stage) &&
    finding.code === "PUMP_DETERIORATION" &&
    !workOrder;
  const isRecoveryReady = stage === "recovery-verification" && workOrder?.status === "repair_complete";
  const connectionStatus =
    latest.linkMode === "disconnected" ? "Disconnected" : autoPlay ? "Auto play running" : "Simulation ready";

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
            <Button size="sm" onClick={startScenario}>
              <Play className="h-4 w-4" /> Start Scenario
            </Button>
            <Button size="sm" variant="outline" disabled={!canAdvance} onClick={nextStep}>
              <SkipForward className="h-4 w-4" /> Next Step
            </Button>
            <Button size="sm" variant="outline" disabled={!started || autoPlay || stageIndex < 0 || stageIndex > 2} onClick={autoPlayScenario}>
              Auto Play
            </Button>
            <Button size="sm" variant="outline" disabled={!autoPlay} onClick={pause}>
              <Pause className="h-4 w-4" /> Pause
            </Button>
            <Button size="sm" variant="outline" onClick={reset}>
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
          </div>
        </div>

        <div className="mb-4 grid gap-3 rounded-xl border border-border bg-card/60 p-4 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="text-xs text-muted-foreground">Current scenario</div>
            <div className="mt-1 font-semibold">
              {scenarioLabels[started ? activeScenario as DemoScenario : selectedScenario]}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">{stageDescriptions[stage]}</div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">Stage</span>
            <span className="font-semibold">{stageIndex >= 0 ? `${stageIndex + 1} / 6` : "Scenario check"}</span>
            <span className="text-muted-foreground">·</span>
            <span>{sampleCount} sample points</span>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[0.75fr_1.25fr]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Repeatable scenarios</CardTitle>
              <CardDescription>All readings and changes are illustrative, deterministic, and shared across screens.</CardDescription>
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
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardDescription>Shared simulated readings</CardDescription>
                    <CardTitle className="mt-1 text-base">CHW-P-02 · Chiller pump</CardTitle>
                  </div>
                  <Badge variant={latest.linkMode === "disconnected" ? "warning" : "secondary"}>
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
                      <div className="mt-1 font-semibold capitalize">{value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-muted-foreground">
                  <span>Source: simulated</span>
                  <span>·</span>
                  <span>Link: {latest.linkMode === "disconnected" ? "disconnected (simulated)" : "simulated link · no real 5G"}</span>
                  <span>·</span>
                  <span>Example timestamp: {latest.timestamp.slice(11, 19)}Z</span>
                </div>
                <div className="mt-2 text-[10px] text-muted-foreground">
                  Example warning conditions used by this demo: vibration above 3.0 mm/s and power above 19.0 kW. These are illustrative values, not universal engineering limits.
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader><CardTitle className="text-sm">Deterministic detection</CardTitle></CardHeader>
                <CardContent>
                  <Badge variant={finding.healthStatus === "healthy" ? "success" : finding.healthStatus === "unknown" ? "secondary" : "warning"}>
                    {finding.healthStatus === "unknown" ? "Unknown" : finding.severity}
                  </Badge>
                  <div className="mt-3 text-sm font-semibold">{finding.title}</div>
                  <div className="mt-2 space-y-1 text-xs leading-5 text-muted-foreground">
                    {finding.evidence.map((item) => <p key={item}>{item}</p>)}
                  </div>
                  {canCreateTask && (
                    <Button size="sm" className="mt-3" onClick={createInspectionTask}>
                      <Wrench className="h-4 w-4" /> Create Inspection Task
                    </Button>
                  )}
                  {workOrder && (
                    <Link href="/maintenance" className="mt-3 inline-block">
                      <Button size="sm" variant="outline">Open {workOrder.id} · {workOrder.status.replaceAll("_", " ")}</Button>
                    </Link>
                  )}
                  {isRecoveryReady && (
                    <Button size="sm" className="mt-3" onClick={verifyRecovery}>
                      Verify Recovery · {recoveryStatus === "met" ? "Verified" : "Check readings"}
                    </Button>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-sm">AI explanation</CardTitle></CardHeader>
                <CardContent className="text-xs leading-5 text-muted-foreground">
                  <Badge variant={aiStatus === "live" ? "success" : "secondary"} className="mb-3">
                    {aiStatus === "live" ? "Validated provider explanation" : aiStatus === "checking" ? "Checking provider" : "Deterministic fallback"}
                  </Badge>
                  <div>{aiSummary || `${finding.title}. ${finding.evidence.join(" ")}`}</div>
                  <div className="mt-2">AI explains evidence only; it does not determine health or approve maintenance.</div>
                </CardContent>
              </Card>
            </div>

            {stage === "maintenance-action" && (
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/25 bg-amber-500/5 p-4 text-sm">
                <span>Human action required before simulated repair.</span>
                {workOrder ? (
                  <Link href="/maintenance"><Button size="sm" variant="outline">Review {workOrder.id} in Maintenance Tasks</Button></Link>
                ) : <span className="text-xs text-muted-foreground">Create an inspection task from the finding above.</span>}
              </div>
            )}

            {stage === "repair" && workOrder?.status === "repair_complete" && (
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-sky-500/25 bg-sky-500/5 p-4 text-sm">
                <span>Repair recorded. Advance one step to load the final verification sample.</span>
              </div>
            )}

            {stage === "recovery-verification" && workOrder && (
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-4 text-sm">
                <span>{recoveryStatus === "met" ? "Recovery Verified" : "Recovery Not Yet Verified"}</span>
                {workOrder.status === "repair_complete" && <Button size="sm" onClick={verifyRecovery}>Check recovery conditions</Button>}
              </div>
            )}

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Shared event history</CardTitle>
                  <Link href="/dashboard" className="text-xs text-emerald-500 hover:underline">Building Overview</Link>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {events.length ? events.slice(0, 7).map((event) => (
                  <div key={event.id} className="rounded-md border border-border px-3 py-2 text-xs text-muted-foreground">
                    <span className="mr-2 font-mono">{event.timestamp.slice(11, 16)}</span>{event.message}
                  </div>
                )) : <div className="text-xs text-muted-foreground">Start the scenario to record simulation events.</div>}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </AppShell>
  );
}
