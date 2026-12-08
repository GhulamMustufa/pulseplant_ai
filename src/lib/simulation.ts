import { DetectionFinding, TelemetryReading, WorkOrder } from "./domain";
import { detectPumpCondition } from "./detection";
import { prioritizeMaintenance, verifyRecovery } from "./maintenance";
import { baseReading, generateScenarioReadings, ScenarioId } from "./scenarios";

export type DemoScenario = ScenarioId;

export type SimulationStage =
  | "healthy"
  | "early-changes"
  | "warning-detected"
  | "maintenance-action"
  | "repair"
  | "recovery-verification"
  | "scenario-result";

export interface SimulationEvent {
  id: number;
  timestamp: string;
  message: string;
}

export interface SimulationState {
  selectedScenario: DemoScenario;
  activeScenario: ScenarioId;
  stage: SimulationStage;
  started: boolean;
  autoPlay: boolean;
  role: "facility-manager" | "maintenance-technician";
  readings: TelemetryReading[];
  finding: DetectionFinding;
  activeAlertCodes: string[];
  workOrders: WorkOrder[];
  recoveryStatus: "pending" | "met" | "not_met";
  recurrence: boolean;
  connectivity: "connected" | "paused" | "disconnected";
  events: SimulationEvent[];
  sampleCount: number;
}

export type SimulationAction =
  | { type: "select-scenario"; scenario: DemoScenario }
  | { type: "start" }
  | { type: "next-step" }
  | { type: "auto-play" }
  | { type: "pause" }
  | { type: "auto-tick" }
  | { type: "reset" }
  | { type: "set-role"; role: SimulationState["role"] }
  | { type: "create-inspection-task" }
  | { type: "schedule-task" }
  | { type: "reject-task" }
  | { type: "start-inspection" }
  | { type: "complete-repair" }
  | { type: "verify-recovery" };

const SIMULATED_LIMITS = {
  vibrationWarningMmS: 3,
  powerWarningKw: 19,
} as const;

function findingFor(readings: TelemetryReading[]): DetectionFinding {
  const latest = readings[readings.length - 1];
  return detectPumpCondition(readings, Date.parse(latest.timestamp) + 60_000);
}

function baselineReadings(): TelemetryReading[] {
  return generateScenarioReadings("healthy");
}

function createState(
  selectedScenario: DemoScenario = "deterioration",
  readings = baselineReadings(),
): SimulationState {
  const finding = findingFor(readings);
  return {
    selectedScenario,
    activeScenario: "healthy",
    stage: "healthy",
    started: false,
    autoPlay: false,
    role: "facility-manager",
    readings,
    finding,
    activeAlertCodes: finding.healthStatus === "healthy" ? [] : [finding.code],
    workOrders: [],
    recoveryStatus: "pending",
    recurrence: false,
    connectivity: "connected",
    events: [],
    sampleCount: readings.length,
  };
}

export function createInitialSimulationState(): SimulationState {
  return createState();
}

function addEvent(state: SimulationState, message: string, timestamp?: string): SimulationEvent[] {
  return [
    {
      id: state.events.length + 1,
      timestamp: timestamp ?? state.readings[state.readings.length - 1].timestamp,
      message,
    },
    ...state.events,
  ];
}

function updateReadings(
  state: SimulationState,
  nextReadings: TelemetryReading[],
  additions: number,
  changes: Partial<SimulationState> = {},
): SimulationState {
  const finding = findingFor(nextReadings);
  return {
    ...state,
    ...changes,
    readings: nextReadings,
    finding,
    activeAlertCodes: finding.healthStatus === "healthy" ? [] : [finding.code],
    sampleCount: state.sampleCount + additions,
  };
}

function nextTimestamp(readings: TelemetryReading[]): string {
  return new Date(Date.parse(readings[readings.length - 1].timestamp) + 60_000).toISOString();
}

