"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Pause, Play, Radio, RotateCcw, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ScenarioId } from "@/lib/scenarios";
import { useAppState } from "@/lib/app-state";
import { scenarioLabels } from "@/lib/plain-language";

const scenarios: Array<{ id: ScenarioId; label: string }> = [
  { id: "healthy", label: scenarioLabels.healthy },
  { id: "heatwave", label: scenarioLabels.heatwave },
  { id: "startup-spike", label: scenarioLabels["startup-spike"] },
  { id: "deterioration", label: scenarioLabels.deterioration },
  { id: "sensor-disconnection", label: scenarioLabels["sensor-disconnection"] },
  { id: "power-interruption", label: scenarioLabels["power-interruption"] },
  { id: "recovery", label: scenarioLabels.recovery },
  { id: "internet-disconnection", label: scenarioLabels["internet-disconnection"] },
  { id: "invalid-values", label: scenarioLabels["invalid-values"] },
  { id: "insufficient-history", label: scenarioLabels["insufficient-history"] },
];

export default function ScenarioLabPage() {
  const {
    activeScenario: scenario,
    role,
    setScenario,
    setRole,
    setConnectivity,
    reset: resetSharedState,
    finding,
    recurrence,
    latest,
  } = useAppState();
  const [running, setRunning] = useState(true);
  const [packetCount, setPacketCount] = useState(0);
  const [lastPacketAt, setLastPacketAt] = useState<string | null>(null);
  const [events, setEvents] = useState<string[]>([
    "14:32:18 · Scenario sample selected",
    "14:32:13 · Sample values are simulated",
  ]);
  const [telemetryStatus, setTelemetryStatus] = useState<"connected" | "paused" | "disconnected">("connected");
  const [aiStatus, setAiStatus] = useState<"checking" | "live" | "unavailable">("checking");
  const [aiSummary, setAiSummary] = useState("Waiting for a validated diagnostic response.");

  useEffect(() => {
    if (scenario === "internet-disconnection") {
      setTelemetryStatus("disconnected");
      setConnectivity("disconnected");
      return;
    }

    if (!running) {
      setTelemetryStatus("paused");
      setConnectivity("paused");
      return;
    }

    setTelemetryStatus("connected");
    setConnectivity("connected");
    const source = new EventSource(`/api/telemetry?scenario=${scenario}`);
    source.onmessage = (event) => {
      const packet = JSON.parse(event.data) as {
        packetNumber: number;
        timestamp: string;
      };
      setPacketCount(packet.packetNumber);
      setLastPacketAt(new Date(packet.timestamp).toLocaleTimeString("en-GB"));
    };
    source.onerror = () => {
      setTelemetryStatus("disconnected");
      setConnectivity("disconnected");
    };

    return () => source.close();
  }, [running, scenario]);

  useEffect(() => {
    const controller = new AbortController();

    async function requestExplanation() {
      try {
        const response = await fetch("/api/diagnose", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(finding),
          signal: controller.signal,
        });
        const result = await response.json();
        if (result.status === "live" && result.explanation) {
          setAiStatus("live");
          setAiSummary(result.explanation.summary);
        } else {
          setAiStatus("unavailable");
          setAiSummary("AI service unavailable. Deterministic findings remain the source of truth.");
        }
      } catch {
        setAiStatus("unavailable");
        setAiSummary("AI service unavailable. Deterministic findings remain the source of truth.");
      }
    }

    void requestExplanation();

    return () => controller.abort();
  }, [scenario]);

  const triggerScenario = (nextScenario: ScenarioId) => {
    setScenario(nextScenario);
    setPacketCount(0);
    setLastPacketAt(null);
    const label = scenarios.find((item) => item.id === nextScenario)?.label ?? nextScenario;
    setEvents((current) => [
      `${new Date().toLocaleTimeString("en-GB")} · ${label} scenario triggered`,
      ...current,
    ]);
  };

  const reset = () => {
    resetSharedState();
    setPacketCount(0);
    setLastPacketAt(null);
    setEvents(["Simulation reset to healthy operation"]);
  };

  const feedStatus = telemetryStatus === "disconnected" ? "Disconnected" : telemetryStatus === "paused" ? "Paused" : "Repeating sample";

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs text-muted-foreground">Judge demonstration console</div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">Live Monitor & Demo</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Demonstration role"
              value={role}
              onChange={(event) => setRole(event.target.value as typeof role)}
              className="h-9 rounded-lg border border-border bg-card px-3 text-xs"
            >
              <option value="facility-manager">Facility manager</option>
              <option value="maintenance-technician">Maintenance technician</option>
            </select>
            <Button size="sm" variant={running ? "outline" : "primary"} onClick={() => setRunning((value) => !value)}>
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? "Pause" : "Start"}
            </Button>
            <Button size="sm" variant="outline" onClick={reset}>
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[0.75fr_1.25fr]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Choose a situation</CardTitle>
              <CardDescription>Repeatable, simulated operating conditions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {scenarios.map((item) => (
                <button
                  key={item.id}
                  onClick={() => triggerScenario(item.id)}
                  className={`w-full rounded-lg border p-3 text-left text-sm transition ${
                    scenario === item.id
                      ? "border-emerald-500/40 bg-emerald-500/8"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  <span className="font-medium">{item.label}</span>
                  {scenario === item.id && <Badge variant="success" className="float-right text-[9px]">Active</Badge>}
                </button>
              ))}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardDescription>Scenario readings · Simulated for this demo</CardDescription>
                    <CardTitle className="mt-1 text-base">CHW-P-02 sensor gateway</CardTitle>
                  </div>
                  <Badge variant={telemetryStatus === "disconnected" ? "warning" : "secondary"}>
                    <Radio className="mr-1 h-3 w-3" /> {feedStatus}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["Temperature", `${latest?.temperatureC?.toFixed(1) ?? "—"}°C`],
                    ["Vibration", `${latest?.vibrationMmS?.toFixed(1) ?? "—"} mm/s`],
                    ["Power", `${latest?.powerKw?.toFixed(1) ?? "—"} kW`],
                    ["Sample packets", String(packetCount)],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-border p-3">
                      <div className="text-[10px] text-muted-foreground">{label}</div>
                      <div className="mt-1 font-semibold">{value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-muted-foreground">
                  <span>Data source: simulated</span>
                  <span>·</span>
                  <span>Link: {scenario === "internet-disconnection" ? "disconnected (simulated)" : "simulated 5G"}</span>
                  <span>·</span>
                  <span>Last sample packet: {lastPacketAt ?? "—"}</span>
                </div>
                <p className="mt-2 text-[10px] text-muted-foreground">
                  Each packet repeats the selected scenario&apos;s fixed sample values; this is not live physical sensor data or a real 5G connection.
                </p>
              </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Detection response</CardTitle>
                </CardHeader>
                <CardContent>
                  <Badge variant={finding.severity === "warning" ? "warning" : "success"}>{finding.severity}</Badge>
                  <div className="mt-3 text-sm font-semibold">{finding.title}</div>
                  <div className="mt-2 text-xs leading-5 text-muted-foreground">{finding.recommendedAction}</div>
                  {recurrence && <Badge variant="destructive" className="mt-3">Recurring deterioration</Badge>}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">AI analysis</CardTitle>
                </CardHeader>
                <CardContent className="text-xs leading-5 text-muted-foreground">
                  <Badge variant={aiStatus === "live" ? "success" : "secondary"} className="mb-3">
                    {aiStatus === "live" ? "Validated provider response" : aiStatus === "checking" ? "Checking provider" : "Unavailable in demo fallback"}
                  </Badge>
                  <div>{aiSummary}</div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Event timeline</CardTitle>
                  {finding.code === "PUMP_DETERIORATION" && (
                    <Link href="/maintenance">
                      <Button size="sm" variant="outline"><Wrench className="h-4 w-4" /> Open maintenance</Button>
                    </Link>
                  )}
                  {scenario === "recovery" && (
                    <Link href="/maintenance">
                      <Button size="sm" variant="outline">Check repair</Button>
                    </Link>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {events.slice(0, 5).map((event, index) => (
                  <div key={`${event}-${index}`} className="rounded-md border border-border px-3 py-2 text-xs text-muted-foreground">{event}</div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </AppShell>
  );
}
