"use client";

import { AlertTriangle, ArrowRight, Brain, CheckCircle2, Eye, Sparkles, ShieldCheck, Wrench } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { useAppState } from "@/lib/app-state";
import { getStageGuidance, simulationStageLabel } from "@/lib/simulation";
import { buildReasoningTrace } from "@/lib/reasoning";

export default function DiagnosticsPage() {
  const { finding, readings, recurrence, stage, started, streaming, workOrder, recoveryStatus, events, aiNarrative, createInspectionTask } = useAppState();
  const canCreateTask = finding.code === "PUMP_DETERIORATION" && stage === "warning-paused" && !workOrder;
  const guidance = getStageGuidance(stage, started, workOrder?.status, recoveryStatus);
  const reasoningTrace = buildReasoningTrace(readings, finding);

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
            <div className="text-xs text-muted-foreground">Meridian Commercial Tower · CHW-P-02</div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">What's Happening?</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">
              <Brain className="mr-1 h-3 w-3" /> Detection engine analysis
            </Badge>
            <Badge variant="secondary">SIMULATED DATA · {simulationStageLabel(stage)}</Badge>
          </div>
        </div>

        {/* Stage guidance banner */}
        <div className="mb-4 rounded-lg border border-border bg-card/40 p-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">{guidance.shortMessage}</span>
            {streaming && <span className="text-[10px] text-sky-500">· live data streaming</span>}
            <span className="text-muted-foreground">·</span>
            <span className="text-xs text-muted-foreground">Next: {guidance.nextAction}</span>
          </div>
          <div className="mt-1 text-xs leading-5 text-muted-foreground">{guidance.explanation}</div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
          {/* Finding detail card */}
          <Card className="border-amber-500/25">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Badge variant={finding.healthStatus === "healthy" ? "success" : finding.healthStatus === "unknown" ? "secondary" : "warning"} className="mb-3">
                    {finding.healthStatus === "unknown" ? "Unknown" : finding.healthStatus}
                  </Badge>
                  <CardTitle>{finding.title}</CardTitle>
                  <CardDescription className="mt-2">This finding is based on the readings shown below.</CardDescription>
                  {recurrence && <Badge variant="destructive" className="mt-3">Recurring deterioration</Badge>}
                </div>
                <AlertTriangle className={`h-8 w-8 ${finding.healthStatus === "healthy" ? "text-emerald-500" : "text-amber-500"}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">What happened?</div>
                  <ul className="mt-3 space-y-2">
                    {finding.evidence.map((item) => (
                      <li key={item} className="flex gap-2 text-sm">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-border bg-background/30 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Why might this be happening?</div>
                  <div className="mt-2 text-sm font-semibold">{finding.likelyCause}</div>
                  <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Other possible causes</div>
                  <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                    {finding.alternatives.map((item) => <li key={item}>• {item}</li>)}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardDescription>How serious is it?</CardDescription>
                <CardTitle className="text-2xl">{finding.healthStatus === "unknown" ? "Unknown" : finding.severity === "critical" ? "Urgent" : "Needs attention"}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full transition-all duration-700 ${finding.healthStatus === "healthy" ? "bg-emerald-500" : finding.healthStatus === "unknown" ? "bg-muted-foreground" : "bg-amber-500"}`} style={{ width: `${finding.healthScore}%` }} /></div>
                <div className="flex justify-between text-xs"><span className="text-muted-foreground">Uncertainty</span><span className="font-medium">{finding.uncertainty}</span></div>
                {finding.illustrativeRiskWindow && (
                  <div className="rounded-lg border border-border p-3 text-xs text-muted-foreground">
                    {finding.illustrativeRiskWindow}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardDescription>Human-review status</CardDescription>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Eye className="h-4 w-4 text-sky-500" /> Pending technician review
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                This finding is advisory. A technician must confirm inspection actions; no repair is authorised automatically.
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Detection reasoning trace */}
        <Card className="mt-4 border-sky-500/20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Brain className="h-4 w-4 text-sky-500" /> How the detection engine reached this conclusion
              </CardTitle>
              {streaming && (
                <span className="flex items-center gap-1 text-[10px] text-sky-500">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" /> evaluating live
                </span>
              )}
            </div>
            <CardDescription>Step-by-step reasoning applied to each reading as it arrives</CardDescription>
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

        {/* AI explanation — auto-fetched */}
        {started && (
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-violet-500" /> AI explanation
              </CardTitle>
              <CardDescription>Automatically generated when the finding changes</CardDescription>
            </CardHeader>
            <CardContent>
              {aiNarrative.status === "fetching" && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-500" /> AI is analysing...
                </div>
              )}
              {aiNarrative.status === "live" && aiNarrative.explanation && (
                <div className="space-y-2">
                  <Badge variant="success" className="text-[9px]">Live AI explanation</Badge>
                  <div className="text-sm leading-5 text-foreground">{aiNarrative.explanation.summary}</div>
                  <div className="text-xs text-muted-foreground">
                    <span className="font-medium">Likely cause: </span>{aiNarrative.explanation.likelyCause}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    <span className="font-medium">Recommendation: </span>{aiNarrative.explanation.recommendedAction}
                  </div>
                </div>
              )}
              {aiNarrative.status === "fallback" && (
                <div className="space-y-2">
                  <Badge variant="secondary" className="text-[9px]">Deterministic fallback</Badge>
                  <div className="text-sm leading-5 text-muted-foreground">{finding.evidence.join(" ")}</div>
                  <div className="text-xs text-muted-foreground">
                    <span className="font-medium">Likely cause: </span>{finding.likelyCause}
                  </div>
                  <div className="text-[10px] text-muted-foreground">AI provider not configured. Showing deterministic evidence.</div>
                </div>
              )}
              {aiNarrative.status === "idle" && (
                <div className="text-xs text-muted-foreground">AI explanation will appear automatically when a finding is detected.</div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-emerald-500" /> Recommended inspection
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              <p>{finding.recommendedAction}</p>
              {canCreateTask ? (
                <Button size="sm" className="mt-4" onClick={createInspectionTask}>
                  <Wrench className="h-4 w-4" /> Create Inspection Task
                </Button>
              ) : workOrder ? (
                <Link href="/maintenance" className="mt-4 inline-block">
                  <Button size="sm" variant="outline">
                    <Wrench className="h-4 w-4" /> Open task · {workOrder.status.replaceAll("_", " ")} <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              ) : <div className="mt-4 text-xs text-muted-foreground">A task can be created when a deterioration warning is detected.</div>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Event timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {events.length ? events.slice(0, 6).map((event) => (
                <div key={event.id} className="grid grid-cols-[48px_1fr] gap-3 text-xs">
                  <span className="font-mono text-muted-foreground">{event.timestamp.slice(11, 16)}</span>
                  <span>{event.message}</span>
                </div>
              )) : <div className="text-xs text-muted-foreground">Start the demo to build an event timeline.</div>}
            </CardContent>
          </Card>
        </div>
      </main>
    </AppShell>
  );
}