function appendReading(
  readings: TelemetryReading[],
  overrides: Partial<TelemetryReading>,
): TelemetryReading[] {
  return [
    ...readings,
    baseReading({
      ...readings[readings.length - 1],
      timestamp: nextTimestamp(readings),
      ...overrides,
    }),
  ];
}

function advanceStage(state: SimulationState): SimulationState {
  if (!state.started || state.activeScenario !== "deterioration") return state;

  if (state.stage === "healthy") {
    const readings = appendReading(state.readings, {
      temperatureC: 38.6,
      vibrationMmS: 2.8,
      powerKw: 19,
    });
    const updated = updateReadings(state, readings, 1, { stage: "early-changes" });
    return { ...updated, events: addEvent(updated, "Early temperature and vibration changes observed.") };
  }

  if (state.stage === "early-changes") {
    const readings = appendReading(state.readings, {
      temperatureC: 39.2,
      vibrationMmS: 3.4,
      powerKw: 20.6,
    });
    const updated = updateReadings(state, readings, 1, { stage: "warning-detected" });
    return {
      ...updated,
      events: addEvent(
        updated,
        `Warning detected: vibration exceeded the illustrative ${SIMULATED_LIMITS.vibrationWarningMmS} mm/s example limit and power exceeded ${SIMULATED_LIMITS.powerWarningKw} kW.`,
      ),
    };
  }

  if (state.stage === "warning-detected") {
    const updated = { ...state, stage: "maintenance-action" as const, autoPlay: false };
    return { ...updated, events: addEvent(updated, "Inspection action is ready for human review.") };
  }

  if (state.stage === "repair") {
    const readings = appendReading(state.readings, {
      temperatureC: 38.1,
      vibrationMmS: 2.5,
      powerKw: 18.8,
    });
    const updated = updateReadings(state, readings, 1, { stage: "recovery-verification", autoPlay: false });
    return { ...updated, events: addEvent(updated, "Recovery readings are available for verification.") };
  }

  return state;
}

function startSelectedScenario(state: SimulationState): SimulationState {
  const selected = state.selectedScenario;
  if (selected === "deterioration") {
    const next = createState(selected, baselineReadings());
    const started = { ...next, activeScenario: selected, started: true };
    return { ...started, events: addEvent(started, "Gradual pump deterioration simulation started.") };
  }

  const readings = generateScenarioReadings(selected);
  const finding = findingFor(readings);
  const next = {
    ...createState(selected, readings),
    activeScenario: selected,
    stage: "scenario-result" as const,
    started: true,
    finding,
    activeAlertCodes: finding.healthStatus === "healthy" ? [] : [finding.code],
    connectivity: selected === "internet-disconnection" ? "disconnected" as const : "connected" as const,
  };
  return {
    ...next,
    events: addEvent(next, `${selected} scenario started: ${finding.title}.`),
  };
}

function createInspectionTask(state: SimulationState): SimulationState {
  if (
    !["warning-detected", "maintenance-action"].includes(state.stage) ||
    state.finding.code !== "PUMP_DETERIORATION" ||
    state.workOrders.some((workOrder) => !["verified_closed", "rejected"].includes(workOrder.status))
  ) {
    return state;
  }

  const workOrder: WorkOrder = {
    id: `WO-${1048 + state.workOrders.length}`,
    title: state.finding.recommendedAction,
    priority: prioritizeMaintenance(state.finding.code),
    status: "assigned",
    findingCode: state.finding.code,
    findingEvidence: [...state.finding.evidence],
    assignee: "Demo technician",
    scheduledWindow: "Tonight off-peak, 22:00–23:30",
    beforeReadings: state.readings[state.readings.length - 1],
    recoveryStatus: "pending",
  };
  const updated = { ...state, stage: "maintenance-action" as const, workOrders: [...state.workOrders, workOrder] };
  return { ...updated, events: addEvent(updated, `${workOrder.id} created from ${state.finding.code} evidence.`) };
}

