"use client";

import React, { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import { WorkOrder } from "./domain";
import { detectPumpCondition } from "./detection";
import {
  createInitialSimulationState,
  DemoScenario,
  SimulationEvent,
  SimulationStage,
  SimulationState,
  simulationReducer,
} from "./simulation";

export type DemoRole = SimulationState["role"];

interface AppState {
  activeScenario: SimulationState["activeScenario"];
  selectedScenario: DemoScenario;
  stage: SimulationStage;
  started: boolean;
  autoPlay: boolean;
  role: DemoRole;
  readings: SimulationState["readings"];
  latest: SimulationState["readings"][number];
  finding: SimulationState["finding"];
  activeAlertCodes: string[];
  workOrders: WorkOrder[];
  workOrder: WorkOrder | undefined;
  recoveryStatus: SimulationState["recoveryStatus"];
  recurrence: boolean;
  connectivity: SimulationState["connectivity"];
  events: SimulationEvent[];
  sampleCount: number;
  healthTrend: Array<{ timestamp: string; score: number }>;
  selectScenario: (scenario: DemoScenario) => void;
  startScenario: () => void;
  nextStep: () => void;
  autoPlayScenario: () => void;
  pause: () => void;
  setRole: (role: DemoRole) => void;
  createInspectionTask: () => void;
  approveWorkOrder: () => void;
  rejectWorkOrder: () => void;
  startInspection: () => void;
  completeRepair: () => void;
  verifyRecovery: () => void;
  reset: () => void;
}

const AppStateContext = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(simulationReducer, undefined, createInitialSimulationState);

  useEffect(() => {
    if (!state.autoPlay) return;
    const timer = setInterval(() => dispatch({ type: "auto-tick" }), 2500);
    return () => clearInterval(timer);
  }, [state.autoPlay]);

  const value = useMemo<AppState>(() => {
    const latest = state.readings[state.readings.length - 1];
    return {
      ...state,
      latest,
      healthTrend: state.readings.map((reading, index) => ({
        timestamp: reading.timestamp,
        score: detectPumpCondition(
          state.readings.slice(0, index + 1),
          Date.parse(reading.timestamp) + 60_000,
        ).healthScore,
      })),
      workOrder: state.workOrders[state.workOrders.length - 1],
      selectScenario: (scenario) => dispatch({ type: "select-scenario", scenario }),
      startScenario: () => dispatch({ type: "start" }),
      nextStep: () => dispatch({ type: "next-step" }),
      autoPlayScenario: () => dispatch({ type: "auto-play" }),
      pause: () => dispatch({ type: "pause" }),
      setRole: (role) => dispatch({ type: "set-role", role }),
      createInspectionTask: () => dispatch({ type: "create-inspection-task" }),
      approveWorkOrder: () => dispatch({ type: "schedule-task" }),
      rejectWorkOrder: () => dispatch({ type: "reject-task" }),
      startInspection: () => dispatch({ type: "start-inspection" }),
      completeRepair: () => dispatch({ type: "complete-repair" }),
      verifyRecovery: () => dispatch({ type: "verify-recovery" }),
      reset: () => dispatch({ type: "reset" }),
    };
  }, [state]);

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error("useAppState must be used within AppStateProvider");
  return context;
}
