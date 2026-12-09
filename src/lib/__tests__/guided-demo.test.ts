import { describe, it, expect, beforeEach } from "vitest";
import {
  createInitialSimulationState,
  simulationReducer,
  GUIDED_DEMO_STAGES,
  simulationStageLabel,
} from "../simulation";
import { resetNetworkProvider, getNetworkProvider } from "../network";

describe("Phase 3: Guided Demo", () => {
  beforeEach(() => {
    resetNetworkProvider();
  });

  it("has 7 guided demo stages", () => {
    expect(GUIDED_DEMO_STAGES).toHaveLength(7);
  });

  it("starts with guided-normal stage when start-guided-demo is dispatched", () => {
    const state = createInitialSimulationState();
    const result = simulationReducer(state, { type: "start-guided-demo" });
    expect(result.guidedDemoActive).toBe(true);
    expect(result.stage).toBe("guided-normal");
    expect(result.guidedDemoStage).toBe(0);
    expect(result.guidedDemoPaused).toBe(false);
    expect(result.started).toBe(true);
  });

  it("advances to next stage on guided-demo-next", () => {
    const state = simulationReducer(createInitialSimulationState(), { type: "start-guided-demo" });
    const result = simulationReducer(state, { type: "guided-demo-next" });
    expect(result.guidedDemoStage).toBe(1);
    expect(result.stage).toBe("guided-deterioration");
  });

  it("goes to previous stage on guided-demo-prev", () => {
    let state = simulationReducer(createInitialSimulationState(), { type: "start-guided-demo" });
    state = simulationReducer(state, { type: "guided-demo-next" });
    state = simulationReducer(state, { type: "guided-demo-next" });
    state = simulationReducer(state, { type: "guided-demo-prev" });
    expect(state.guidedDemoStage).toBe(1);
  });

  it("does not go below stage 0 on prev", () => {
    const state = simulationReducer(createInitialSimulationState(), { type: "start-guided-demo" });
    const result = simulationReducer(state, { type: "guided-demo-prev" });
    expect(result.guidedDemoStage).toBe(0);
  });

  it("does not go above last stage on next", () => {
    let state = simulationReducer(createInitialSimulationState(), { type: "start-guided-demo" });
    // Go to last stage
    for (let i = 0; i < 10; i++) {
      state = simulationReducer(state, { type: "guided-demo-next" });
    }
    expect(state.guidedDemoStage).toBe(GUIDED_DEMO_STAGES.length - 1);
  });

  it("pauses and resumes", () => {
    let state = simulationReducer(createInitialSimulationState(), { type: "start-guided-demo" });
    state = simulationReducer(state, { type: "guided-demo-pause" });
    expect(state.guidedDemoPaused).toBe(true);
    state = simulationReducer(state, { type: "guided-demo-resume" });
    expect(state.guidedDemoPaused).toBe(false);
  });

  it("sets playback speed", () => {
    let state = simulationReducer(createInitialSimulationState(), { type: "start-guided-demo" });
    state = simulationReducer(state, { type: "guided-demo-set-speed", speed: 2 });
    expect(state.guidedDemoSpeed).toBe(2);
  });

  it("restarts from stage 0", () => {
    let state = simulationReducer(createInitialSimulationState(), { type: "start-guided-demo" });
    state = simulationReducer(state, { type: "guided-demo-next" });
    state = simulationReducer(state, { type: "guided-demo-next" });
    state = simulationReducer(state, { type: "guided-demo-restart" });
    expect(state.guidedDemoStage).toBe(0);
    expect(state.stage).toBe("guided-normal");
  });

  it("exits guided demo and returns to initial state", () => {
    let state = simulationReducer(createInitialSimulationState(), { type: "start-guided-demo" });
    state = simulationReducer(state, { type: "guided-demo-exit" });
    expect(state.guidedDemoActive).toBe(false);
    expect(state.stage).toBe("idle");
    expect(state.started).toBe(false);
  });

  it("creates work order during maintenance stage", () => {
    let state = simulationReducer(createInitialSimulationState(), { type: "start-guided-demo" });
    // Advance to stage 5 (maintenance)
    for (let i = 0; i < 5; i++) {
      state = simulationReducer(state, { type: "guided-demo-next" });
    }
    expect(state.stage).toBe("guided-maintenance");
    expect(state.workOrders.length).toBeGreaterThan(0);
  });

  it("closes work order and verifies recovery in recovery stage", () => {
    let state = simulationReducer(createInitialSimulationState(), { type: "start-guided-demo" });
    // Advance to last stage (recovery)
    for (let i = 0; i < 6; i++) {
      state = simulationReducer(state, { type: "guided-demo-next" });
    }
    expect(state.stage).toBe("guided-recovery");
    expect(state.recoveryStatus).toBe("met");
    // Work orders should be closed
    const openOrders = state.workOrders.filter(
      (w) => w.status !== "verified_closed" && w.status !== "rejected",
    );
    expect(openOrders).toHaveLength(0);
  });

  it("preserves historical events through all stages", () => {
    let state = simulationReducer(createInitialSimulationState(), { type: "start-guided-demo" });
    const initialEventCount = state.events.length;
    for (let i = 0; i < 6; i++) {
      state = simulationReducer(state, { type: "guided-demo-next" });
    }
    // Events should accumulate, not reset
    expect(state.events.length).toBeGreaterThan(initialEventCount);
  });

  it("simulationStageLabel handles guided demo stages", () => {
    expect(simulationStageLabel("guided-normal")).toContain("Normal");
    expect(simulationStageLabel("guided-deterioration")).toContain("deterioration");
    expect(simulationStageLabel("guided-diagnosis")).toContain("diagnosis");
    expect(simulationStageLabel("guided-cascade")).toContain("Cascading");
    expect(simulationStageLabel("guided-impact")).toContain("impact");
    expect(simulationStageLabel("guided-maintenance")).toContain("Maintenance");
    expect(simulationStageLabel("guided-recovery")).toContain("Recovery");
  });
});

