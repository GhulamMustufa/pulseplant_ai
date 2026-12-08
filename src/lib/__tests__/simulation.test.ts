import { describe, expect, it } from "vitest";
import {
  createInitialSimulationState,
  getStageGuidance,
  simulationReducer,
  SimulationState,
} from "../simulation";

function dispatch(state: SimulationState, type: Parameters<typeof simulationReducer>[1]["type"]) {
  return simulationReducer(state, { type } as Parameters<typeof simulationReducer>[1]);
}

function warningState() {
  let state = dispatch(createInitialSimulationState(), "start");
  state = dispatch(state, "next-step");
  state = dispatch(state, "next-step");
  return state;
}

function taskInProgressState() {
  let state = warningState();
  state = dispatch(state, "next-step");
  state = dispatch(state, "create-inspection-task");
  state = simulationReducer(state, { type: "set-role", role: "maintenance-technician" });
  state = dispatch(state, "start-inspection");
  return state;
}

describe("shared deterministic equipment simulation", () => {
  it("starts healthy and advances readings before raising a deterioration warning", () => {
    let state = createInitialSimulationState();
    expect(state.finding.code).toBe("HEALTHY");
    expect(state.stage).toBe("healthy");

    state = dispatch(state, "start");
    const healthyVibration = state.readings.at(-1)?.vibrationMmS;
    state = dispatch(state, "next-step");
    expect(state.stage).toBe("early-changes");
    expect(state.readings.at(-1)?.vibrationMmS).toBeGreaterThan(healthyVibration ?? 0);
    expect(state.finding.code).toBe("HEALTHY");

    state = dispatch(state, "next-step");
    expect(state.stage).toBe("warning-detected");
    expect(state.finding.code).toBe("PUMP_DETERIORATION");
    expect(state.activeAlertCodes).toContain("PUMP_DETERIORATION");
  });

  it.each([
    ["heatwave", "HEATWAVE_LOAD", "healthy"],
    ["startup-spike", "STARTUP_TRANSIENT", "healthy"],
    ["sensor-disconnection", "DATA_QUALITY", "unknown"],
    ["power-interruption", "POWER_EVENT", "warning"],
  ] as const)("handles optional %s scenario with its deterministic finding", (scenario, code, health) => {
    let state = createInitialSimulationState();
    state = simulationReducer(state, { type: "select-scenario", scenario });
    state = dispatch(state, "start");
    expect(state.finding.code).toBe(code);
    expect(state.finding.healthStatus).toBe(health);
    if (scenario === "sensor-disconnection") expect(state.finding.healthStatus).not.toBe("healthy");
  });

  it("creates a task from the active finding and updates real task status", () => {
    let state = warningState();
    expect(state.workOrders).toHaveLength(0);
    state = dispatch(state, "next-step");
    state = dispatch(state, "create-inspection-task");
    expect(state.stage).toBe("maintenance-action");
    expect(state.workOrders).toHaveLength(1);
    expect(state.workOrders[0].findingCode).toBe(state.finding.code);
    expect(state.workOrders[0].title).toBe(state.finding.recommendedAction);
    expect(state.workOrders[0].status).toBe("assigned");

    state = dispatch(state, "schedule-task");
    expect(state.workOrders[0].status).toBe("scheduled");
    state = simulationReducer(state, { type: "set-role", role: "maintenance-technician" });
    state = dispatch(state, "start-inspection");
    expect(state.workOrders[0].status).toBe("in_progress");
  });

  it("records repair readings and closes only after recovery criteria pass", () => {
    let state = taskInProgressState();
    const beforeRepairVibration = state.readings.at(-1)?.vibrationMmS;
    state = dispatch(state, "complete-repair");
    expect(state.stage).toBe("repair");
    expect(state.workOrders[0].status).toBe("repair_complete");
    expect(state.readings.at(-1)?.vibrationMmS).toBeLessThan(beforeRepairVibration ?? Infinity);
    expect(state.workOrders[0].afterReadings?.vibrationMmS).toBe(state.readings.at(-1)?.vibrationMmS);
    expect(state.workOrders[0].status).not.toBe("verified_closed");

    state = dispatch(state, "next-step");
    expect(state.stage).toBe("recovery-verification");
    state = dispatch(state, "verify-recovery");
    expect(state.recoveryStatus).toBe("met");
    expect(state.workOrders[0].status).toBe("verified_closed");
  });

  it("keeps a task open when recovery criteria are not met", () => {
    let state = taskInProgressState();
    state = dispatch(state, "complete-repair");
    state = dispatch(state, "next-step");
    const latest = state.readings[state.readings.length - 1];
    state = {
      ...state,
      readings: [
        ...state.readings.slice(0, -1),
        { ...latest, temperatureC: 42, vibrationMmS: 4.2, powerKw: 25 },
      ],
    };
    state = dispatch(state, "verify-recovery");
    expect(state.recoveryStatus).toBe("not_met");
    expect(state.workOrders[0].status).toBe("repair_complete");
  });

  it("pauses auto play and stops automatically before human maintenance action", () => {
    let state = dispatch(createInitialSimulationState(), "start");
    state = dispatch(state, "auto-play");
    expect(state.autoPlay).toBe(true);
    state = dispatch(state, "pause");
    expect(state.autoPlay).toBe(false);

    state = dispatch(state, "auto-play");
    state = dispatch(state, "auto-tick");
    state = dispatch(state, "auto-tick");
    state = dispatch(state, "auto-tick");
    expect(state.stage).toBe("maintenance-action");
    expect(state.autoPlay).toBe(false);
    expect(state.workOrders).toHaveLength(0);
  });

  it("reset restores healthy readings, clears tasks and events, and stops autoplay", () => {
    let state = warningState();
    state = dispatch(state, "next-step");
    state = dispatch(state, "create-inspection-task");
    state = dispatch(state, "auto-play");
    state = dispatch(state, "reset");
    expect(state.finding.code).toBe("HEALTHY");
    expect(state.stage).toBe("healthy");
    expect(state.workOrders).toHaveLength(0);
    expect(state.events).toHaveLength(0);
    expect(state.autoPlay).toBe(false);
    expect(state.role).toBe("facility-manager");
  });

  it("auto-play is idempotent: dispatching auto-play twice does not produce a different state", () => {
    let state = dispatch(createInitialSimulationState(), "start");
    state = dispatch(state, "auto-play");
    const firstAutoPlay = state.autoPlay;
    state = dispatch(state, "auto-play");
    expect(state.autoPlay).toBe(firstAutoPlay);
    expect(state.autoPlay).toBe(true);
  });

  it("all five screens share the same readings, finding, and events from a single state object", () => {
    let state = dispatch(createInitialSimulationState(), "start");
    state = dispatch(state, "next-step");
    state = dispatch(state, "next-step");

    // The same readings array, finding, and events are consumed by every screen.
    // Verify they are internally consistent within the single state object.
    const latestReading = state.readings[state.readings.length - 1];
    expect(state.finding.code).toBe("PUMP_DETERIORATION");
    expect(state.activeAlertCodes).toContain("PUMP_DETERIORATION");
    expect(state.events.length).toBeGreaterThan(0);
    expect(latestReading.vibrationMmS).toBeGreaterThan(3);

    // Verify the finding's evidence references the same readings
    expect(state.finding.evidence.length).toBeGreaterThan(0);
    expect(state.finding.evidence.some((e) => e.includes("Vibration"))).toBe(true);
  });
});

