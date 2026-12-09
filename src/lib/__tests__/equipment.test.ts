import { describe, it, expect } from "vitest";
import {
  createInitialEquipmentGraph,
  getDownstream,
  getUpstream,
  getAffectedEquipment,
  getPropagationDepths,
  getPropagationPath,
  getEquipmentById,
  getPrimaryEquipment,
  propagateCascade,
  EQUIPMENT_CONFIG,
  DEPENDENCY_CONFIG,
} from "../equipment";
import { DetectionFinding, TelemetryReading } from "../domain";
import { baseReading } from "../scenarios";

function makeFinding(overrides: Partial<DetectionFinding> = {}): DetectionFinding {
  return {
    code: "HEALTHY",
    severity: "info",
    title: "Stable healthy operation",
    evidence: [],
    likelyCause: "No issues",
    alternatives: [],
    healthStatus: "healthy",
    healthScore: 94,
    uncertainty: "low",
    recommendedAction: "Continue monitoring.",
    humanReviewRequired: true,
    ...overrides,
  };
}

function makeReading(overrides: Partial<TelemetryReading> = {}): TelemetryReading {
  return baseReading(overrides);
}

describe("Equipment Dependency Model", () => {
  it("creates a graph with all configured equipment", () => {
    const graph = createInitialEquipmentGraph();
    expect(graph.nodes).toHaveLength(5);
    expect(graph.dependencies).toHaveLength(DEPENDENCY_CONFIG.length);
  });

  it("includes the primary pump as a configured asset", () => {
    const graph = createInitialEquipmentGraph();
    const primary = getPrimaryEquipment(graph);
    expect(primary.isPrimaryAsset).toBe(true);
    expect(primary.id).toBe("CHW-P-02");
  });

  it("has all 5 equipment types: pump, chiller, heat exchanger, cooling loop, control panel", () => {
    const graph = createInitialEquipmentGraph();
    const types = graph.nodes.map((n) => n.type);
    expect(types).toContain("pump");
    expect(types).toContain("chiller");
    expect(types).toContain("heat-exchanger");
    expect(types).toContain("cooling-loop");
    expect(types).toContain("control-panel");
  });
});

describe("Equipment Dependency Traversal", () => {
  it("returns downstream dependencies for the pump", () => {
    const graph = createInitialEquipmentGraph();
    const downstream = getDownstream(graph, "CHW-P-02");
    expect(downstream).toHaveLength(1);
    expect(downstream[0].toId).toBe("CHL-01");
    expect(downstream[0].connectionType).toBe("fluid");
  });

  it("returns upstream dependencies for the chiller", () => {
    const graph = createInitialEquipmentGraph();
    const upstream = getUpstream(graph, "CHL-01");
    expect(upstream).toHaveLength(2);
    const fromIds = upstream.map((d) => d.fromId);
    expect(fromIds).toContain("CHW-P-02");
    expect(fromIds).toContain("ECP-01");
  });

  it("identifies all transitively affected equipment from the pump", () => {
    const graph = createInitialEquipmentGraph();
    const affected = getAffectedEquipment(graph, "CHW-P-02");
    expect(affected).toContain("CHL-01");
    expect(affected).toContain("HEX-01");
    expect(affected).toContain("CDL-01");
    // Control panel is not downstream of the pump
    expect(affected).not.toContain("ECP-01");
    // Pump itself is not in the affected set
    expect(affected).not.toContain("CHW-P-02");
  });

  it("computes correct propagation depths from the pump", () => {
    const graph = createInitialEquipmentGraph();
    const depths = getPropagationDepths(graph, "CHW-P-02");
    expect(depths.get("CHW-P-02")).toBe(0);
    expect(depths.get("CHL-01")).toBe(1);
    expect(depths.get("HEX-01")).toBe(2);
    expect(depths.get("CDL-01")).toBe(3);
  });

  it("computes the propagation path from pump to distribution loop", () => {
    const graph = createInitialEquipmentGraph();
    const path = getPropagationPath(graph, "CHW-P-02", "CDL-01");
    expect(path).toEqual(["CHW-P-02", "CHL-01", "HEX-01", "CDL-01"]);
  });

  it("returns the equipment by ID", () => {
    const graph = createInitialEquipmentGraph();
    const chiller = getEquipmentById(graph, "CHL-01");
    expect(chiller).toBeDefined();
    expect(chiller?.name).toBe("Chiller Unit A1");
  });
});

