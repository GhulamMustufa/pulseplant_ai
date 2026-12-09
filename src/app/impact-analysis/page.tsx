"use client";

import { AlertTriangle, ArrowRight, Boxes, Clock, DollarSign, Gauge, TrendingDown, Zap, CheckCircle2, Activity, Scale } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { useAppState } from "@/lib/app-state";
import { getAffectedEquipment } from "@/lib/equipment";
import { simulationStageLabel } from "@/lib/simulation";

export default function ImpactAnalysisPage() {
  const { finding, equipmentGraph, stage, started } = useAppState();

  const affectedEquipment = getAffectedEquipment(equipmentGraph, "CHW-P-02");
  const affectedNodes = equipmentGraph.nodes.filter((n) => affectedEquipment.includes(n.id));
  const rootCauseNode = equipmentGraph.nodes.find((n) => n.isRootCause);

  // Determine if we're in a fault state
  const isFaultActive = finding.healthStatus === "warning" || finding.healthStatus === "critical";
  const pumpHealthScore = finding.healthScore;
  const healthDeficit = 94 - pumpHealthScore; // How far from healthy

  // Scenario A: Early maintenance intervention
  const scenarioA = {
    label: "Early Intervention",
    description: "Inspect the pump within the recommended 48-72 hour window",
    downtime: "2-3 hours",
    downtimeValue: 2.5,
    coolingPerformance: 95,
    energyImpact: "+3% temporary",
    energyValue: 3,
    affectedAssets: 0,
    urgency: "Scheduled",
    cost: "Low — routine bearing inspection",
    costValue: 1200,
    color: "emerald",
  };

  // Scenario B: Delayed maintenance
  const scenarioB = {
    label: "Delayed Intervention",
    description: "Continue operating without inspection for 2+ weeks",
    downtime: isFaultActive ? "12-48 hours" : "12-48 hours (projected)",
    downtimeValue: isFaultActive ? 24 : 24,
    coolingPerformance: isFaultActive ? Math.max(40, 100 - healthDeficit * 1.5) : 60,
    energyImpact: `+${Math.round(healthDeficit * 0.8)}% sustained`,
    energyValue: Math.round(healthDeficit * 0.8),
    affectedAssets: isFaultActive ? affectedNodes.length : 3,
    urgency: "Urgent",
    cost: isFaultActive ? "High — pump rebuild + downstream damage" : "High — pump rebuild + chiller impact",
    costValue: isFaultActive ? 18000 : 15000,
    color: "amber",
  };

  // Savings calculation
  const downtimeSaved = scenarioB.downtimeValue - scenarioA.downtimeValue;
  const costSaved = scenarioB.costValue - scenarioA.costValue;
  const performanceSaved = Math.round(scenarioA.coolingPerformance - scenarioB.coolingPerformance);

  return (
    <AppShell>
      <main id="main-content" className="flex-1 px-4 py-4 sm:px-6">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground">Comparative intervention analysis</div>
            <h1 className="mt-0.5 text-lg font-bold tracking-tight">What-If Impact Analysis</h1>
          </div>
          <Badge variant="secondary" className="text-[9px]">{simulationStageLabel(stage)}</Badge>
        </div>

        {/* Assumptions banner */}
        <Card className="mb-3 border-border">
          <CardContent className="flex items-start gap-3 p-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500/12">
              <Scale className="h-4 w-4 text-sky-500" />
            </div>
            <div>
              <div className="text-xs font-semibold">Illustrative Analysis</div>
              <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
                The estimates below are based on deterministic simulation data and standard maintenance cost models.
                All financial and operational figures are illustrative simulation estimates — not verified results.
                Actual costs and downtime vary based on site-specific conditions, contractor availability, and equipment age.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Current state summary */}
        <Card className="mb-3">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Current Equipment State</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-border p-3">
                <div className="text-[9px] text-muted-foreground">Pump Health</div>
                <div className={`mt-1 text-xl font-bold tabular-nums ${
                  finding.healthStatus === "warning" ? "text-amber-500" : "text-emerald-500"
                }`}>{pumpHealthScore}</div>
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="text-[9px] text-muted-foreground">Finding</div>
                <div className="mt-1 text-[11px] font-semibold">{finding.title}</div>
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="text-[9px] text-muted-foreground">Affected Equipment</div>
                <div className="mt-1 text-xl font-bold tabular-nums text-amber-500">
                  {isFaultActive ? affectedNodes.length : 0}
                </div>
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="text-[9px] text-muted-foreground">Root Cause</div>
                <div className="mt-1 text-[11px] font-semibold">
                  {rootCauseNode?.name ?? "None detected"}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Two-scenario comparison */}
        <div className="grid gap-3 lg:grid-cols-2">
          {/* Scenario A: Early intervention */}
          <Card className="border-emerald-500/20">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Scenario A
                </CardTitle>
                <Badge variant="success" className="text-[8px]">{scenarioA.urgency}</Badge>
              </div>
              <CardDescription className="text-[10px]">{scenarioA.label}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-3 text-[11px] leading-4 text-muted-foreground">{scenarioA.description}</p>

              <div className="space-y-2">
                {/* Downtime */}
                <div className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2">
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Clock className="h-3 w-3" /> Equipment downtime
                  </span>
                  <span className="text-[11px] font-bold text-emerald-500">{scenarioA.downtime}</span>
                </div>

                {/* Cooling performance */}
                <div className="rounded-md border border-border/60 px-3 py-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <Gauge className="h-3 w-3" /> Cooling performance
                    </span>
                    <span className="text-[11px] font-bold text-emerald-500">{scenarioA.coolingPerformance}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted/50">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${scenarioA.coolingPerformance}%` }} />
                  </div>
                </div>

                {/* Energy impact */}
                <div className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2">
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Zap className="h-3 w-3" /> Energy impact
                  </span>
                  <span className="text-[11px] font-bold text-emerald-500">{scenarioA.energyImpact}</span>
                </div>

                {/* Affected assets */}
                <div className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2">
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Activity className="h-3 w-3" /> Affected assets
                  </span>
                  <span className="text-[11px] font-bold text-emerald-500">{scenarioA.affectedAssets}</span>
                </div>

                {/* Cost */}
                <div className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2">
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <DollarSign className="h-3 w-3" /> Est. cost
                  </span>
                  <span className="text-[11px] font-bold">${scenarioA.costValue.toLocaleString()}</span>
                </div>
              </div>

              <div className="mt-3 rounded-md border border-emerald-500/15 bg-emerald-500/5 px-3 py-2">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-emerald-500">Assumptions</div>
                <ul className="mt-1 space-y-0.5">
                  <li className="text-[10px] leading-3 text-muted-foreground">• Scheduled during off-peak hours (22:00-23:30)</li>
                  <li className="text-[10px] leading-3 text-muted-foreground">• Bearing inspection and coupling alignment</li>
                  <li className="text-[10px] leading-3 text-muted-foreground">• No downstream equipment damage</li>
                  <li className="text-[10px] leading-3 text-muted-foreground">• Pump returned to baseline after repair</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Scenario B: Delayed intervention */}
          <Card className="border-amber-500/25">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <AlertTriangle className="h-4 w-4 text-amber-500" /> Scenario B
                </CardTitle>
                <Badge variant="warning" className="text-[8px]">{scenarioB.urgency}</Badge>
              </div>
              <CardDescription className="text-[10px]">{scenarioB.label}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-3 text-[11px] leading-4 text-muted-foreground">{scenarioB.description}</p>

              <div className="space-y-2">
                {/* Downtime */}
                <div className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2">
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Clock className="h-3 w-3" /> Equipment downtime
                  </span>
                  <span className="text-[11px] font-bold text-amber-500">{scenarioB.downtime}</span>
                </div>

                {/* Cooling performance */}
                <div className="rounded-md border border-border/60 px-3 py-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <Gauge className="h-3 w-3" /> Cooling performance
                    </span>
                    <span className="text-[11px] font-bold text-amber-500">{Math.round(scenarioB.coolingPerformance)}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted/50">
                    <div className="h-full rounded-full bg-amber-500" style={{ width: `${scenarioB.coolingPerformance}%` }} />
                  </div>
                </div>

                {/* Energy impact */}
                <div className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2">
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Zap className="h-3 w-3" /> Energy impact
                  </span>
                  <span className="text-[11px] font-bold text-amber-500">{scenarioB.energyImpact}</span>
                </div>

                {/* Affected assets */}
                <div className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2">
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Activity className="h-3 w-3" /> Affected assets
                  </span>
                  <span className="text-[11px] font-bold text-amber-500">{scenarioB.affectedAssets}</span>
                </div>

                {/* Cost */}
                <div className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2">
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <DollarSign className="h-3 w-3" /> Est. cost
                  </span>
                  <span className="text-[11px] font-bold text-amber-500">${scenarioB.costValue.toLocaleString()}</span>
                </div>
              </div>

              <div className="mt-3 rounded-md border border-amber-500/15 bg-amber-500/5 px-3 py-2">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-amber-500">Assumptions</div>
                <ul className="mt-1 space-y-0.5">
                  <li className="text-[10px] leading-3 text-muted-foreground">• Pump continues to deteriorate over 2+ weeks</li>
                  <li className="text-[10px] leading-3 text-muted-foreground">• Bearing failure leads to coupling damage</li>
                  <li className="text-[10px] leading-3 text-muted-foreground">• Reduced cooling flow impacts chiller efficiency</li>
                  <li className="text-[10px] leading-3 text-muted-foreground">• Emergency repair required during operating hours</li>
                  <li className="text-[10px] leading-3 text-muted-foreground">• Downstream equipment may need inspection</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Savings summary */}
        <Card className="mt-3 border-emerald-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <TrendingDown className="h-4 w-4 text-emerald-500" /> Estimated Savings from Early Intervention
            </CardTitle>
            <CardDescription className="text-[10px]">
              Illustrative comparison — not verified financial results
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-center">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-emerald-500">Downtime Saved</div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-500">{downtimeSaved}h</div>
                <div className="text-[9px] text-muted-foreground">{scenarioB.downtimeValue}h → {scenarioA.downtimeValue}h</div>
              </div>
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-center">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-emerald-500">Cost Avoided</div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-500">${costSaved.toLocaleString()}</div>
                <div className="text-[9px] text-muted-foreground">${scenarioB.costValue.toLocaleString()} → ${scenarioA.costValue.toLocaleString()}</div>
              </div>
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-center">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-emerald-500">Performance Preserved</div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-500">+{performanceSaved}%</div>
                <div className="text-[9px] text-muted-foreground">{Math.round(scenarioB.coolingPerformance)}% → {scenarioA.coolingPerformance}%</div>
              </div>
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-md border border-border/60 px-3 py-2">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground" />
              <p className="text-[10px] leading-4 text-muted-foreground">
                These estimates are derived from the current simulation state (health score {pumpHealthScore}, {affectedNodes.length} downstream assets affected).
                The cost model assumes standard commercial building maintenance rates. Actual results depend on site-specific
                conditions, contractor pricing, and equipment condition at the time of repair.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Quick links */}
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Link href="/digital-twin">
            <Card className="group flex items-center gap-3 border-emerald-500/20 p-3 transition hover:border-emerald-500/40">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12">
                <Boxes className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold">Digital Twin</div>
                <div className="text-[10px] text-muted-foreground">3D equipment view</div>
              </div>
              <ArrowRight className="h-3 w-3 text-muted-foreground transition group-hover:translate-x-1" />
            </Card>
          </Link>
          <Link href="/diagnostics">
            <Card className="group flex items-center gap-3 border-sky-500/15 p-3 transition hover:border-sky-500/30">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/12">
                <Activity className="h-4 w-4 text-sky-500" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold">Diagnostics</div>
                <div className="text-[10px] text-muted-foreground">Root cause analysis</div>
              </div>
              <ArrowRight className="h-3 w-3 text-muted-foreground transition group-hover:translate-x-1" />
            </Card>
          </Link>
          <Link href="/maintenance">
            <Card className="group flex items-center gap-3 border-amber-500/15 p-3 transition hover:border-amber-500/30">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/12">
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold">Maintenance</div>
                <div className="text-[10px] text-muted-foreground">Schedule inspection</div>
              </div>
              <ArrowRight className="h-3 w-3 text-muted-foreground transition group-hover:translate-x-1" />
            </Card>
          </Link>
        </div>
      </main>
    </AppShell>
  );
}
