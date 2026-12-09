"use client";

import React, { createContext, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { WorkOrder, DetectionFinding } from "./domain";
import { detectPumpCondition } from "./detection";
import {
  createInitialSimulationState,
  DemoScenario,
  SimulationEvent,
  SimulationStage,
  SimulationState,
  simulationReducer,
} from "./simulation";
import { DiagnosticExplanation } from "./ai";
import { EquipmentGraph, EquipmentNode, propagateCascade, createInitialEquipmentGraph } from "./equipment";
import { NetworkCondition, NetworkMetrics, DataQualityAssessment, FaultClassification } from "./network";
import { GUIDED_DEMO_STAGES } from "./simulation";

export type DemoRole = SimulationState["role"];

interface AiNarrativeState {
  status: "idle" | "fetching" | "live" | "fallback";
  explanation: DiagnosticExplanation | null;
  findingCode: string;
}

interface AppState {
  activeScenario: SimulationState["activeScenario"];
  selectedScenario: DemoScenario;
  stage: SimulationStage;
  started: boolean;
  streaming: boolean;
  role: DemoRole;
  readings: SimulationState["readings"];
  latest: SimulationState["readings"][number];
  finding: SimulationState["finding"];
  findingChanged: boolean;
  activeAlertCodes: string[];
  workOrders: WorkOrder[];
  workOrder: WorkOrder | undefined;
  recoveryStatus: SimulationState["recoveryStatus"];
  recurrence: boolean;
  connectivity: SimulationState["connectivity"];
  events: SimulationEvent[];
  sampleCount: number;
  deteriorationCycle: number;
  healthTrend: Array<{ timestamp: string; score: number }>;
  aiNarrative: AiNarrativeState;
  // Phase 2: Equipment dependency graph
  equipmentGraph: EquipmentGraph;
  selectedEquipmentId: string | null;
  // Phase 3: Network telemetry
  networkCondition: NetworkCondition;
  networkMetrics: NetworkMetrics | null;
  dataQuality: DataQualityAssessment | null;
  faultClassification: FaultClassification | null;
  // Phase 3: Guided Demo
  guidedDemoActive: boolean;
  guidedDemoStage: number;
  guidedDemoPaused: boolean;
  guidedDemoSpeed: number;
  guidedDemoStages: typeof GUIDED_DEMO_STAGES;
  selectEquipment: (id: string | null) => void;
  selectScenario: (scenario: DemoScenario) => void;
  startScenario: () => void;
  pauseStream: () => void;
  resumeStream: () => void;
  setRole: (role: DemoRole) => void;
  createInspectionTask: () => void;
  approveWorkOrder: () => void;
  rejectWorkOrder: () => void;
  startInspection: () => void;
  completeRepair: () => void;
  verifyRecovery: () => void;
  reset: () => void;
  // Phase 3: Network actions
  setNetworkCondition: (condition: NetworkCondition) => void;
  // Phase 3: Guided Demo actions
  startGuidedDemo: () => void;
  guidedDemoNext: () => void;
  guidedDemoPrev: () => void;
  guidedDemoPause: () => void;
  guidedDemoResume: () => void;
  guidedDemoSetSpeed: (speed: number) => void;
  guidedDemoRestart: () => void;
  guidedDemoExit: () => void;
}

const AppStateContext = createContext<AppState | null>(null);

const DATA_TICK_INTERVAL_MS = 3000;

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(simulationReducer, undefined, createInitialSimulationState);
  const [aiNarrative, setAiNarrative] = useState<AiNarrativeState>({
    status: "idle",
    explanation: null,
    findingCode: "",
  });
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);

  // Auto-flow: when streaming, generate a new reading every 3 seconds
  useEffect(() => {
    if (!state.streaming) return;
    const timer = setInterval(() => dispatch({ type: "data-tick" }), DATA_TICK_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [state.streaming]);

  // Track finding changes for AI narrative auto-fetch
  const findingCode = state.finding.code;
  const findingChanged = state.previousFindingCode !== findingCode;

  // Auto-fetch AI explanation when the finding code changes
  useEffect(() => {
    if (!state.started) return;
    if (!findingChanged && aiNarrative.findingCode === findingCode) return;

    const currentFinding: DetectionFinding = state.finding;
    let cancelled = false;

    setAiNarrative({ status: "fetching", explanation: null, findingCode });

    async function fetchNarrative() {
      try {
        const response = await fetch("/api/diagnose", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(currentFinding),
        });
        const result = await response.json();
        if (cancelled) return;
        if (result.status === "live" && result.explanation) {
          setAiNarrative({ status: "live", explanation: result.explanation, findingCode });
        } else {
          setAiNarrative({ status: "fallback", explanation: null, findingCode });
        }
      } catch {
        if (cancelled) return;
        setAiNarrative({ status: "fallback", explanation: null, findingCode });
      }
    }

    void fetchNarrative();
    return () => { cancelled = true; };
  }, [findingCode, state.started]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<AppState>(() => {
    const latest = state.readings[state.readings.length - 1];
    // Phase 2: Compute equipment dependency graph from simulation state
    // This propagates pump deterioration to downstream equipment
    const equipmentGraph = propagateCascade(
      createInitialEquipmentGraph(),
      state.finding,
      latest,
    );
    return {
      ...state,
      latest,
      findingChanged,
      healthTrend: state.readings.map((reading, index) => ({
        timestamp: reading.timestamp,
        score: detectPumpCondition(
          state.readings.slice(0, index + 1),
          Date.parse(reading.timestamp) + 60_000,
        ).healthScore,
      })),
      workOrder: state.workOrders[state.workOrders.length - 1],
      aiNarrative,
      equipmentGraph,
      selectedEquipmentId,
      guidedDemoStages: GUIDED_DEMO_STAGES,
      selectEquipment: setSelectedEquipmentId,
      selectScenario: (scenario) => dispatch({ type: "select-scenario", scenario }),
      startScenario: () => dispatch({ type: "start" }),
      pauseStream: () => dispatch({ type: "pause-stream" }),
      resumeStream: () => dispatch({ type: "resume-stream" }),
      setRole: (role) => dispatch({ type: "set-role", role }),
      createInspectionTask: () => dispatch({ type: "create-inspection-task" }),
      approveWorkOrder: () => dispatch({ type: "schedule-task" }),
      rejectWorkOrder: () => dispatch({ type: "reject-task" }),
      startInspection: () => dispatch({ type: "start-inspection" }),
      completeRepair: () => dispatch({ type: "complete-repair" }),
      verifyRecovery: () => dispatch({ type: "verify-recovery" }),
      reset: () => {
        setSelectedEquipmentId(null);
        dispatch({ type: "reset" });
      },
      // Phase 3: Network actions
      setNetworkCondition: (condition) => dispatch({ type: "set-network-condition", condition }),
      // Phase 3: Guided Demo actions
      startGuidedDemo: () => dispatch({ type: "start-guided-demo" }),
      guidedDemoNext: () => dispatch({ type: "guided-demo-next" }),
      guidedDemoPrev: () => dispatch({ type: "guided-demo-prev" }),
      guidedDemoPause: () => dispatch({ type: "guided-demo-pause" }),
      guidedDemoResume: () => dispatch({ type: "guided-demo-resume" }),
      guidedDemoSetSpeed: (speed) => dispatch({ type: "guided-demo-set-speed", speed }),
      guidedDemoRestart: () => dispatch({ type: "guided-demo-restart" }),
      guidedDemoExit: () => {
        setSelectedEquipmentId(null);
        dispatch({ type: "guided-demo-exit" });
      },
    };
  }, [state, aiNarrative, findingChanged, selectedEquipmentId]);

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error("useAppState must be used within AppStateProvider");
  return context;
}
