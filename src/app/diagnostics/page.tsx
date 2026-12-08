"use client";

import { AlertTriangle, ArrowRight, BrainCircuit, CheckCircle2, Eye, ShieldCheck, Wrench } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { useAppState } from "@/lib/app-state";

export default function DiagnosticsPage() {
  const { finding, recurrence } = useAppState();

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs text-muted-foreground">Meridian Commercial Tower · CHW-P-02</div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">What's Happening?</h1>
          </div>
          <Badge variant="secondary">
            <BrainCircuit className="mr-1 h-3 w-3" /> What PulsePlant found · Human review needed
          </Badge>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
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
                <AlertTriangle className="h-8 w-8 text-amber-500" />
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
                <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full w-[78%] rounded-full bg-amber-500" /></div>
                <div className="flex justify-between text-xs"><span className="text-muted-foreground">Uncertainty</span><span className="font-medium">{finding.uncertainty}</span></div>
                <div className="rounded-lg border border-border p-3 text-xs text-muted-foreground">
                  {finding.illustrativeRiskWindow}
                </div>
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

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-emerald-500" /> Recommended inspection
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              <p>{finding.recommendedAction}</p>
              {finding.code === "PUMP_DETERIORATION" && (
                <Link href="/maintenance" className="mt-4 inline-block">
                  <Button size="sm" variant="outline">
                    <Wrench className="h-4 w-4" /> Open maintenance <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">What stage are the readings at?</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                {["Baseline", "Change", "Sustained", "Inspection"].map((stage, index) => (
                  <div key={stage} className="flex flex-1 items-center">
                    <div className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ${
                      index < 3 ? "bg-amber-500 text-black" : "border border-border text-muted-foreground"
                    }`}>{index + 1}</div>
                    {index < 3 && <div className="h-px flex-1 bg-amber-500/50" />}
                  </div>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-4 text-[9px] text-muted-foreground">
                <span>Baseline</span><span>Change</span><span>Sustained</span><span>Action</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </AppShell>
  );
}
