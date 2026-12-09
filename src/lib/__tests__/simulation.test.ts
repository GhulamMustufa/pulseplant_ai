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

/**
 * Simulate the auto-flow: start the demo, then dispatch data-tick
 * repeatedly until the warning is detected (streaming auto-pauses).
 */
function flowToWarning() {
  let state = dispatch(createInitialSimulationState(), "start");
  // Deterioration curve: cycle 0 (baseline), then 5 ticks to warning
  // Tick 1: vib 2.6, tick 2: vib 2.8, tick 3: vib 2.95, tick 4: vib 3.3 → warning
  state = dispatch(state, "data-tick");
  state = dispatch(state, "data-tick");
  state = dispatch(state, "data-tick");
  state = dispatch(state, "data-tick");
  return state;
}

function taskInProgressState() {
  let state = flowToWarning();
  state = dispatch(state, "create-inspection-task");
  state = simulationReducer(state, { type: "set-role", role: "maintenance-technician" });
  state = dispatch(state, "start-inspection");
  return state;
}

describe("autonomous data-streaming simulation", () => {
  it("starts in idle state with healthy baseline readings", () => {
    const state = createInitialSimulationState();
    expect(state.finding.code).toBe("HEALTHY");
    expect(state.stage).toBe("idle");
    expect(state.started).toBe(false);
    expect(state.streaming).toBe(false);
  });

  it("starts streaming data automatically when the demo begins", () => {
    const state = dispatch(createInitialSimulationState(), "start");
    expect(state.started).toBe(true);
    expect(state.streaming).toBe(true);
    expect(state.stage).toBe("streaming");
    expect(state.events.length).toBeGreaterThan(0);
  });

  it("data-tick produces a new reading with a higher vibration value (deterioration curve)", () => {
    let state = dispatch(createInitialSimulationState(), "start");
    const initialVibration = state.readings.at(-1)?.vibrationMmS;
    state = dispatch(state, "data-tick");
    expect(state.readings.at(-1)?.vibrationMmS).toBeGreaterThan(initialVibration ?? 0);
    expect(state.deteriorationCycle).toBe(1);
  });

  it("auto-pauses the stream when the deterioration warning is detected", () => {
    const state = flowToWarning();
    expect(state.finding.code).toBe("PUMP_DETERIORATION");
    expect(state.stage).toBe("warning-paused");
    expect(state.streaming).toBe(false);
    expect(state.activeAlertCodes).toContain("PUMP_DETERIORATION");
  });

  it("data-tick does nothing when not streaming (after auto-pause)", () => {
    let state = flowToWarning();
    const readingsCount = state.readings.length;
    state = dispatch(state, "data-tick");
    expect(state.readings.length).toBe(readingsCount);
    expect(state.stage).toBe("warning-paused");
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
  });

  it("creates a task from the active finding after warning is detected", () => {
    let state = flowToWarning();
    expect(state.workOrders).toHaveLength(0);
    state = dispatch(state, "create-inspection-task");
    expect(state.stage).toBe("repair-pending");
    expect(state.workOrders).toHaveLength(1);
    expect(state.workOrders[0].findingCode).toBe("PUMP_DETERIORATION");
    expect(state.workOrders[0].status).toBe("assigned");

    state = dispatch(state, "schedule-task");
    expect(state.workOrders[0].status).toBe("scheduled");
    state = simulationReducer(state, { type: "set-role", role: "maintenance-technician" });
    state = dispatch(state, "start-inspection");
    expect(state.workOrders[0].status).toBe("in_progress");
  });

  it("records repair readings and moves to recovery verification", () => {
    let state = taskInProgressState();
    const beforeRepairVibration = state.readings.at(-1)?.vibrationMmS;
    state = dispatch(state, "complete-repair");
    expect(state.stage).toBe("recovery-verification");
    expect(state.workOrders[0].status).toBe("repair_complete");
    expect(state.readings.at(-1)?.vibrationMmS).toBeLessThan(beforeRepairVibration ?? Infinity);
  });

  it("verifies recovery and closes the work order when criteria are met", () => {
    let state = taskInProgressState();
    state = dispatch(state, "complete-repair");
    state = dispatch(state, "verify-recovery");
    expect(state.recoveryStatus).toBe("met");
    expect(state.workOrders[0].status).toBe("verified_closed");
    expect(state.stage).toBe("demo-complete");
    // The spotlight overlay must dismiss itself once the tour completes.
    expect(state.guidedDemoActive).toBe(false);
  });

  it("does NOT keep guidedDemoActive true when recovery is verified during a live guided tour", () => {
    let state = taskInProgressState();
    state = dispatch(state, "complete-repair");
    state = dispatch(state, "verify-recovery"); // recoveryStatus === "met" → stage becomes "demo-complete"
    expect(state.recoveryStatus).toBe("met");
    expect(state.workOrders[0].status).toBe("verified_closed");
    expect(state.stage).toBe("demo-complete");
    // After verification, the guided demo is finished; the overlay should hide.
    expect(state.guidedDemoActive).toBe(false);
  });

  it("keeps a task open when recovery criteria are not met", () => {
    let state = taskInProgressState();
    state = dispatch(state, "complete-repair");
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

  it("pause-stream stops the auto-flow, resume-stream restarts it", () => {
    let state = dispatch(createInitialSimulationState(), "start");
    expect(state.streaming).toBe(true);
    state = dispatch(state, "pause-stream");
    expect(state.streaming).toBe(false);
    state = dispatch(state, "resume-stream");
    expect(state.streaming).toBe(true);
  });

  it("reset restores healthy baseline readings, clears tasks and events", () => {
    let state = flowToWarning();
    state = dispatch(state, "create-inspection-task");
    state = dispatch(state, "reset");
    expect(state.finding.code).toBe("HEALTHY");
    expect(state.stage).toBe("idle");
    expect(state.streaming).toBe(false);
    expect(state.workOrders).toHaveLength(0);
    expect(state.events).toHaveLength(0);
    expect(state.deteriorationCycle).toBe(0);
  });

  it("all five screens share the same readings, finding, and events from a single state object", () => {
    let state = flowToWarning();
    const latestReading = state.readings[state.readings.length - 1];
    expect(state.finding.code).toBe("PUMP_DETERIORATION");
    expect(state.activeAlertCodes).toContain("PUMP_DETERIORATION");
    expect(state.events.length).toBeGreaterThan(0);
    expect(latestReading.vibrationMmS).toBeGreaterThan(3);
    expect(state.finding.evidence.some((e) => e.includes("Vibration"))).toBe(true);
  });

  it("the previousFindingCode changes when detection transitions to a new finding", () => {
    let state = dispatch(createInitialSimulationState(), "start");
    const initialCode = state.finding.code;
    state = flowToWarning();
    expect(state.finding.code).not.toBe(initialCode);
    // previousFindingCode should reflect the code before the warning
    expect(state.previousFindingCode).toBe("HEALTHY");
  });
});

describe("stage guidance for presenters", () => {
  it("returns a start prompt when the demo has not started", () => {
    const guidance = getStageGuidance("idle", false);
    expect(guidance.shortMessage).toBe("Pump operating normally.");
    expect(guidance.nextAction).toBe("Start Demo");
    expect(guidance.stageIndex).toBe(-1);
  });

  it("returns monitoring guidance during the streaming stage", () => {
    const guidance = getStageGuidance("streaming", true);
    expect(guidance.nextAction).toBe("Monitoring (automatic)");
    expect(guidance.stageIndex).toBe(0);
  });

  it("returns inspection guidance when the warning is detected and stream paused", () => {
    const guidance = getStageGuidance("warning-paused", true);
    expect(guidance.shortMessage).toBe("Unusual vibration detected.");
    expect(guidance.nextAction).toBe("Create Inspection Task");
    expect(guidance.stageIndex).toBe(1);
  });

  it("adapts repair-pending guidance based on work-order status", () => {
    const assigned = getStageGuidance("repair-pending", true, "assigned");
    expect(assigned.explanation).toContain("inspection task has been created");

    const inProgress = getStageGuidance("repair-pending", true, "in_progress");
    expect(inProgress.nextAction).toBe("Mark Repair Completed");
    expect(inProgress.explanation).toContain("Complete the repair");
  });

  it("returns recovery guidance for the verification stage", () => {
    const pending = getStageGuidance("recovery-verification", true, "repair_complete", "pending");
    expect(pending.nextAction).toBe("Verify Recovery");

    const met = getStageGuidance("recovery-verification", true, "verified_closed", "met");
    expect(met.shortMessage).toBe("Recovery verified.");
  });
});
