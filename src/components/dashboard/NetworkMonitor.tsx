"use client";

import { Activity, AlertTriangle, CheckCircle2, Clock, Radio, Wifi, WifiOff, Zap, Database, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useAppState } from "@/lib/app-state";
import {
  NETWORK_CONDITION_LABELS,
  NETWORK_CONDITION_DESCRIPTIONS,
  NetworkCondition,
} from "@/lib/network";

const NETWORK_SCENARIOS: NetworkCondition[] = [
  "normal",
  "high-latency",
  "packet-loss",
  "sensor-disconnect",
  "network-interruption",
  "recovering",
];

export function NetworkMonitor({ compact = false }: { compact?: boolean }) {
  const {
    networkCondition,
    networkMetrics,
    dataQuality,
    faultClassification,
    setNetworkCondition,
    started,
  } = useAppState();

  // Show a default "not yet started" state when network metrics aren't computed
  if (!networkMetrics) {
    return (
      <Card className="border-border">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Wifi className="h-4 w-4 text-emerald-500" /> 5G Network Monitor
          </CardTitle>
          <CardDescription className="text-[10px]">Awaiting simulation start</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 rounded-md border border-border/60 px-3 py-2">
            <Radio className="h-3 w-3 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground">
              Network monitoring will activate when the simulation starts.
            </span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const statusColor =
    networkMetrics.status === "connected" ? "text-emerald-500" :
    networkMetrics.status === "degraded" ? "text-amber-500" :
    networkMetrics.status === "disconnected" ? "text-rose-500" :
    "text-sky-500";

  const statusBg =
    networkMetrics.status === "connected" ? "bg-emerald-500" :
    networkMetrics.status === "degraded" ? "bg-amber-500" :
    networkMetrics.status === "disconnected" ? "bg-rose-500" :
    "bg-sky-500";

  const StatusIcon = networkMetrics.status === "connected" ? Wifi : networkMetrics.status === "disconnected" ? WifiOff : Radio;

  if (compact) {
    if (!networkMetrics) {
      return (
        <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-card/50 px-3 py-2">
          <Wifi className="h-4 w-4 text-emerald-500" />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-semibold">Normal connectivity</div>
            <div className="text-[9px] text-muted-foreground">
              12ms · 0% loss · 5/5 sensors
            </div>
          </div>
          <Badge variant="secondary" className="text-[8px]">simulated</Badge>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-card/50 px-3 py-2">
        <StatusIcon className={`h-4 w-4 ${statusColor}`} />
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-semibold">{NETWORK_CONDITION_LABELS[networkCondition]}</div>
          <div className="text-[9px] text-muted-foreground">
            {networkMetrics.latencyMs}ms · {networkMetrics.packetLossPercent}% loss · {networkMetrics.sensorAvailability}/{networkMetrics.totalSensors} sensors
          </div>
        </div>
        <Badge variant={networkMetrics.source === "simulated" ? "secondary" : "outline"} className="text-[8px]">
          {networkMetrics.source}
        </Badge>
      </div>
    );
  }

  return (
    <Card className={networkMetrics.status === "disconnected" ? "border-rose-500/20" : "border-border"}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm">
            <StatusIcon className={`h-4 w-4 ${statusColor}`} /> 5G Network Monitor
          </CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant={networkMetrics.source === "simulated" ? "secondary" : "outline"} className="text-[8px]">
              {networkMetrics.source === "simulated" ? "Simulated" : "Measured"}
            </Badge>
            <span className={`h-2 w-2 rounded-full ${statusBg} ${networkMetrics.status !== "disconnected" ? "animate-pulse" : ""}`} />
          </div>
        </div>
        <CardDescription className="text-[10px]">
          {NETWORK_CONDITION_LABELS[networkCondition]}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Network metrics grid */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <MetricTile
            label="Latency"
            value={`${networkMetrics.latencyMs}ms`}
            icon={<Clock className="h-3 w-3" />}
            status={networkMetrics.latencyMs > 100 ? "warning" : "normal"}
          />
          <MetricTile
            label="Packet Loss"
            value={`${networkMetrics.packetLossPercent}%`}
            icon={<AlertTriangle className="h-3 w-3" />}
            status={networkMetrics.packetLossPercent > 5 ? "warning" : "normal"}
          />
          <MetricTile
            label="Jitter"
            value={`${networkMetrics.jitterMs}ms`}
            icon={<Activity className="h-3 w-3" />}
            status={networkMetrics.jitterMs > 20 ? "warning" : "normal"}
          />
          <MetricTile
            label="Sensors"
            value={`${networkMetrics.sensorAvailability}/${networkMetrics.totalSensors}`}
            icon={<Radio className="h-3 w-3" />}
            status={networkMetrics.sensorAvailability < networkMetrics.totalSensors ? "warning" : "normal"}
          />
        </div>

        {/* Telemetry freshness and buffering */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-border/60 p-2.5">
            <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
              <Clock className="h-2.5 w-2.5" /> Last successful transmission
            </div>
            <div className="mt-0.5 text-[11px] font-mono font-medium">
              {networkMetrics.lastSuccessfulTransmission.slice(11, 19)}
            </div>
          </div>
          <div className="rounded-lg border border-border/60 p-2.5">
            <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
              <Database className="h-2.5 w-2.5" /> Buffer status
            </div>
            <div className="mt-0.5 text-[11px] font-medium">
              {networkMetrics.isBuffering
                ? `${networkMetrics.bufferedReadingsCount} buffered`
                : "Not buffering"}
            </div>
          </div>
        </div>

        {/* Recovery status */}
        <div className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2">
          <span className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <RefreshCw className={`h-3 w-3 ${networkMetrics.recoveryStatus === "recovering" ? "animate-spin text-sky-500" : ""}`} />
            Connection recovery
          </span>
          <Badge
            variant={networkMetrics.recoveryStatus === "stable" ? "success" : networkMetrics.recoveryStatus === "recovering" ? "secondary" : "warning"}
            className="text-[8px]"
          >
            {networkMetrics.recoveryStatus}
          </Badge>
        </div>

        {/* Data quality assessment */}
        {dataQuality && (
          <div className="rounded-lg border border-border/60 p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Database className="h-3 w-3" /> Data Quality Score
              </span>
              <span className={`text-lg font-bold tabular-nums ${
                dataQuality.score >= 80 ? "text-emerald-500" :
                dataQuality.score >= 60 ? "text-amber-500" :
                "text-rose-500"
              }`}>
                {dataQuality.score}
              </span>
            </div>
            <p className="mt-1 text-[10px] leading-3 text-muted-foreground">{dataQuality.explanation}</p>
            {!dataQuality.sufficientForPrediction && (
              <div className="mt-2 flex items-center gap-1.5 rounded-md border border-amber-500/20 bg-amber-500/5 px-2 py-1.5">
                <AlertTriangle className="h-2.5 w-2.5 shrink-0 text-amber-500" />
                <span className="text-[9px] text-amber-600 dark:text-amber-400">
                  Insufficient data for reliable prediction
                </span>
              </div>
            )}
            {/* Channel quality */}
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {dataQuality.channels.map((ch) => (
                <div key={ch.name} className="flex flex-col items-center rounded-md border border-border/40 px-1.5 py-1">
                  <span className="text-[8px] text-muted-foreground">{ch.name}</span>
                  <span className={`text-[9px] font-medium ${
                    ch.state === "normal" ? "text-emerald-500" :
                    ch.state === "stale" ? "text-amber-500" :
                    "text-rose-500"
                  }`}>
                    {ch.state}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Fault classification — the critical AI distinction */}
        {faultClassification && faultClassification.category !== "none" && (
          <div className={`rounded-lg border p-3 ${
            faultClassification.category === "mechanical" ? "border-amber-500/25 bg-amber-500/5" :
            faultClassification.category === "sensor" ? "border-violet-500/20 bg-violet-500/5" :
            faultClassification.category === "network" ? "border-rose-500/20 bg-rose-500/5" :
            "border-sky-500/20 bg-sky-500/5"
          }`}>
            <div className="flex items-center gap-2">
              {faultClassification.category === "mechanical" ? <AlertTriangle className="h-3.5 w-3.5 text-amber-500" /> :
               faultClassification.category === "sensor" ? <Activity className="h-3.5 w-3.5 text-violet-500" /> :
               faultClassification.category === "network" ? <WifiOff className="h-3.5 w-3.5 text-rose-500" /> :
               <Database className="h-3.5 w-3.5 text-sky-500" />}
              <span className="text-[10px] font-bold">{faultClassification.label}</span>
              {faultClassification.assessmentLimited && (
                <Badge variant="warning" className="text-[8px]">Assessment limited</Badge>
              )}
            </div>
            <p className="mt-1 text-[10px] leading-3 text-muted-foreground">{faultClassification.description}</p>
            <p className="mt-1 text-[9px] italic leading-3 text-muted-foreground/80">{faultClassification.reasoning}</p>
          </div>
        )}

        {faultClassification && faultClassification.category === "none" && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
              All systems normal — no fault detected
            </span>
          </div>
        )}

        {/* Network scenario controls */}
        {started && (
          <div>
            <div className="mb-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
              Network Simulation Scenarios
            </div>
            <div className="flex flex-wrap gap-1.5">
              {NETWORK_SCENARIOS.map((scenario) => (
                <Button
                  key={scenario}
                  size="sm"
                  variant={networkCondition === scenario ? "primary" : "outline"}
                  onClick={() => setNetworkCondition(scenario)}
                  className="text-[9px]"
                >
                  {NETWORK_CONDITION_LABELS[scenario]}
                </Button>
              ))}
            </div>
            <p className="mt-1.5 text-[9px] leading-3 text-muted-foreground">
              {NETWORK_CONDITION_DESCRIPTIONS[networkCondition]}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function MetricTile({
  label,
  value,
  icon,
  status,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  status: "normal" | "warning";
}) {
  return (
    <div className={`rounded-lg border p-2.5 ${
      status === "warning" ? "border-amber-500/20 bg-amber-500/5" : "border-border/60"
    }`}>
      <div className="flex items-center gap-1 text-[9px] text-muted-foreground">
        {icon} {label}
      </div>
      <div className={`mt-0.5 text-sm font-bold tabular-nums ${
        status === "warning" ? "text-amber-500" : "text-foreground"
      }`}>
        {value}
      </div>
    </div>
  );
}
