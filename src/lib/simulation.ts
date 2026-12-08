import { DetectionFinding, TelemetryReading, WorkOrder } from "./domain";
import { detectPumpCondition } from "./detection";
import { prioritizeMaintenance, verifyRecovery } from "./maintenance";
import { baseReading, generateScenarioReadings, ScenarioId } from "./scenarios";

export type DemoScenario = ScenarioId;

export type SimulationStage =
  | "idle"
  | "streaming"
  | "warning-paused"
  | "repair-pending"
  | "recovery-verification"
  | "demo-complete";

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
  streaming: boolean;
  role: "facility-manager" | "maintenance-technician";
  readings: TelemetryReading[];
  finding: DetectionFinding;
  previousFindingCode: string;
  activeAlertCodes: string[];
  workOrders: WorkOrder[];
  recoveryStatus: "pending" | "met" | "not_met";
  recurrence: boolean;
  connectivity: "connected" | "paused" | "disconnected";
  events: SimulationEvent[];
  sampleCount: number;
  /** Cycle counter within the deterioration curve (0 = baseline, increases as data flows) */
  deteriorationCycle: number;
}

export type SimulationAction =
  | { type: "select-scenario"; scenario: DemoScenario }
  | { type: "start" }
  | { type: "data-tick" }
  | { type: "pause-stream" }
  | { type: "resume-stream" }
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

/**
 * Deterministic deterioration curve.
 * Each cycle produces a reading that gradually worsens.
 * Cycle 0 = baseline healthy, cycle 4+ = warning territory.
 */
