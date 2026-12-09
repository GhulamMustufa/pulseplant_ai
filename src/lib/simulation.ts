import { DetectionFinding, TelemetryReading, WorkOrder } from "./domain";
import { detectPumpCondition } from "./detection";
import { prioritizeMaintenance, verifyRecovery } from "./maintenance";
import { baseReading, generateScenarioReadings, ScenarioId } from "./scenarios";
import { NetworkCondition, NetworkMetrics, DataQualityAssessment, FaultClassification, SimulatedNetworkTelemetryProvider, BufferedTelemetryStore, classifyFault, getNetworkProvider, getBufferStore, resetNetworkProvider } from "./network";

export type DemoScenario = ScenarioId;

export type SimulationStage =
  | "idle"
  | "streaming"
  | "warning-paused"
  | "repair-pending"
  | "recovery-verification"
  | "demo-complete"
  // Phase 3: Guided Demo stages
  | "guided-normal"
  | "guided-deterioration"
  | "guided-diagnosis"
  | "guided-cascade"
  | "guided-impact"
  | "guided-maintenance"
  | "guided-recovery";

export interface SimulationEvent {
  id: number;
  timestamp: string;
  message: string;
}

// Phase 3: Guided Demo stage definitions
export interface GuidedDemoStageInfo {
  index: number;
  label: string;
  shortDescription: string;
  explanation: string;
  /** DOM element ID to scroll to and spotlight during this stage */
  scrollTargetId: string;
  /** Short "look here" instruction shown in the callout bubble */
  calloutTitle: string;
}