describe("Phase 3: Spotlight Tour Guide — Stage Target Mapping", () => {
  it("every stage has a scrollTargetId", () => {
    GUIDED_DEMO_STAGES.forEach((stage) => {
      expect(stage.scrollTargetId).toBeTruthy();
      expect(stage.scrollTargetId).toMatch(/^tour-/);
    });
  });

  it("every stage has a calloutTitle", () => {
    GUIDED_DEMO_STAGES.forEach((stage) => {
      expect(stage.calloutTitle).toBeTruthy();
      expect(stage.calloutTitle.length).toBeGreaterThan(5);
    });
  });

  it("stage 0 (Normal Operation) targets the health gauge", () => {
    expect(GUIDED_DEMO_STAGES[0].scrollTargetId).toBe("tour-health-gauge");
  });

  it("stage 1 (Early Deterioration) targets the vibration tile", () => {
    expect(GUIDED_DEMO_STAGES[1].scrollTargetId).toBe("tour-vibration-tile");
  });

  it("stage 2 (AI Diagnosis) targets the detection engine", () => {
    expect(GUIDED_DEMO_STAGES[2].scrollTargetId).toBe("tour-detection-engine");
  });

  it("stage 3 (Cascading Failure) targets the digital twin link", () => {
    expect(GUIDED_DEMO_STAGES[3].scrollTargetId).toBe("tour-link-digital-twin");
  });

  it("stage 4 (Operational Impact) targets the impact analysis link", () => {
    expect(GUIDED_DEMO_STAGES[4].scrollTargetId).toBe("tour-link-impact");
  });

  it("stage 5 (Maintenance Intervention) targets the maintenance link", () => {
    expect(GUIDED_DEMO_STAGES[5].scrollTargetId).toBe("tour-link-maintenance");
  });

  it("stage 6 (Recovery) targets the health gauge again", () => {
    expect(GUIDED_DEMO_STAGES[6].scrollTargetId).toBe("tour-health-gauge");
  });

  it("all scrollTargetId values are unique except stages 0 and 6 which share health gauge", () => {
    const targetIds = GUIDED_DEMO_STAGES.map((s) => s.scrollTargetId);
    const uniqueIds = new Set(targetIds);
    // 7 stages, 6 unique targets (stages 0 and 6 share tour-health-gauge)
    expect(uniqueIds.size).toBe(6);
  });
});