const DETERIORATION_CURVE: Array<Partial<TelemetryReading>> = [
  // Cycle 0 — baseline (already in readings on start)
  // Cycle 1 — slight increase
  { temperatureC: 38.3, vibrationMmS: 2.6, powerKw: 18.9 },
  // Cycle 2 — early changes
  { temperatureC: 38.6, vibrationMmS: 2.8, powerKw: 19.2 },
  // Cycle 3 — approaching threshold
  { temperatureC: 38.9, vibrationMmS: 2.95, powerKw: 19.5 },
  // Cycle 4 — crosses threshold → warning
  { temperatureC: 39.2, vibrationMmS: 3.3, powerKw: 20.2 },
  // Cycle 5 — sustained deterioration
  { temperatureC: 39.4, vibrationMmS: 3.6, powerKw: 20.8 },
];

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
    stage: "idle",
    started: false,
    streaming: false,
    role: "facility-manager",
    readings,
    finding,
    previousFindingCode: finding.code,
    activeAlertCodes: finding.healthStatus === "healthy" ? [] : [finding.code],
    workOrders: [],
    recoveryStatus: "pending",
    recurrence: false,
    connectivity: "connected",
    events: [],
    sampleCount: readings.length,
    deteriorationCycle: 0,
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
  const previousFindingCode = state.finding.code;
  const findingChanged = finding.code !== previousFindingCode;
  return {
    ...state,
    ...changes,
    readings: nextReadings,
    finding,
    previousFindingCode: findingChanged ? previousFindingCode : state.previousFindingCode,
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

/**
 * The core auto-flow mechanism: generates the next reading in the deterioration
 * curve and lets the detection engine evaluate it. The data flows on its own —
 * the presenter doesn't click anything.
 */
function dataTick(state: SimulationState): SimulationState {
  if (!state.started || !state.streaming) return state;
  if (state.activeScenario !== "deterioration") return state;

  // Stop streaming when we reach the maintenance-action stage
  if (state.stage === "warning-paused" || state.stage === "repair-pending") return state;
  if (state.stage === "recovery-verification" || state.stage === "demo-complete") return state;

  const cycle = state.deteriorationCycle;
  const curveEntry = DETERIORATION_CURVE[Math.min(cycle, DETERIORATION_CURVE.length - 1)];
  const readings = appendReading(state.readings, curveEntry);
  const newCycle = cycle + 1;
  const updated = updateReadings(state, readings, 1, { deteriorationCycle: newCycle });
  const finding = updated.finding;

  // Auto-pause when warning is detected — wait for human maintenance action
  if (finding.code === "PUMP_DETERIORATION" && state.finding.code !== "PUMP_DETERIORATION") {
    const paused = {
      ...updated,
      stage: "warning-paused" as const,
      streaming: false,
    };
    return {
      ...paused,
      events: addEvent(
        paused,
        `Warning detected: vibration crossed ${SIMULATED_LIMITS.vibrationWarningMmS} mm/s and power crossed ${SIMULATED_LIMITS.powerWarningKw} kW. Detection engine classified this as possible pump wear. Streaming paused for human maintenance review.`,
      ),
    };
  }

  // Auto-pause after 5 cycles if no warning (shouldn't happen with this curve, but safety)
  if (newCycle >= DETERIORATION_CURVE.length) {
    return { ...updated, streaming: false, stage: "warning-paused" as const };
  }

  // Normal streaming — record an event for the reading
  const eventMessage =
    newCycle === 1
      ? "New reading received — vibration and temperature showing early changes."
      : `Reading ${newCycle + 3}: vibration ${(readings[readings.length - 1].vibrationMmS ?? 0).toFixed(1)} mm/s, power ${(readings[readings.length - 1].powerKw ?? 0).toFixed(1)} kW.`;

  return { ...updated, events: addEvent(updated, eventMessage) };
}

function startSelectedScenario(state: SimulationState): SimulationState {
  const selected = state.selectedScenario;
  if (selected === "deterioration") {
    const next = createState(selected, baselineReadings());
    const started = {
      ...next,
      activeScenario: selected,
      started: true,
      streaming: true,
      stage: "streaming" as const,
    };
    return {
      ...started,
      events: addEvent(started, "Live data stream started. Readings will flow automatically every few seconds. The detection engine is evaluating each reading in real-time."),
    };
  }

  // Optional scenarios — instant result
  const readings = generateScenarioReadings(selected);
  const finding = findingFor(readings);
  const next = {
    ...createState(selected, readings),
    activeScenario: selected,
    stage: "demo-complete" as const,
    started: true,
    streaming: false,
    finding,
    activeAlertCodes: finding.healthStatus === "healthy" ? [] : [finding.code],
    connectivity: selected === "internet-disconnection" ? "disconnected" as const : "connected" as const,
  };
  return {
    ...next,
    events: addEvent(next, `${selected} scenario loaded: ${finding.title}.`),
  };
}

function createInspectionTask(state: SimulationState): SimulationState {
  if (
    state.stage !== "warning-paused" ||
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
  const updated = {
    ...state,
    stage: "repair-pending" as const,
    workOrders: [...state.workOrders, workOrder],
  };
  return { ...updated, events: addEvent(updated, `${workOrder.id} created from ${state.finding.code} evidence. Awaiting human maintenance action.`) };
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
    case "data-tick":
      return dataTick(state);
    case "pause-stream":
      if (!state.streaming) return state;
      return { ...state, streaming: false };
    case "resume-stream":
      if (state.streaming || state.stage !== "streaming") return state;
      return { ...state, streaming: true };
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
        temperatureC: 38.3,
        vibrationMmS: 2.5,
        powerKw: 18.9,
      });
      const updated = updateReadings(state, readings, 1, { stage: "recovery-verification", recoveryStatus: "pending" });
      const workOrders = updated.workOrders.map((item) =>
        item.id === workOrder.id
          ? { ...item, status: "repair_complete" as const, afterReadings: readings[readings.length - 1] }
          : item,
      );
      const result = { ...updated, workOrders };
      return { ...result, events: addEvent(result, "Repair completed. Recovery readings are trending toward baseline. Verify recovery to close the task.") };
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
      const newStage = recoveryStatus === "met" ? ("demo-complete" as const) : ("recovery-verification" as const);
      const updated = { ...state, workOrders, recoveryStatus, stage: newStage };
      return {
        ...updated,
        recurrence: recoveryStatus !== "met" && state.recurrence,
        events: addEvent(
          updated,
          recoveryStatus === "met"
            ? "Recovery verified — readings meet the recovery criteria. Work order closed. Demo complete."
            : "Recovery not yet verified — readings have not fully returned to baseline. Continue inspection.",
        ),
      };
    }
  }
}