function updateWorkOrder(
  state: SimulationState,
  status: WorkOrder["status"],
  message: string,
): SimulationState {
  const workOrder = state.workOrders[state.workOrders.length - 1];
  if (!workOrder) return state;
  const transitions: Partial<Record<WorkOrder["status"], WorkOrder["status"][]>> = {
    assigned: ["scheduled", "rejected", "in_progress"],
    scheduled: ["in_progress"],
  };
  if (!transitions[workOrder.status]?.includes(status)) return state;
  const workOrders = state.workOrders.map((item) =>
    item.id === workOrder.id ? { ...item, status } : item,
  );
  const updated = { ...state, workOrders };
  return { ...updated, events: addEvent(updated, message) };
}

export function simulationReducer(
  state: SimulationState,
  action: SimulationAction,
): SimulationState {
  switch (action.type) {
    case "select-scenario":
      return createState(action.scenario);
    case "start":
      return startSelectedScenario(state);
    case "next-step":
    case "auto-tick":
      return advanceStage(state);
    case "auto-play":
      if (!state.started || state.stage === "scenario-result" || state.stage === "recovery-verification") return state;
      return { ...state, autoPlay: true };
    case "pause":
      return { ...state, autoPlay: false };
    case "reset":
      return createInitialSimulationState();
    case "set-role":
      return { ...state, role: action.role };
    case "create-inspection-task":
      return createInspectionTask(state);
    case "schedule-task":
      if (state.role !== "facility-manager") return state;
      return updateWorkOrder(state, "scheduled", "Inspection task scheduled for the off-peak window.");
    case "reject-task":
      if (state.role !== "facility-manager") return state;
      return updateWorkOrder(state, "rejected", "Facility manager rejected the inspection recommendation.");
    case "start-inspection":
      if (state.role !== "maintenance-technician") return state;
      return updateWorkOrder(state, "in_progress", "Technician started the inspection.");
    case "complete-repair": {
      if (state.role !== "maintenance-technician") return state;
      const workOrder = state.workOrders[state.workOrders.length - 1];
      if (!workOrder || workOrder.status !== "in_progress") return state;
      let readings = state.readings;
      readings = appendReading(readings, {
        temperatureC: 38.8,
        vibrationMmS: 2.9,
        powerKw: 19.4,
      });
      const updated = updateReadings(state, readings, 1, { stage: "repair", recoveryStatus: "pending" });
      const workOrders = updated.workOrders.map((item) =>
        item.id === workOrder.id
          ? { ...item, status: "repair_complete" as const, afterReadings: readings[readings.length - 1] }
          : item,
      );
      const result = { ...updated, workOrders };
      return { ...result, events: addEvent(result, "Repair recorded; simulated readings are trending toward baseline.") };
    }
    case "verify-recovery": {
      if (state.role !== "maintenance-technician") return state;
      if (state.stage !== "recovery-verification") return state;
      const workOrder = state.workOrders[state.workOrders.length - 1];
      if (!workOrder) return state;
      const after = state.readings[state.readings.length - 1];
      const recoveryStatus = verifyRecovery(workOrder.beforeReadings, after);
      const status: WorkOrder["status"] = recoveryStatus === "met" ? "verified_closed" : "repair_complete";
      const workOrders = state.workOrders.map((item) =>
        item.id === workOrder.id
          ? { ...item, status, recoveryStatus, afterReadings: after }
          : item,
      );
      const updated = { ...state, workOrders, recoveryStatus };
      return {
        ...updated,
        recurrence: recoveryStatus !== "met" && state.recurrence,
        events: addEvent(
          updated,
          recoveryStatus === "met" ? "Recovery verified against illustrative example limits." : "Recovery not yet verified; continue inspection and monitoring.",
        ),
      };
    }
  }
}

export const SIMULATED_EXAMPLE_LIMITS = SIMULATED_LIMITS;

export function simulationStageLabel(stage: SimulationStage): string {
  const labels: Record<SimulationStage, string> = {
    healthy: "Healthy",
    "early-changes": "Early changes",
    "warning-detected": "Warning detected",
    "maintenance-action": "Maintenance action",
    repair: "Repair",
    "recovery-verification": "Recovery verification",
    "scenario-result": "Scenario result",
  };
  return labels[stage];
}