export const GUIDED_DEMO_STAGES: GuidedDemoStageInfo[] = [
  {
    index: 0,
    label: "Normal Operation",
    shortDescription: "All equipment healthy",
    explanation: "All five equipment assets are operating normally. Sensor readings are within baseline. Network connectivity is healthy. The Digital Twin shows normal operation.",
    scrollTargetId: "tour-health-gauge",
    calloutTitle: "All systems green — health score is normal",
  },
  {
    index: 1,
    label: "Early Deterioration",
    shortDescription: "Abnormal pump vibration",
    explanation: "The pump is developing abnormal vibration readings. Sensor data is changing. The Digital Twin highlights the pump. The initial anomaly is being detected.",
    scrollTargetId: "tour-vibration-tile",
    calloutTitle: "Vibration is rising above baseline",
  },
  {
    index: 2,
    label: "AI Diagnosis",
    shortDescription: "Explainable reasoning",
    explanation: "The detection engine displays abnormal sensor evidence, shows the reasoning sequence, identifies possible root causes, and explains why the pump is the likely source.",
    scrollTargetId: "tour-detection-engine",
    calloutTitle: "The detection engine has identified the anomaly",
  },
  {
    index: 3,
    label: "Cascading Failure",
    shortDescription: "Impact propagation",
    explanation: "The pump performance is deteriorating. The impact propagates through equipment dependencies. Indirectly affected equipment is highlighted. Cooling performance changes are visible.",
    scrollTargetId: "tour-link-digital-twin",
    calloutTitle: "See how failure propagates in the 3D Digital Twin",
  },
  {
    index: 4,
    label: "Operational Impact",
    shortDescription: "Consequence analysis",
    explanation: "The system displays estimated consequences of delayed maintenance. It compares early intervention and delayed intervention with clear calculation assumptions.",
    scrollTargetId: "tour-link-impact",
    calloutTitle: "Compare early vs delayed intervention costs",
  },
  {
    index: 5,
    label: "Maintenance Intervention",
    shortDescription: "Create inspection task",
    explanation: "The system recommends the appropriate inspection. The user can initiate the existing maintenance workflow. The intervention status is visible.",
    scrollTargetId: "tour-link-maintenance",
    calloutTitle: "An inspection task has been created",
  },
  {
    index: 6,
    label: "Recovery",
    shortDescription: "Restore equipment health",
    explanation: "Simulated equipment readings are restored. Equipment health returns to normal. The dependency graph updates. Active failure conditions are cleared. Historical events are preserved.",
    scrollTargetId: "tour-health-gauge",
    calloutTitle: "Equipment health has been restored to normal",
  },
];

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
  | { type: "verify-recovery" }
  // Phase 3: Network telemetry actions
  | { type: "set-network-condition"; condition: NetworkCondition }
  | { type: "network-tick" }
  // Phase 3: Guided Demo actions
  | { type: "start-guided-demo" }
  | { type: "guided-demo-next" }
  | { type: "guided-demo-prev" }
  | { type: "guided-demo-pause" }
  | { type: "guided-demo-resume" }
  | { type: "guided-demo-set-speed"; speed: number }
  | { type: "guided-demo-restart" }
  | { type: "guided-demo-exit" };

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
    // Phase 3: Network defaults
    networkCondition: "normal",
    networkMetrics: null,
    dataQuality: null,
    faultClassification: null,
    // Phase 3: Guided Demo defaults
    guidedDemoActive: false,
    guidedDemoStage: 0,
    guidedDemoPaused: false,
    guidedDemoSpeed: 1,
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

  // Phase 3: Compute data quality and fault classification
  const latestReading = nextReadings[nextReadings.length - 1];
  const provider = getNetworkProvider();
  const now = Date.parse(latestReading.timestamp) + 60_000;
  const dataQuality = provider.assessDataQuality(latestReading, nextReadings, now);
  const faultClassification = classifyFault(
    finding.code,
    latestReading,
    state.networkCondition,
    dataQuality,
  );
  // Also compute network metrics so the NetworkMonitor always has data
  const networkMetrics = provider.getMetrics();

  return {
    ...state,
    ...changes,
    readings: nextReadings,
    finding,
    previousFindingCode: findingChanged ? previousFindingCode : state.previousFindingCode,
    activeAlertCodes: finding.healthStatus === "healthy" ? [] : [finding.code],
    sampleCount: state.sampleCount + additions,
    dataQuality,
    faultClassification,
    networkMetrics,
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

  // Phase 3: If network is interrupted, buffer the reading instead
  if (state.networkCondition === "network-interruption") {
    const bufferStore = getBufferStore();
    const curveEntry = DETERIORATION_CURVE[Math.min(state.deteriorationCycle, DETERIORATION_CURVE.length - 1)];
    const bufferedReading = baseReading({
      ...state.readings[state.readings.length - 1],
      timestamp: nextTimestamp(state.readings),
      ...curveEntry,
      linkMode: "disconnected",
    });
    bufferStore.add(bufferedReading);
    const provider = getNetworkProvider();
    const networkMetrics = provider.getMetrics();
    return {
      ...state,
      deteriorationCycle: state.deteriorationCycle + 1,
      networkMetrics,
      events: addEvent(state, `Network interrupted — reading buffered (${bufferStore.count} buffered). Telemetry will reconcile on reconnection.`),
    };
  }

  // Phase 3: If network is recovering, reconcile buffered readings
  if (state.networkCondition === "recovering") {
    const bufferStore = getBufferStore();
    if (!bufferStore.isEmpty) {
      const { merged, reconciledCount } = bufferStore.reconcile(state.readings);
      const provider = getNetworkProvider();
      provider.setCondition("normal");
      const updated = updateReadings(state, merged, reconciledCount, {
        deteriorationCycle: state.deteriorationCycle + reconciledCount,
        networkCondition: "normal" as const,
        connectivity: "connected" as const,
      });
      const networkMetrics = provider.getMetrics();
      return {
        ...updated,
        networkMetrics,
        events: addEvent(updated, `Network recovered — ${reconciledCount} buffered reading${reconciledCount === 1 ? "" : "s"} reconciled chronologically. Telemetry stream restored.`),
      };
    }
  }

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
  const provider = getNetworkProvider();

  if (selected === "deterioration") {
    provider.setCondition("normal");
    const readings = baselineReadings();
    const latest = readings[readings.length - 1];
    const now = Date.parse(latest.timestamp) + 60_000;
    const dataQuality = provider.assessDataQuality(latest, readings, now);
    const networkMetrics = provider.getMetrics();
    const faultClassification = classifyFault(findingFor(readings).code, latest, "normal", dataQuality);
    const next = createState(selected, readings);
    const started = {
      ...next,
      activeScenario: selected,
      started: true,
      streaming: true,
      stage: "streaming" as const,
      networkCondition: "normal" as const,
      networkMetrics,
      dataQuality,
      faultClassification,
    };
    return {
      ...started,
      events: addEvent(started, "Live data stream started. Readings will flow automatically every few seconds. The detection engine is evaluating each reading in real-time."),
    };
  }

  // Optional scenarios — instant result
  // Map scenario to network condition
  const scenarioNetworkMap: Partial<Record<ScenarioId, NetworkCondition>> = {
    "internet-disconnection": "network-interruption",
    "sensor-disconnection": "sensor-disconnect",
  };
  const networkCondition = scenarioNetworkMap[selected] ?? "normal";
  provider.setCondition(networkCondition);

  const readings = generateScenarioReadings(selected);
  const finding = findingFor(readings);
  const latest = readings[readings.length - 1];
  const now = Date.parse(latest.timestamp) + 60_000;
  const dataQuality = provider.assessDataQuality(latest, readings, now);
  const faultClassification = classifyFault(finding.code, latest, networkCondition, dataQuality);
  const networkMetrics = provider.getMetrics();

  const next = {
    ...createState(selected, readings),
    activeScenario: selected,
    stage: "demo-complete" as const,
    started: true,
    streaming: false,
    finding,
    activeAlertCodes: finding.healthStatus === "healthy" ? [] : [finding.code],
    connectivity: selected === "internet-disconnection" || selected === "sensor-disconnection" ? "disconnected" as const : "connected" as const,
    networkCondition,
    networkMetrics,
    dataQuality,
    faultClassification,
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
      resetNetworkProvider();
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
      // When recovery is verified while a guided tour is running, the tour is finished:
      // clear guidedDemoActive so the spotlight overlay dismisses itself.
      if (newStage === "demo-complete" && state.guidedDemoActive) {
        updated.guidedDemoActive = false;
      }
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
    // ═══ Phase 3: Network telemetry actions ═══
    case "set-network-condition": {
      const provider = getNetworkProvider();
      provider.setCondition(action.condition);
      const networkMetrics = provider.getMetrics();
      const latest = state.readings[state.readings.length - 1];
      const now = Date.parse(latest.timestamp) + 60_000;
      const dataQuality = provider.assessDataQuality(latest, state.readings, now);
      const faultClassification = classifyFault(
        state.finding.code,
        latest,
        action.condition,
        dataQuality,
      );
      // Update connectivity from network condition
      const connectivity: SimulationState["connectivity"] =
        action.condition === "network-interruption" ? "disconnected" :
        action.condition === "sensor-disconnect" ? "disconnected" :
        "connected";
      const conditionLabel: Record<NetworkCondition, string> = {
        normal: "Network connectivity restored to normal.",
        "high-latency": "Network latency elevated — data arriving with delay.",
        "packet-loss": "Packet loss detected — some readings may be incomplete.",
        "sensor-disconnect": "Sensor disconnection detected.",
        "network-interruption": "Complete network interruption — telemetry buffering.",
        recovering: "Network recovering — reconciling buffered data.",
      };
      return {
        ...state,
        networkCondition: action.condition,
        networkMetrics,
        dataQuality,
        faultClassification,
        connectivity,
        events: addEvent(state, conditionLabel[action.condition]),
      };
    }
    case "network-tick": {
      // Update network metrics periodically
      const provider = getNetworkProvider();
      const networkMetrics = provider.getMetrics();
      return { ...state, networkMetrics };
    }
    // ═══ Phase 3: Guided Demo actions ═══
    case "start-guided-demo": {
      const provider = getNetworkProvider();
      provider.setCondition("normal");
      const readings = baselineReadings();
      const started = {
        ...createState("deterioration", readings),
        started: true,
        streaming: false,
        stage: "guided-normal" as const,
        guidedDemoActive: true,
        guidedDemoStage: 0,
        guidedDemoPaused: false,
        activeScenario: "healthy" as const,
      };
      return {
        ...started,
        events: addEvent(started, "Guided demonstration started. Stage 1: Normal operation — all equipment healthy."),
      };
    }
    case "guided-demo-next": {
      if (!state.guidedDemoActive) return state;
      const nextStage = Math.min(state.guidedDemoStage + 1, GUIDED_DEMO_STAGES.length - 1);
      return transitionGuidedDemoStage(state, nextStage);
    }
    case "guided-demo-prev": {
      if (!state.guidedDemoActive) return state;
      const prevStage = Math.max(state.guidedDemoStage - 1, 0);
      return transitionGuidedDemoStage(state, prevStage);
    }
    case "guided-demo-pause": {
      if (!state.guidedDemoActive) return state;
      return { ...state, guidedDemoPaused: true };
    }
    case "guided-demo-resume": {
      if (!state.guidedDemoActive) return state;
      return { ...state, guidedDemoPaused: false };
    }
    case "guided-demo-set-speed": {
      if (!state.guidedDemoActive) return state;
      return { ...state, guidedDemoSpeed: action.speed };
    }
    case "guided-demo-restart": {
      if (!state.guidedDemoActive) return state;
      const readings = baselineReadings();
      const restarted = {
        ...createState("deterioration", readings),
        started: true,
        streaming: false,
        stage: "guided-normal" as const,
        guidedDemoActive: true,
        guidedDemoStage: 0,
        guidedDemoPaused: false,
        activeScenario: "healthy" as const,
      };
      return {
        ...restarted,
        events: addEvent(restarted, "Guided demonstration restarted from Stage 1."),
      };
    }
    case "guided-demo-exit": {
      resetNetworkProvider();
      return createInitialSimulationState();
    }
  }
}

