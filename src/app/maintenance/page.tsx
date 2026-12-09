"use client";

import Link from "next/link";
import { CheckCircle2, ClipboardCheck, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { useAppState } from "@/lib/app-state";
import { simulationStageLabel } from "@/lib/simulation";

const STATUS_STEPS = ["assigned", "scheduled", "in_progress", "repair_complete", "verified_closed"] as const;
const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  assigned: "Assigned",
  scheduled: "Scheduled",
  in_progress: "In progress",
  repair_complete: "Repair complete",
  verified_closed: "Verified closed",
  rejected: "Not scheduled",
  reopened: "Reopened",
};

function readingValue(value: number | null | undefined, unit: string): string {
  return value === null || value === undefined ? "—" : `${value.toFixed(1)} ${unit}`;
}

export default function MaintenancePage() {
  const {
    role,
    setRole,
    workOrder,
    recoveryStatus,
    stage,
    finding,
    createInspectionTask,
    approveWorkOrder,
    rejectWorkOrder,
    startInspection,
    completeRepair,
    verifyRecovery,
  } = useAppState();

  const canCreateTask = finding.code === "PUMP_DETERIORATION" && stage === "warning-paused" && !workOrder;
  const currentIndex = workOrder ? STATUS_STEPS.indexOf(workOrder.status as typeof STATUS_STEPS[number]) : -1;

  return (
    <AppShell>
      <main id="main-content" className="flex-1 px-4 py-4 sm:px-6">
        {/* Compact header */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground">CHW-P-02 · Work orders</div>
            <h1 className="mt-0.5 text-lg font-bold tracking-tight">Maintenance Tasks</h1>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Maintenance role"
              value={role}
              onChange={(event) => setRole(event.target.value as typeof role)}
              className="h-8 rounded-lg border border-border bg-card px-3 text-xs"
            >
              <option value="facility-manager">Facility manager</option>
              <option value="maintenance-technician">Maintenance technician</option>
            </select>
            <Badge variant="secondary" className="text-[9px]">{simulationStageLabel(stage)}</Badge>
          </div>
        </div>

        {!workOrder ? (
          /* ═══ No task state — single card ═══ */
          <Card>
            <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/50">
                <Wrench className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <div className="text-sm font-semibold">No active task</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {canCreateTask
                    ? "A deterioration warning has been detected. Create a task to begin."
                    : "Tasks are created when a sustained warning is detected."}
                </div>
              </div>
              {canCreateTask ? (
                <Button size="md" onClick={createInspectionTask} className="bg-amber-600 from-amber-600 to-orange-600">
                  <Wrench className="h-4 w-4" /> Create Task
                </Button>
              ) : (
                <Link href="/dashboard">
                  <Button size="md" variant="outline">Back to Dashboard</Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ) : (
          <>
            {/* ═══ Work-order progress card — the focal point ═══ */}
            <Card className={workOrder.status === "verified_closed" ? "border-emerald-500/25" : "border-amber-500/20"}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardDescription className="text-[10px]">{workOrder.id}</CardDescription>
                    <CardTitle className="text-base">{workOrder.title}</CardTitle>
                  </div>
                  <Badge variant={workOrder.status === "verified_closed" ? "success" : "warning"} className="text-[9px]">
                    {STATUS_LABELS[workOrder.status]}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                {/* Visual progress bar — 5 segments */}
                <div className="mb-2 flex items-center justify-between text-[9px] text-muted-foreground">
                  <span>Assigned</span>
                  <span>Scheduled</span>
                  <span>In progress</span>
                  <span>Repair</span>
                  <span>Verified</span>
                </div>
                <div className="flex gap-1" aria-label="Work order progress">
                  {STATUS_STEPS.map((step, index) => {
                    const isComplete = index <= currentIndex;
                    const isCurrent = index === currentIndex;
                    return (
                      <div key={step} className="flex-1">
                        <div
                          className={`h-2.5 rounded-full transition-all duration-500 ${
                            isComplete
                              ? workOrder.status === "verified_closed" ? "bg-emerald-500" : "bg-amber-500"
                              : "bg-muted"
                          } ${isCurrent ? "ring-2 ring-amber-500/30 ring-offset-1 ring-offset-background" : ""}`}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Assignee + schedule — compact */}
                <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-lg border border-border p-2.5">
                    <div className="text-[9px] text-muted-foreground">Assignee</div>
                    <div className="mt-0.5 font-medium">{workOrder.assignee ?? "Unassigned"}</div>
                  </div>
                  <div className="rounded-lg border border-border p-2.5">
                    <div className="text-[9px] text-muted-foreground">Scheduled</div>
                    <div className="mt-0.5 font-medium">{workOrder.scheduledWindow ?? "—"}</div>
                  </div>
                  <div className="rounded-lg border border-border p-2.5">
                    <div className="text-[9px] text-muted-foreground">Priority</div>
                    <div className="mt-0.5 font-medium uppercase">{workOrder.priority}</div>
                  </div>
                </div>

                {/* Action buttons — context-aware */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {workOrder.status === "assigned" && role === "facility-manager" && (
                    <>
                      <Button size="md" onClick={approveWorkOrder}>Schedule inspection</Button>
                      <Button size="md" variant="outline" onClick={rejectWorkOrder}>Not now</Button>
                    </>
                  )}
                  {["assigned", "scheduled"].includes(workOrder.status) && role === "maintenance-technician" && (
                    <Button size="md" onClick={startInspection}>Start inspection</Button>
                  )}
                  {workOrder.status === "in_progress" && role === "maintenance-technician" && (
                    <Button size="md" onClick={completeRepair}>
                      <Wrench className="h-4 w-4" /> Mark Repair Completed
                    </Button>
                  )}
                  {workOrder.status === "repair_complete" && stage === "recovery-verification" && (
                    <Button size="md" onClick={verifyRecovery}>
                      <ClipboardCheck className="h-4 w-4" /> Verify Recovery
                    </Button>
                  )}
                  {workOrder.status === "rejected" && (
                    <div className="text-xs text-muted-foreground">The facility manager rejected this recommendation.</div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* ═══ Before/after reading comparison — visual ═══ */}
            <Card className="mt-3">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Reading comparison</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-3">
                  {/* Before */}
                  <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-amber-500">Before</div>
                    <div className="mt-2 space-y-1.5">
                      {[
                        ["Vibration", readingValue(workOrder.beforeReadings.vibrationMmS, "mm/s")],
                        ["Power", readingValue(workOrder.beforeReadings.powerKw, "kW")],
                        ["Temp", readingValue(workOrder.beforeReadings.temperatureC, "°C")],
                      ].map(([label, value]) => (
                        <div key={label} className="flex justify-between text-[11px]">
                          <span className="text-muted-foreground">{label}</span>
                          <span className="font-semibold tabular-nums">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Arrow */}
                  <div className="flex items-center justify-center">
                    <div className="flex flex-col items-center gap-1">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-full ${
                        recoveryStatus === "met" ? "bg-emerald-500/12" : "bg-muted/50"
                      }`}>
                        {recoveryStatus === "met" ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Wrench className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                      <span className={`text-[9px] font-medium ${
                        recoveryStatus === "met" ? "text-emerald-500" : "text-muted-foreground"
                      }`}>
                        {recoveryStatus === "met" ? "Verified" : "Pending"}
                      </span>
                    </div>
                  </div>

                  {/* After */}
                  <div className={`rounded-lg border p-3 ${
                    recoveryStatus === "met" ? "border-emerald-500/20 bg-emerald-500/5" : "border-border bg-muted/20"
                  }`}>
                    <div className={`text-[9px] font-semibold uppercase tracking-wider ${
                      recoveryStatus === "met" ? "text-emerald-500" : "text-muted-foreground"
                    }`}>After</div>
                    <div className="mt-2 space-y-1.5">
                      {[
                        ["Vibration", readingValue(workOrder.afterReadings?.vibrationMmS, "mm/s")],
                        ["Power", readingValue(workOrder.afterReadings?.powerKw, "kW")],
                        ["Temp", readingValue(workOrder.afterReadings?.temperatureC, "°C")],
                      ].map(([label, value]) => (
                        <div key={label} className="flex justify-between text-[11px]">
                          <span className="text-muted-foreground">{label}</span>
                          <span className="font-semibold tabular-nums">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Recovery status banner — only when relevant */}
                {recoveryStatus === "met" && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      Recovery Verified — readings meet the configured criteria.
                    </span>
                  </div>
                )}
                {recoveryStatus === "not_met" && (
                  <div className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                    <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                      Recovery not yet verified — latest readings do not meet criteria.
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </AppShell>
  );
}