export interface StageGuidance {
  shortMessage: string;
  explanation: string;
  nextAction: string;
  stageIndex: number;
  totalStages: number;
}

const STAGE_ORDER: SimulationStage[] = [
  "healthy",
  "early-changes",
  "warning-detected",
  "maintenance-action",
  "repair",
  "recovery-verification",
];

export function getStageGuidance(
  stage: SimulationStage,
  started: boolean,
  workOrderStatus?: string,
  recoveryStatus?: "pending" | "met" | "not_met",
): StageGuidance {
  const stageIndex = STAGE_ORDER.indexOf(stage);
  const totalStages = STAGE_ORDER.length;

  if (!started) {
    return {
      shortMessage: "Pump operating normally.",
      explanation: "The pump is running with baseline example readings. Start the demo to show how PulsePlant detects gradual deterioration.",
      nextAction: "Start Demo",
      stageIndex: -1,
      totalStages,
    };
  }

  if (stage === "scenario-result") {
    return {
      shortMessage: "Scenario result displayed.",
      explanation: "This optional scenario shows a single deterministic result. Reset to return to the guided deterioration demo.",
      nextAction: "Reset",
      stageIndex: -1,
      totalStages,
    };
  }

  const guidance: Record<SimulationStage, { shortMessage: string; explanation: string; nextAction: string }> = {
    healthy: {
      shortMessage: "Pump operating normally.",
      explanation: "Baseline readings are stable. Advance to the next stage to show early changes in temperature and vibration.",
      nextAction: "Next Event",
    },
    "early-changes": {
      shortMessage: "Temperature is increasing.",
      explanation: "Readings have begun to rise slightly. No warning has been raised yet. Advance to trigger the deterioration detection.",
      nextAction: "Next Event",
    },
    "warning-detected": {
      shortMessage: "Unusual vibration detected.",
      explanation: "Sustained vibration and power increases crossed the illustrative warning thresholds. Create an inspection task from this finding.",
      nextAction: "Create Inspection Task",
    },
    "maintenance-action": {
      shortMessage: "Inspection recommended.",
      explanation: workOrderStatus === "assigned"
        ? "An inspection task has been created. Switch to the Maintenance Tasks screen to schedule and complete the repair."
        : workOrderStatus === "scheduled"
          ? "The inspection is scheduled. Switch to maintenance-technician role to start the inspection."
          : workOrderStatus === "in_progress"
            ? "The technician is inspecting the pump. Complete the repair to record recovery readings."
            : "Review the finding and create an inspection task. No work is approved automatically.",
      nextAction: workOrderStatus === "in_progress" ? "Mark Repair Completed" : "Open Maintenance Tasks",
    },
    repair: {
      shortMessage: "Repair completed.",
      explanation: "A technician recorded a simulated repair. Readings are trending toward baseline. Advance to load the final verification sample.",
      nextAction: "Next Event",
    },
    "recovery-verification": {
      shortMessage: recoveryStatus === "met"
        ? "Recovery verified."
        : recoveryStatus === "not_met"
          ? "Recovery not yet verified."
          : "Recovery verification ready.",
      explanation: recoveryStatus === "met"
        ? "The latest readings meet the configured recovery criteria. The work order can be closed."
        : recoveryStatus === "not_met"
          ? "The latest readings do not meet the recovery criteria. The task remains open for further inspection."
          : "Compare the latest readings with the recovery criteria. Check recovery to verify the repair.",
      nextAction: recoveryStatus === "met" ? "Demo Complete" : "Verify Recovery",
    },
    "scenario-result": {
      shortMessage: "Scenario result displayed.",
      explanation: "This optional scenario shows a single deterministic result.",
      nextAction: "Reset",
    },
  };

  return {
    ...guidance[stage],
    stageIndex,
    totalStages,
  };
}
