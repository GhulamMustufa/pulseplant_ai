"use client";

import { CheckCircle2, ClipboardCheck, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { useAppState } from "@/lib/app-state";

export default function MaintenancePage() {
  const {
    role,
    setRole,
    workOrderStatus,
    recoveryStatus,
    recurrence,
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
  const status = statusLabels[workOrderStatus];
  const recovery = recoveryStatus === "met" ? "Met" : recoveryStatus === "not_met" ? "Not met" : "Pending";

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="text-xs text-muted-foreground">Meridian Commercial Tower · CHW-P-02</div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight">Maintenance Tasks</h1>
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
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_1.5fr]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tasks needing attention</CardTitle>
              <CardDescription>Ranked by likely urgency and possible disruption</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-muted-foreground">WO-1048</span>
                  <Badge variant="warning">High priority</Badge>
                </div>
                <div className="mt-2 font-semibold">Inspect pump coupling and bearings</div>
                <div className="mt-2 text-xs leading-5 text-muted-foreground">
                  Sustained vibration rise and load-relative power increase may indicate mechanical resistance.
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div><div className="text-muted-foreground">Risk</div><div className="font-medium">Elevated</div></div>
                  <div><div className="text-muted-foreground">Impact</div><div className="font-medium">Cooling disruption</div></div>
                </div>
                <div className="mt-3 rounded-md border border-border p-3 text-xs">
                  <span className="text-muted-foreground">Recommended window:</span>{" "}
                  <span className="font-medium">Tonight, 22:00–23:30 off-peak</span>
                </div>
              </div>

              <div className="rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-muted-foreground">WO-1049</span>
                  <Badge variant="secondary">Medium</Badge>
                </div>
                <div className="mt-2 text-sm font-semibold">Inspect vibration sensor mount</div>
                <div className="mt-1 text-xs text-muted-foreground">Next off-peak period · Preventive follow-up</div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardDescription>Active work order</CardDescription>
                  <CardTitle className="mt-1 text-base">WO-1048 · Coupling and bearing inspection</CardTitle>
                  <CardDescription className="mt-1">Before/after values are simulated; this demo does not perform physical maintenance.</CardDescription>
                </div>
                <Badge variant={status === "Verified closed" ? "success" : "warning"}>{status}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border p-4">
                  <div className="text-xs text-muted-foreground">Assigned technician</div>
                  <div className="mt-1 text-sm font-semibold">Daniel Lee</div>
                  <div className="mt-3 text-xs text-muted-foreground">Suggested action</div>
                  <div className="mt-1 text-sm">Inspect coupling alignment, bearing play, and motor mounts.</div>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <div className="text-xs text-muted-foreground">Work status</div>
                  <div className="mt-2 flex items-center gap-2">
                    {["Assigned", "Scheduled", "In progress", "Repair complete", "Verified closed"].map((step, index) => (
                      <div key={step} className={`h-2 flex-1 rounded-full ${index <= ({
                        Assigned: 0,
                        Scheduled: 1,
                        "In progress": 2,
                        "Repair complete": 3,
                        "Verified closed": 4,
                        Reopened: 0,
                      }[status] ?? -1) ? "bg-emerald-500" : "bg-muted"}`} />
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    {status === "Assigned" && role === "facility-manager" && (
                      <>
                        <Button size="sm" onClick={approveWorkOrder}>Schedule inspection</Button>
                        <Button size="sm" variant="outline" onClick={rejectWorkOrder}>Not now</Button>
                      </>
                    )}
                    {(status === "Assigned" || status === "Scheduled") && role === "maintenance-technician" && (
                      <Button size="sm" onClick={startInspection}>Review task</Button>
                    )}
                    {status === "In progress" && role === "maintenance-technician" && (
                      <Button size="sm" onClick={completeRepair}><Wrench className="h-4 w-4" /> Complete repair</Button>
                    )}
                    {status === "Repair complete" && role === "maintenance-technician" && (
                      <Button size="sm" onClick={verifyRecovery}><ClipboardCheck className="h-4 w-4" /> Check repair</Button>
                    )}
                  </div>
                </div>
              </div>

              {workOrderStatus === "scheduled" && (
                <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs">
                  Inspection scheduled for tonight, 22:00–23:30 off-peak. A technician must inspect the pump before any repair.
                </div>
              )}

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border p-4">
                  <div className="text-xs font-semibold">Before repair</div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div><div className="text-muted-foreground">Vibration</div><div className="mt-1 font-semibold">3.4</div></div>
                    <div><div className="text-muted-foreground">Power</div><div className="mt-1 font-semibold">20.6 kW</div></div>
                    <div><div className="text-muted-foreground">Temp</div><div className="mt-1 font-semibold">39.2°C</div></div>
                  </div>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">After repair</span>
                    <Badge variant={recovery === "Met" ? "success" : "secondary"}>{recovery}</Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div><div className="text-muted-foreground">Vibration</div><div className="mt-1 font-semibold">{recovery === "Met" ? "2.5" : "—"}</div></div>
                    <div><div className="text-muted-foreground">Power</div><div className="mt-1 font-semibold">{recovery === "Met" ? "18.8 kW" : "—"}</div></div>
                    <div><div className="text-muted-foreground">Temp</div><div className="mt-1 font-semibold">{recovery === "Met" ? "38.1°C" : "—"}</div></div>
                  </div>
                </div>
              </div>

              {recovery === "Met" && (
                <div className="mt-4 flex items-start gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <div>
                    <div className="font-semibold">Recovery criteria met</div>
                    <div className="mt-1 text-xs text-muted-foreground">Continue monitoring for three operating periods, then close follow-up if readings remain stable.</div>
                  </div>
                </div>
              )}
              {workOrderStatus === "rejected" && (
                <div className="mt-4 rounded-lg border border-border p-4 text-xs text-muted-foreground">
                  The facility manager chose not to schedule this task. No work order remains active.
                </div>
              )}
              {recurrence && (
                <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4 text-sm">
                  Recurring deterioration detected. Review evidence and reopen or create an inspection work order.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </AppShell>
  );
}