describe("Cascade Propagation", () => {
  it("resets all equipment to healthy when pump finding is healthy", () => {
    const graph = createInitialEquipmentGraph();
    const finding = makeFinding({ healthStatus: "healthy", healthScore: 94 });
    const reading = makeReading();
    const result = propagateCascade(graph, finding, reading);

    const pump = getEquipmentById(result, "CHW-P-02")!;
    expect(pump.metrics.healthScore).toBe(94);
    expect(pump.isRootCause).toBe(false);

    // Downstream equipment should be healthy
    const chiller = getEquipmentById(result, "CHL-01")!;
    expect(chiller.metrics.healthStatus).toBe("healthy");
    expect(chiller.isAffected).toBeFalsy();
  });

  it("marks the pump as root cause when a warning is detected", () => {
    const graph = createInitialEquipmentGraph();
    const finding = makeFinding({
      code: "PUMP_DETERIORATION",
      healthStatus: "warning",
      healthScore: 78,
      title: "Readings show possible pump wear",
    });
    const reading = makeReading({ vibrationMmS: 3.4, powerKw: 20.6, temperatureC: 39.2 });
    const result = propagateCascade(graph, finding, reading);

    const pump = getEquipmentById(result, "CHW-P-02")!;
    expect(pump.isRootCause).toBe(true);
    expect(pump.status).toBe("warning");
    expect(pump.metrics.healthScore).toBe(78);
  });

  it("propagates impact to downstream equipment when pump deteriorates", () => {
    const graph = createInitialEquipmentGraph();
    const finding = makeFinding({
      code: "PUMP_DETERIORATION",
      healthStatus: "warning",
      healthScore: 60,
      title: "Readings show possible pump wear",
    });
    const reading = makeReading({ vibrationMmS: 3.6, powerKw: 20.8, temperatureC: 39.4 });
    const result = propagateCascade(graph, finding, reading);

    const chiller = getEquipmentById(result, "CHL-01")!;
    expect(chiller.isAffected).toBe(true);
    expect(chiller.propagationDepth).toBe(1);
    expect(chiller.metrics.healthScore).toBeLessThan(91); // Started at 91, should decrease
    expect(chiller.metrics.healthStatus).not.toBe("healthy");
  });

  it("attenuates impact by propagation depth", () => {
    const graph = createInitialEquipmentGraph();
    const finding = makeFinding({
      code: "PUMP_DETERIORATION",
      healthStatus: "warning",
      healthScore: 50,
      title: "Severe deterioration",
    });
    const reading = makeReading({ vibrationMmS: 4.0, powerKw: 22.0, temperatureC: 40.0 });
    const result = propagateCascade(graph, finding, reading);

    const chiller = getEquipmentById(result, "CHL-01")!; // depth 1
    const heatExchanger = getEquipmentById(result, "HEX-01")!; // depth 2
    const coolingLoop = getEquipmentById(result, "CDL-01")!; // depth 3

    // Chiller should be more affected than heat exchanger
    const chillerDeficit = 91 - chiller.metrics.healthScore;
    const hexDeficit = 93 - heatExchanger.metrics.healthScore;
    const loopDeficit = 90 - coolingLoop.metrics.healthScore;

    expect(chillerDeficit).toBeGreaterThan(hexDeficit);
    expect(hexDeficit).toBeGreaterThan(loopDeficit);
  });

  it("does not affect equipment not downstream of the pump", () => {
    const graph = createInitialEquipmentGraph();
    const finding = makeFinding({
      code: "PUMP_DETERIORATION",
      healthStatus: "warning",
      healthScore: 60,
      title: "Deterioration",
    });
    const reading = makeReading({ vibrationMmS: 3.4, powerKw: 20.6, temperatureC: 39.2 });
    const result = propagateCascade(graph, finding, reading);

    // Control panel is upstream of the pump, not downstream
    const panel = getEquipmentById(result, "ECP-01")!;
    expect(panel.isAffected).toBeFalsy();
    expect(panel.metrics.healthScore).toBe(96); // Unchanged
  });

  it("updates pump sensor readings from actual telemetry", () => {
    const graph = createInitialEquipmentGraph();
    const finding = makeFinding({ healthStatus: "healthy", healthScore: 94 });
    const reading = makeReading({
      temperatureC: 38.5,
      vibrationMmS: 2.8,
      powerKw: 19.2,
    });
    const result = propagateCascade(graph, finding, reading);

    const pump = getEquipmentById(result, "CHW-P-02")!;
    expect(pump.metrics.temperatureC).toBe(38.5);
    expect(pump.metrics.vibrationMmS).toBe(2.8);
    expect(pump.metrics.powerKw).toBe(19.2);
  });

  it("recovers downstream equipment when pump returns to healthy", () => {
    const graph = createInitialEquipmentGraph();

    // First, propagate a fault
    const faultFinding = makeFinding({
      code: "PUMP_DETERIORATION",
      healthStatus: "warning",
      healthScore: 60,
      title: "Deterioration",
    });
    const faultReading = makeReading({ vibrationMmS: 3.6, powerKw: 20.8, temperatureC: 39.4 });
    const faultedGraph = propagateCascade(graph, faultFinding, faultReading);

    const chillerAfterFault = getEquipmentById(faultedGraph, "CHL-01")!;
    expect(chillerAfterFault.isAffected).toBe(true);

    // Now recover
    const healthyFinding = makeFinding({ healthStatus: "healthy", healthScore: 94 });
    const healthyReading = makeReading({ vibrationMmS: 2.5, powerKw: 18.9, temperatureC: 38.3 });
    const recoveredGraph = propagateCascade(faultedGraph, healthyFinding, healthyReading);

    const chillerAfterRecovery = getEquipmentById(recoveredGraph, "CHL-01")!;
    expect(chillerAfterRecovery.isAffected).toBe(false);
    expect(chillerAfterRecovery.metrics.healthStatus).toBe("healthy");
    expect(chillerAfterRecovery.metrics.healthScore).toBe(91); // Back to baseline
  });

  it("adds anomaly descriptions to affected equipment", () => {
    const graph = createInitialEquipmentGraph();
    const finding = makeFinding({
      code: "PUMP_DETERIORATION",
      healthStatus: "warning",
      healthScore: 50,
      title: "Severe deterioration",
    });
    const reading = makeReading({ vibrationMmS: 4.0, powerKw: 22.0, temperatureC: 40.0 });
    const result = propagateCascade(graph, finding, reading);

    const chiller = getEquipmentById(result, "CHL-01")!;
    expect(chiller.anomalies).toBeDefined();
    expect(chiller.anomalies!.length).toBeGreaterThan(0);
    expect(chiller.anomalies![0]).toContain("depth");
  });
});
