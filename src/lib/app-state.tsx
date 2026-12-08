"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import { DetectionFinding, TelemetryReading } from "./domain";
import { detectPumpCondition } from "./detection";
import { generateScenarioReadings, ScenarioId } from "./scenarios";
import { isRecurringDeterioration, verifyRecovery } from "./maintenance";

export type DemoRole = "facility-manager" | "maintenance-technician";
export type WorkOrderStatus =
  | "open"
  | "assigned"
  | "scheduled"
  | "in_progress"
  | "repair_complete"
  | "verified_closed"
  | "rejected"
  | "reopened";

interface AppState {
  activeScenario: ScenarioId;
  role: DemoRole;
  readings: TelemetryReading[];
  latest: TelemetryReading;
  finding: DetectionFinding;
  activeAlertCodes: string[];
  workOrderStatus: WorkOrderStatus;
  recoveryStatus: "pending" | "met" | "not_met";
  recurrence: boolean;
  connectivity: "connected" | "paused" | "disconnected";
  setScenario: (scenario: ScenarioId) => void;
  setRole: (role: DemoRole) => void;
  setConnectivity: (status: "connected" | "paused" | "disconnected") => void;
  approveWorkOrder: () => void;
  rejectWorkOrder: () => void;
  startInspection: () => void;
  completeRepair: () => void;
  verifyRecovery: () => void;
  reset: () => void;
}

const AppStateContext = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [activeScenario, setActiveScenario] = useState<ScenarioId>("deterioration");
  const [role, setRole] = useState<DemoRole>("facility-manager");
  const [workOrderStatus, setWorkOrderStatus] = useState<WorkOrderStatus>("assigned");
  const [recoveryStatus, setRecoveryStatus] = useState<"pending" | "met" | "not_met">("pending");
  const [connectivity, setConnectivity] = useState<"connected" | "paused" | "disconnected">("connected");
  const [recurrence, setRecurrence] = useState(false);

  const readings = useMemo(() => generateScenarioReadings(activeScenario), [activeScenario]);
  const latest = readings[readings.length - 1];
  const finding = useMemo(
    () => detectPumpCondition(readings, Date.parse("2026-12-08T06:32:18Z")),
    [readings],
  );

  const activeAlertCodes = useMemo(() => {
    if (finding.healthStatus === "healthy" || finding.healthStatus === "unknown") return [];
    return [finding.code];
  }, [finding]);

  const setScenario = (scenario: ScenarioId) => {
    setActiveScenario(scenario);
    setRecoveryStatus("pending");
    if (scenario === "healthy" || scenario === "recovery") {
      setWorkOrderStatus((status) => status === "verified_closed" ? "verified_closed" : status);
    }
    if (scenario === "deterioration" && workOrderStatus === "verified_closed") {
      setRecurrence(isRecurringDeterioration(true, "PUMP_DETERIORATION"));
      setWorkOrderStatus("reopened");
    }
  };

  const approveWorkOrder = () => setWorkOrderStatus("scheduled");
  const rejectWorkOrder = () => setWorkOrderStatus("rejected");
  const startInspection = () => setWorkOrderStatus("in_progress");
  const completeRepair = () => setWorkOrderStatus("repair_complete");
  const verifyRepairRecovery = () => {
    const before = latest;
    const after = generateScenarioReadings("recovery").at(-1) ?? readings[readings.length - 1];
    const result = verifyRecovery(before, after);
    setRecoveryStatus(result);
    if (result === "met") {
      setWorkOrderStatus("verified_closed");
      setRecurrence(false);
    }
  };

  const reset = () => {
    setActiveScenario("healthy");
    setWorkOrderStatus("assigned");
    setRecoveryStatus("pending");
    setRecurrence(false);
    setConnectivity("connected");
  };

  const value: AppState = {
    activeScenario,
    role,
    readings,
    latest,
    finding,
    activeAlertCodes,
    workOrderStatus,
    recoveryStatus,
    recurrence,
    connectivity,
    setScenario,
    setRole,
    setConnectivity,
    approveWorkOrder,
    rejectWorkOrder,
    startInspection,
    completeRepair,
    verifyRecovery: verifyRepairRecovery,
    reset,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error("useAppState must be used within AppStateProvider");
  return context;
}
