"use client";

import { AlertTriangle, ArrowRight, Brain, CheckCircle2, Eye, Sparkles, Wrench } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ReasoningPipeline } from "@/components/dashboard/ReasoningPipeline";
import { useAppState } from "@/lib/app-state";
import { simulationStageLabel } from "@/lib/simulation";
import { buildReasoningTrace } from "@/lib/reasoning";

export default function DiagnosticsPage() {
  const { finding, readings, recurrence, stage, started, streaming, workOrder, recoveryStatus, aiNarrative, createInspectionTask } = useAppState();
  const canCreateTask = finding.code === "PUMP_DETERIORATION" && stage === "warning-paused" && !workOrder;
  const reasoningTrace = buildReasoningTrace(readings, finding);

  const severityLabel = finding.healthStatus === "unknown" ? "Unknown" : finding.severity === "critical" ? "Urgent" : "Needs attention";
  const isAlert = finding.healthStatus === "warning" || finding.healthStatus === "critical";

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        {/* Compact header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground">CHW-P-02 · Detection analysis</div>
            <h1 className="mt-0.5 text-lg font-bold tracking-tight">What's Happening?</h1>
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

        {/* ═══ Finding card — simplified to icon + title + badges ═══ */}
        <Card className={isAlert ? "border-amber-500/25" : finding.healthStatus === "healthy" ? "border-emerald-500/20" : "border-border"}>
          <CardContent className="p-4">
            <div className="flex items-start gap-4">
              {/* Status icon */}
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
                isAlert ? "bg-amber-500/12" : finding.healthStatus === "healthy" ? "bg-emerald-500/12" : "bg-muted/50"
              }`}>
                <AlertTriangle className={`h-6 w-6 ${
                  isAlert ? "text-amber-500" : finding.healthStatus === "healthy" ? "text-emerald-500" : "text-muted-foreground"
                }`} />
              </div>

              {/* Title + badges */}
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

              {/* Health score number */}
              <div className="shrink-0 text-right">
                <div className={`text-2xl font-bold tabular-nums ${
                  isAlert ? "text-amber-500" : finding.healthStatus === "healthy" ? "text-emerald-500" : "text-muted-foreground"
                }`}>
                  {finding.healthStatus === "unknown" ? "—" : finding.healthScore}
                </div>
                <div className="text-[9px] text-muted-foreground">health score</div>
              </div>
            </div>

            {/* Evidence + cause — compact two-column */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Evidence</div>
                <ul className="mt-1.5 space-y-1">
                  {finding.evidence.map((item) => (
                    <li key={item} className="flex gap-1.5 text-[11px] leading-4">
                      <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-amber-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-border bg-background/30 p-3">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Likely cause</div>
                <div className="mt-1 text-[11px] font-medium leading-4">{finding.likelyCause}</div>
                {finding.alternatives.length > 0 && (
                  <>
                    <div className="mt-2 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Alternatives</div>
                    <div className="mt-1 text-[10px] text-muted-foreground">
                      {finding.alternatives.join(" · ")}
                    </div>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ═══ Reasoning pipeline — visual flow, not text log ═══ */}
        <Card className="mt-3 border-sky-500/15">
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

        {/* ═══ AI explanation — compact single row ═══ */}
        {started && aiNarrative.status !== "idle" && (
          <Card className="mt-3">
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

        {/* ═══ Action bar — single CTA ═══ */}
        <Card className={`mt-3 ${canCreateTask ? "border-amber-500/25" : "border-border"}`}>
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <Wrench className={`h-5 w-5 ${canCreateTask ? "text-amber-500" : "text-muted-foreground"}`} />
              <div>
                <div className="text-sm font-semibold">{finding.recommendedAction}</div>
                <div className="text-[11px] text-muted-foreground">
                  {canCreateTask ? "Ready to create task" : workOrder ? `Task ${workOrder.id} active` : "No action needed"}
                </div>
              </div>
            </div>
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
          </CardContent>
        </Card>
      </main>
    </AppShell>
  );
}
