"use client";

import Link from "next/link";
import { CheckCircle2, ClipboardCheck, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { useAppState } from "@/lib/app-state";
import { getStageGuidance, simulationStageLabel } from "@/lib/simulation";

function readingValue(value: number | null | undefined, unit: string): string {
  return value === null || value === undefined ? "—" : `${value.toFixed(1)} ${unit}`;
}

export default function MaintenancePage() {
  const {
    role,
    setRole,
    workOrders,
    workOrder,
    recoveryStatus,
    stage,
    started,
    finding,
    events,
    createInspectionTask,
    approveWorkOrder,
    rejectWorkOrder,
    startInspection,
    completeRepair,
    verifyRecovery,
  } = useAppState();
  const statusLabels: Record<string, string> = {
    open: "Open",
    assigned: "Assigned",
    scheduled: "Scheduled",
    in_progress: "In progress",
    repair_complete: "Repair complete",
    verified_closed: "Verified closed",
    rejected: "Not scheduled",
    reopened: "Reopened",
  };
  const canCreateTask = finding.code === "PUMP_DETERIORATION" && stage === "warning-paused" && !workOrder;
  const guidance = getStageGuidance(stage, started, workOrder?.status, recoveryStatus);

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs text-muted-foreground">Meridian Commercial Tower · CHW-P-02</div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">Maintenance Tasks</h1>
            <Badge variant="secondary" className="mt-2">SIMULATED DATA · {simulationStageLabel(stage)}</Badge>
          </div>
          <select
            aria-label="Maintenance role"
            value={role}
            onChange={(event) => setRole(event.target.value as typeof role)}
            className="h-9 rounded-lg border border-border bg-card px-3 text-xs"
          >
            <option value="facility-manager">Facility manager</option>
            <option value="maintenance-technician">Maintenance technician</option>
          </select>
        </div>

        {/* Stage guidance banner */}
        <div className="mb-4 rounded-lg border border-border bg-card/40 p-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">{guidance.shortMessage}</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-xs text-muted-foreground">Next: {guidance.nextAction}</span>
          </div>
          <div className="mt-1 text-xs leading-5 text-muted-foreground">{guidance.explanation}</div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_1.5fr]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Inspection task queue</CardTitle>
              <CardDescription>Tasks are created from the active deterministic finding</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {workOrders.length > 0 ? workOrders.map((task) => (
                <div key={task.id} className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-muted-foreground">{task.id}</span>
                    <Badge variant={task.status === "verified_closed" ? "success" : "warning"}>{task.priority} priority</Badge>
                  </div>
                  <div className="mt-2 font-semibold">{task.title}</div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    Finding: {task.findingCode ?? "Pump condition review"} · {statusLabels[task.status]}
                  </div>
                  {task.findingEvidence?.map((evidence) => (
                    <div key={evidence} className="mt-2 text-xs leading-5 text-muted-foreground">{evidence}</div>
                  ))}
                  <div className="mt-2 text-xs text-muted-foreground">
                    {task.assignee ?? "Unassigned"} · {task.scheduledWindow ?? "No maintenance window selected"}
                  </div>
                </div>
              )) : (
                <div className="rounded-lg border border-border p-4 text-sm">
                  <div className="font-medium">No inspection task has been created yet.</div>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    Advance the gradual deterioration simulation until PulsePlant detects a warning, then create a task from that finding.
                  </p>
                  <Link href="/dashboard" className="mt-3 inline-block">
                    <Button size="sm" variant="outline">Open Building Overview</Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardDescription>Active simulated work order</CardDescription>
                  <CardTitle className="mt-1 text-base">
                    {workOrder ? `${workOrder.id} · ${workOrder.title}` : "No active task"}
                  </CardTitle>
                  <CardDescription className="mt-1">This demo does not perform physical maintenance.</CardDescription>
                </div>
                {workOrder && <Badge variant={workOrder.status === "verified_closed" ? "success" : "warning"}>{statusLabels[workOrder.status]}</Badge>}
              </div>
            </CardHeader>
            <CardContent>
              {!workOrder ? (
                <div className="rounded-lg border border-border p-4 text-sm">
                  {canCreateTask ? (
                    <>
                      <p className="text-muted-foreground">An inspection can be created from the current pump-wear finding.</p>
                      <Button size="sm" className="mt-3" onClick={createInspectionTask}>Create Inspection Task</Button>
                    </>
                  ) : <p className="text-muted-foreground">No task exists until a sustained warning is reviewed.</p>}
                </div>
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-border p-4">
                      <div className="text-xs text-muted-foreground">Assigned technician</div>
                      <div className="mt-1 text-sm font-semibold">{workOrder.assignee ?? "Unassigned"}</div>
                      <div className="mt-3 text-xs text-muted-foreground">Inspection action from finding</div>
                      <div className="mt-1 text-sm">{workOrder.title}</div>
                    </div>
                    <div className="rounded-lg border border-border p-4">
                      <div className="text-xs text-muted-foreground">Work status</div>
                      <div className="mt-2 flex gap-1" aria-label="Work order progress">
                        {["assigned", "scheduled", "in_progress", "repair_complete", "verified_closed"].map((step) => {
                          const ordered = ["assigned", "scheduled", "in_progress", "repair_complete", "verified_closed"];
                          const currentIndex = ordered.indexOf(workOrder.status);
                          const stepIndex = ordered.indexOf(step);
                          return <div key={step} className={`h-2 flex-1 rounded-full ${stepIndex <= currentIndex ? "bg-emerald-500" : "bg-muted"}`} />;
                        })}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {workOrder.status === "assigned" && role === "facility-manager" && (
                          <>
                            <Button size="sm" onClick={approveWorkOrder}>Schedule inspection</Button>
                            <Button size="sm" variant="outline" onClick={rejectWorkOrder}>Not now</Button>
                          </>
                        )}
                        {["assigned", "scheduled"].includes(workOrder.status) && role === "maintenance-technician" && (
                          <Button size="sm" onClick={startInspection}>Start inspection</Button>
                        )}
                        {workOrder.status === "in_progress" && role === "maintenance-technician" && (
                          <Button size="sm" onClick={completeRepair}><Wrench className="h-4 w-4" /> Mark Repair Completed</Button>
                        )}
                        {workOrder.status === "repair_complete" && stage === "recovery-verification" && (
                          <Button size="sm" onClick={verifyRecovery}><ClipboardCheck className="h-4 w-4" /> Verify Recovery</Button>
                        )}
                      </div>
                    </div>
                  </div>

                  {workOrder.status === "scheduled" && (
                    <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs">
                      Inspection scheduled for {workOrder.scheduledWindow}. A technician must inspect the pump before any repair.
                    </div>
                  )}
                  {workOrder.status === "rejected" && (
                    <div className="mt-4 rounded-lg border border-border p-3 text-xs text-muted-foreground">
                      The facility manager rejected this recommendation. No repair was performed.
                    </div>
                  )}

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-border p-4">
                      <div className="text-xs font-semibold">Before repair · finding reading</div>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                        <div><div className="text-muted-foreground">Vibration</div><div className="mt-1 font-semibold">{readingValue(workOrder.beforeReadings.vibrationMmS, "mm/s")}</div></div>
                        <div><div className="text-muted-foreground">Power</div><div className="mt-1 font-semibold">{readingValue(workOrder.beforeReadings.powerKw, "kW")}</div></div>
                        <div><div className="text-muted-foreground">Temp</div><div className="mt-1 font-semibold">{readingValue(workOrder.beforeReadings.temperatureC, "°C")}</div></div>
                      </div>
                    </div>
                    <div className="rounded-lg border border-border p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">After repair · simulated</span>
                        <Badge variant={recoveryStatus === "met" ? "success" : "secondary"}>
                          {recoveryStatus === "met"
                            ? "Recovery Verified"
                            : stage === "recovery-verification"
                              ? "Recovery Not Yet Verified"
                              : "Pending verification"}
                        </Badge>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                        <div><div className="text-muted-foreground">Vibration</div><div className="mt-1 font-semibold">{readingValue(workOrder.afterReadings?.vibrationMmS, "mm/s")}</div></div>
                        <div><div className="text-muted-foreground">Power</div><div className="mt-1 font-semibold">{readingValue(workOrder.afterReadings?.powerKw, "kW")}</div></div>
                        <div><div className="text-muted-foreground">Temp</div><div className="mt-1 font-semibold">{readingValue(workOrder.afterReadings?.temperatureC, "°C")}</div></div>
                      </div>
                    </div>
                  </div>

                  {recoveryStatus === "met" && (
                    <div className="mt-4 flex items-start gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <div>
                        <div className="font-semibold">Recovery Verified</div>
                        <div className="mt-1 text-xs text-muted-foreground">The latest illustrative readings meet the configured recovery criteria. Continue monitoring.</div>
                      </div>
                    </div>
                  )}
                  {recoveryStatus === "not_met" && (
                    <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4 text-sm">
                      <div className="font-semibold">Recovery Not Yet Verified</div>
                      <div className="mt-1 text-xs text-muted-foreground">The latest readings do not meet the configured recovery criteria; keep the task open.</div>
                    </div>
                  )}
                </>
              )}
              {events.length > 0 && (
                <div className="mt-4 border-t border-border pt-4">
                  <div className="mb-2 text-xs font-semibold">Shared simulation event history</div>
                  <div className="space-y-2">
                    {events.slice(0, 4).map((event) => (
                      <div key={event.id} className="text-xs text-muted-foreground">{event.message}</div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </AppShell>
  );
}