describe("Phase 3: Network Simulation in Reducer", () => {
  beforeEach(() => {
    resetNetworkProvider();
  });

  it("initializes with normal network condition", () => {
    const state = createInitialSimulationState();
    expect(state.networkCondition).toBe("normal");
    expect(state.networkMetrics).toBeNull(); // Not yet computed
  });

  it("updates network condition on set-network-condition", () => {
    const state = createInitialSimulationState();
    const result = simulationReducer(state, { type: "set-network-condition", condition: "high-latency" });
    expect(result.networkCondition).toBe("high-latency");
    expect(result.networkMetrics).not.toBeNull();
    expect(result.networkMetrics!.latencyMs).toBeGreaterThan(100);
  });

  it("sets connectivity to disconnected on network-interruption", () => {
    const state = createInitialSimulationState();
    const result = simulationReducer(state, { type: "set-network-condition", condition: "network-interruption" });
    expect(result.connectivity).toBe("disconnected");
  });

  it("sets connectivity to disconnected on sensor-disconnect", () => {
    const state = createInitialSimulationState();
    const result = simulationReducer(state, { type: "set-network-condition", condition: "sensor-disconnect" });
    expect(result.connectivity).toBe("disconnected");
  });

  it("computes data quality when network condition changes", () => {
    const state = createInitialSimulationState();
    const result = simulationReducer(state, { type: "set-network-condition", condition: "packet-loss" });
    expect(result.dataQuality).not.toBeNull();
    expect(result.dataQuality!.score).toBeLessThanOrEqual(70);
  });

  it("computes fault classification when network condition changes", () => {
    const state = createInitialSimulationState();
    const result = simulationReducer(state, { type: "set-network-condition", condition: "network-interruption" });
    expect(result.faultClassification).not.toBeNull();
    expect(result.faultClassification!.category).toBe("network");
  });

  it("resets network condition on reset", () => {
    const state = simulationReducer(createInitialSimulationState(), { type: "set-network-condition", condition: "high-latency" });
    const result = simulationReducer(state, { type: "reset" });
    expect(result.networkCondition).toBe("normal");
  });

  it("adds events when network condition changes", () => {
    const state = createInitialSimulationState();
    const initialEventCount = state.events.length;
    const result = simulationReducer(state, { type: "set-network-condition", condition: "network-interruption" });
    expect(result.events.length).toBeGreaterThan(initialEventCount);
  });
});

describe("Phase 3: Telemetry Buffering During Network Interruption", () => {
  beforeEach(() => {
    resetNetworkProvider();
  });

  it("buffers readings during network interruption instead of adding to main readings", () => {
    let state = simulationReducer(createInitialSimulationState(), { type: "select-scenario", scenario: "deterioration" });
    state = simulationReducer(state, { type: "start" });
    const initialReadingCount = state.readings.length;

    // Interrupt network
    state = simulationReducer(state, { type: "set-network-condition", condition: "network-interruption" });

    // Data tick during interruption should buffer, not append
    state = simulationReducer(state, { type: "data-tick" });
    expect(state.readings.length).toBe(initialReadingCount); // No new readings added
  });

  it("reconciles buffered readings on recovery", () => {
    let state = simulationReducer(createInitialSimulationState(), { type: "select-scenario", scenario: "deterioration" });
    state = simulationReducer(state, { type: "start" });
    const initialReadingCount = state.readings.length;

    // Interrupt and buffer a few readings
    state = simulationReducer(state, { type: "set-network-condition", condition: "network-interruption" });
    state = simulationReducer(state, { type: "data-tick" });
    state = simulationReducer(state, { type: "data-tick" });

    // Recover
    state = simulationReducer(state, { type: "set-network-condition", condition: "recovering" });
    state = simulationReducer(state, { type: "data-tick" });

    // Readings should now include the reconciled buffered readings
    expect(state.readings.length).toBeGreaterThan(initialReadingCount);
    expect(state.networkCondition).toBe("normal");
    expect(state.connectivity).toBe("connected");
  });
});

describe("Phase 3: Initial State Includes New Fields", () => {
  it("initializes all Phase 3 fields", () => {
    const state = createInitialSimulationState();
    expect(state.networkCondition).toBe("normal");
    expect(state.networkMetrics).toBeNull();
    expect(state.dataQuality).toBeNull();
    expect(state.faultClassification).toBeNull();
    expect(state.guidedDemoActive).toBe(false);
    expect(state.guidedDemoStage).toBe(0);
    expect(state.guidedDemoPaused).toBe(false);
    expect(state.guidedDemoSpeed).toBe(1);
  });
});