// ═══════════════════════════════════════════════════════════════
// Phase 3: Guided Demo stage transitions
// ═══════════════════════════════════════════════════════════════

function transitionGuidedDemoStage(state: SimulationState, targetStage: number): SimulationState {
  const provider = getNetworkProvider();
  const stageInfo = GUIDED_DEMO_STAGES[targetStage];
  let readings = state.readings;
  let finding = state.finding;
  let networkCondition = state.networkCondition;
  let workOrders = state.workOrders;
  let recoveryStatus = state.recoveryStatus;

  const stageMap: Record<number, SimulationStage> = {
    0: "guided-normal",
    1: "guided-deterioration",
    2: "guided-diagnosis",
    3: "guided-cascade",
    4: "guided-impact",
    5: "guided-maintenance",
    6: "guided-recovery",
  };

  // Apply deterministic state for each stage
  switch (targetStage) {
    case 0: // Normal operation
      readings = baselineReadings();
      provider.setCondition("normal");
      networkCondition = "normal";
      finding = findingFor(readings);
      workOrders = [];
      recoveryStatus = "pending";
      break;
    case 1: // Early deterioration
      readings = [
        ...baselineReadings(),
        baseReading({
          ...readings[readings.length - 1],
          timestamp: new Date(Date.parse(readings[readings.length - 1].timestamp) + 60_000).toISOString(),
          vibrationMmS: 2.8,
          powerKw: 19.2,
          temperatureC: 38.6,
        }),
      ];
      finding = findingFor(readings);
      break;
    case 2: // AI diagnosis — readings have crossed threshold
      readings = generateScenarioReadings("deterioration");
      finding = findingFor(readings);
      break;
    case 3: // Cascading failure — sustained deterioration with higher severity
      readings = [
        ...generateScenarioReadings("deterioration"),
        baseReading({
          ...readings[readings.length - 1],
          timestamp: new Date(Date.parse(readings[readings.length - 1].timestamp) + 60_000).toISOString(),
          vibrationMmS: 3.6,
          powerKw: 20.8,
          temperatureC: 39.4,
        }),
      ];
      finding = findingFor(readings);
      break;
    case 4: // Operational impact — same readings, just showing the impact analysis
      break;
    case 5: // Maintenance intervention — create work order if not exists
      if (!workOrders.some((w) => w.status !== "verified_closed" && w.status !== "rejected")) {
        const workOrder: WorkOrder = {
          id: `WO-${1048 + workOrders.length}`,
          title: finding.recommendedAction,
          priority: prioritizeMaintenance(finding.code),
          status: "assigned",
          findingCode: finding.code,
          findingEvidence: [...finding.evidence],
          assignee: "Demo technician",
          scheduledWindow: "Tonight off-peak, 22:00–23:30",
          beforeReadings: readings[readings.length - 1],
          recoveryStatus: "pending",
        };
        workOrders = [...workOrders, workOrder];
      }
      break;
    case 6: // Recovery — restore readings to baseline
      readings = [
        ...readings,
        baseReading({
          ...readings[readings.length - 1],
          timestamp: new Date(Date.parse(readings[readings.length - 1].timestamp) + 60_000).toISOString(),
          temperatureC: 38.3,
          vibrationMmS: 2.5,
          powerKw: 18.9,
        }),
      ];
      finding = findingFor(readings);
      recoveryStatus = "met";
      // Close the work order
      if (workOrders.length > 0) {
        workOrders = workOrders.map((w) =>
          w.status === "assigned" || w.status === "in_progress"
            ? { ...w, status: "verified_closed" as const, recoveryStatus: "met" as const, afterReadings: readings[readings.length - 1] }
            : w,
        );
      }
      break;
  }

  const latestReading = readings[readings.length - 1];
  const now = Date.parse(latestReading.timestamp) + 60_000;
  const dataQuality = provider.assessDataQuality(latestReading, readings, now);
  const networkMetrics = provider.getMetrics();
  const faultClassification = classifyFault(finding.code, latestReading, networkCondition, dataQuality);

  const stageLabel = stageMap[targetStage];
  return {
    ...state,
    readings,
    finding,
    networkCondition,
    networkMetrics,
    dataQuality,
    faultClassification,
    workOrders,
    recoveryStatus,
    stage: stageLabel,
    guidedDemoStage: targetStage,
    activeAlertCodes: finding.healthStatus === "healthy" ? [] : [finding.code],
    events: addEvent(state, `Guided demo — Stage ${targetStage + 1}: ${stageInfo.label}. ${stageInfo.explanation}`),
  };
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
    "guided-normal": "Guided: Normal operation",
    "guided-deterioration": "Guided: Early deterioration",
    "guided-diagnosis": "Guided: AI diagnosis",
    "guided-cascade": "Guided: Cascading failure",
    "guided-impact": "Guided: Operational impact",
    "guided-maintenance": "Guided: Maintenance intervention",
    "guided-recovery": "Guided: Recovery",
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

  // Handle guided demo stages separately
  if (stage.startsWith("guided-")) {
    const guidedStageIndex = GUIDED_DEMO_STAGES.findIndex((s) => `guided-${s.label.toLowerCase().replace(/\s+/g, "-")}` === stage);
    // Map guided stage names to our stage enum
    const guidedStageMap: Record<string, number> = {
      "guided-normal": 0,
      "guided-deterioration": 1,
      "guided-diagnosis": 2,
      "guided-cascade": 3,
      "guided-impact": 4,
      "guided-maintenance": 5,
      "guided-recovery": 6,
    };
    const idx = guidedStageMap[stage] ?? 0;
    const info = GUIDED_DEMO_STAGES[idx];
    return {
      shortMessage: info.label,
      explanation: info.explanation,
      nextAction: idx < GUIDED_DEMO_STAGES.length - 1 ? "Next Stage" : "Complete",
      stageIndex: idx,
      totalStages: GUIDED_DEMO_STAGES.length,
    };
  }

  const guidance: Partial<Record<SimulationStage, { shortMessage: string; explanation: string; nextAction: string }>> = {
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

  const entry = guidance[stage] ?? {
    shortMessage: "Monitoring.",
    explanation: "The system is monitoring equipment health.",
    nextAction: "Continue",
  };

  return {
    ...entry,
    stageIndex,
    totalStages,
  };
}