export const SIMULATED_EXAMPLE_LIMITS = SIMULATED_LIMITS;

export function simulationStageLabel(stage: SimulationStage): string {
  const labels: Record<SimulationStage, string> = {
    idle: "Idle",
    streaming: "Live streaming",
    "warning-paused": "Warning detected",
    "repair-pending": "Maintenance action",
    "recovery-verification": "Recovery verification",
    "demo-complete": "Demo complete",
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
  "streaming",
  "warning-paused",
  "repair-pending",
  "recovery-verification",
  "demo-complete",
];

export function getStageGuidance(
  stage: SimulationStage,
  started: boolean,
  workOrderStatus?: string,
  recoveryStatus?: "pending" | "met" | "not_met",
): StageGuidance {
  const stageIndex = STAGE_ORDER.indexOf(stage);
  const totalStages = STAGE_ORDER.length;

  if (!started || stage === "idle") {
    return {
      shortMessage: "Pump operating normally.",
      explanation: "The pump is running with baseline readings. Start the demo to begin a live data stream. The detection engine will evaluate each reading automatically as it arrives.",
      nextAction: "Start Demo",
      stageIndex: -1,
      totalStages,
    };
  }

  if (stage === "demo-complete") {
    return {
      shortMessage: recoveryStatus === "met" ? "Recovery verified." : "Demo complete.",
      explanation: recoveryStatus === "met"
        ? "The repair was verified. Readings have returned to baseline. The work order is closed."
        : "The demo has completed its cycle. Reset to run it again.",
      nextAction: "Reset",
      stageIndex,
      totalStages,
    };
  }

  const guidance: Record<SimulationStage, { shortMessage: string; explanation: string; nextAction: string }> = {
    idle: {
      shortMessage: "Pump operating normally.",
      explanation: "Baseline readings are stable. Start the demo to begin streaming live data.",
      nextAction: "Start Demo",
    },
    streaming: {
      shortMessage: "Monitoring live data stream.",
      explanation: "Readings are flowing automatically. The detection engine is evaluating each reading in real-time — checking data quality, ambient context, and trend patterns.",
      nextAction: "Monitoring (automatic)",
    },
    "warning-paused": {
      shortMessage: "Unusual vibration detected.",
      explanation: "The detection engine found sustained vibration and power increases that crossed the warning thresholds. The stream has paused for human maintenance review. Create an inspection task from this finding.",
      nextAction: "Create Inspection Task",
    },
    "repair-pending": {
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
    "recovery-verification": {
      shortMessage: recoveryStatus === "met"
        ? "Recovery verified."
        : recoveryStatus === "not_met"
          ? "Recovery not yet verified."
          : "Repair completed.",
      explanation: recoveryStatus === "met"
        ? "The latest readings meet the recovery criteria. The work order can be closed."
        : recoveryStatus === "not_met"
          ? "The latest readings do not meet the recovery criteria. The task remains open."
          : "A technician recorded a repair. Readings are trending toward baseline. Verify recovery to close the task.",
      nextAction: recoveryStatus === "met" ? "Demo Complete" : "Verify Recovery",
    },
    "demo-complete": {
      shortMessage: "Recovery verified.",
      explanation: "The demo is complete. All readings have returned to baseline. Reset to run it again.",
      nextAction: "Reset",
    },
  };

  return {
    ...guidance[stage],
    stageIndex,
    totalStages,
  };
}