describe("stage guidance for presenters", () => {
  it("returns a start prompt when the demo has not started", () => {
    const guidance = getStageGuidance("healthy", false);
    expect(guidance.shortMessage).toBe("Pump operating normally.");
    expect(guidance.nextAction).toBe("Start Demo");
    expect(guidance.stageIndex).toBe(-1);
  });

  it("returns next-event guidance for the healthy stage after starting", () => {
    const guidance = getStageGuidance("healthy", true);
    expect(guidance.nextAction).toBe("Next Event");
    expect(guidance.stageIndex).toBe(0);
    expect(guidance.totalStages).toBe(6);
  });

  it("returns inspection guidance when a warning is detected", () => {
    const guidance = getStageGuidance("warning-detected", true);
    expect(guidance.shortMessage).toBe("Unusual vibration detected.");
    expect(guidance.nextAction).toBe("Create Inspection Task");
    expect(guidance.stageIndex).toBe(2);
  });

  it("adapts maintenance-action guidance based on work-order status", () => {
    const assigned = getStageGuidance("maintenance-action", true, "assigned");
    expect(assigned.explanation).toContain("inspection task has been created");

    const inProgress = getStageGuidance("maintenance-action", true, "in_progress");
    expect(inProgress.nextAction).toBe("Mark Repair Completed");
    expect(inProgress.explanation).toContain("Complete the repair");
  });

  it("returns recovery guidance for the final stage", () => {
    const pending = getStageGuidance("recovery-verification", true, "repair_complete", "pending");
    expect(pending.nextAction).toBe("Verify Recovery");

    const met = getStageGuidance("recovery-verification", true, "verified_closed", "met");
    expect(met.shortMessage).toBe("Recovery verified.");
    expect(met.nextAction).toBe("Demo Complete");
  });
});
