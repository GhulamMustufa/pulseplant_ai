import { describe, it, expect, beforeEach } from "vitest";
import {
  SimulatedNetworkTelemetryProvider,
  BufferedTelemetryStore,
  classifyFault,
  NETWORK_CONDITION_LABELS,
  getNetworkProvider,
  getBufferStore,
  resetNetworkProvider,
} from "../network";
import { TelemetryReading, DetectionFinding } from "../domain";
import { baseReading } from "../scenarios";

function makeReading(overrides: Partial<TelemetryReading> = {}): TelemetryReading {
  return baseReading(overrides);
}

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

describe("SimulatedNetworkTelemetryProvider", () => {
  let provider: SimulatedNetworkTelemetryProvider;

  beforeEach(() => {
    provider = new SimulatedNetworkTelemetryProvider("2024-01-01T00:00:00.000Z");
  });

  it("starts in normal condition with low latency and zero packet loss", () => {
    const metrics = provider.getMetrics();
    expect(metrics.latencyMs).toBe(12);
    expect(metrics.packetLossPercent).toBe(0);
    expect(metrics.status).toBe("connected");
    expect(metrics.source).toBe("simulated");
    expect(metrics.sensorAvailability).toBe(5);
  });

  it("elevates latency when condition is high-latency", () => {
    provider.setCondition("high-latency");
    const metrics = provider.getMetrics();
    expect(metrics.latencyMs).toBeGreaterThan(100);
    expect(metrics.status).toBe("degraded");
  });

  it("shows packet loss when condition is packet-loss", () => {
    provider.setCondition("packet-loss");
    const metrics = provider.getMetrics();
    expect(metrics.packetLossPercent).toBeGreaterThan(5);
    expect(metrics.status).toBe("degraded");
  });

  it("reduces sensor availability on sensor-disconnect", () => {
    provider.setCondition("sensor-disconnect");
    const metrics = provider.getMetrics();
    expect(metrics.sensorAvailability).toBeLessThan(5);
    expect(metrics.status).toBe("degraded");
  });

  it("disconnects completely on network-interruption", () => {
    provider.setCondition("network-interruption");
    const metrics = provider.getMetrics();
    expect(metrics.status).toBe("disconnected");
    expect(metrics.packetLossPercent).toBe(100);
    expect(metrics.sensorAvailability).toBe(0);
    expect(metrics.isBuffering).toBe(true);
  });

  it("shows recovery status when recovering", () => {
    provider.setCondition("network-interruption");
    provider.setCondition("recovering");
    const metrics = provider.getMetrics();
    expect(metrics.status).toBe("recovering");
    expect(metrics.recoveryStatus).toBe("recovering");
  });

  it("always labels metrics as simulated", () => {
    provider.setCondition("high-latency");
    const metrics = provider.getMetrics();
    expect(metrics.source).toBe("simulated");
  });

  it("tracks buffered readings during interruption", () => {
    provider.setCondition("network-interruption");
    provider.getMetrics(); // First tick — buffers 1
    provider.getMetrics(); // Second tick — buffers 2
    const metrics = provider.getMetrics(); // Third tick — buffers 3
    expect(metrics.bufferedReadingsCount).toBe(3);
  });
});

describe("Data Quality Assessment", () => {
  let provider: SimulatedNetworkTelemetryProvider;

  beforeEach(() => {
    provider = new SimulatedNetworkTelemetryProvider("2024-01-01T00:00:00.000Z");
  });

  it("returns high quality score when data is fresh and complete", () => {
    const reading = makeReading();
    const readings = [makeReading(), makeReading(), makeReading()];
    const now = Date.parse(reading.timestamp) + 60_000;
    const quality = provider.assessDataQuality(reading, readings, now);
    expect(quality.score).toBe(100);
    expect(quality.sufficientForPrediction).toBe(true);
    expect(quality.isStale).toBe(false);
  });

  it("returns low quality score when reading is stale", () => {
    const oldTime = new Date(Date.now() - 600_000).toISOString(); // 10 minutes ago
    const reading = makeReading({ timestamp: oldTime });
    const readings = [makeReading({ timestamp: oldTime }), makeReading({ timestamp: oldTime }), reading];
    const quality = provider.assessDataQuality(reading, readings, Date.now());
    expect(quality.isStale).toBe(true);
    expect(quality.score).toBeLessThan(50);
    expect(quality.sufficientForPrediction).toBe(false);
  });

  it("returns insufficient quality when fewer than 3 readings", () => {
    const reading = makeReading();
    const readings = [reading];
    const quality = provider.assessDataQuality(reading, readings, Date.now());
    expect(quality.score).toBeLessThanOrEqual(60);
    expect(quality.sufficientForPrediction).toBe(false);
  });

  it("penalizes score on high-latency condition", () => {
    provider.setCondition("high-latency");
    const reading = makeReading();
    const readings = [makeReading(), makeReading(), makeReading()];
    const quality = provider.assessDataQuality(reading, readings, Date.now());
    expect(quality.score).toBeLessThanOrEqual(80);
  });

  it("penalizes score on packet-loss condition", () => {
    provider.setCondition("packet-loss");
    const reading = makeReading();
    const readings = [makeReading(), makeReading(), makeReading()];
    const quality = provider.assessDataQuality(reading, readings, Date.now());
    expect(quality.score).toBeLessThanOrEqual(70);
  });

  it("returns zero score when disconnected", () => {
    provider.setCondition("network-interruption");
    const reading = makeReading({ linkMode: "disconnected" });
    const readings = [makeReading(), makeReading(), makeReading()];
    const quality = provider.assessDataQuality(reading, readings, Date.now());
    expect(quality.score).toBe(0);
    expect(quality.sufficientForPrediction).toBe(false);
  });
});

describe("Fault Classification — Mechanical vs Sensor vs Network vs Insufficient Data", () => {
  it("classifies pump deterioration as mechanical fault", () => {
    const reading = makeReading();
    const readings = [makeReading(), makeReading(), makeReading()];
    const provider = new SimulatedNetworkTelemetryProvider();
    const now = Date.parse(reading.timestamp) + 60_000;
    const quality = provider.assessDataQuality(reading, readings, now);
    const classification = classifyFault("PUMP_DETERIORATION", reading, "normal", quality);

    expect(classification.category).toBe("mechanical");
    expect(classification.assessmentLimited).toBe(false);
    expect(classification.label).toContain("Mechanical");
  });

  it("classifies network interruption as network problem, NOT mechanical", () => {
    const reading = makeReading({ linkMode: "disconnected" });
    const readings = [makeReading(), makeReading(), makeReading()];
    const provider = new SimulatedNetworkTelemetryProvider();
    provider.setCondition("network-interruption");
    const now2 = Date.parse(reading.timestamp) + 60_000;
    const quality = provider.assessDataQuality(reading, readings, now2);
    const classification = classifyFault("PUMP_DETERIORATION", reading, "network-interruption", quality);

    expect(classification.category).toBe("network");
    expect(classification.label).toContain("Network");
    expect(classification.assessmentLimited).toBe(true);
    // Critical: must NOT be classified as mechanical
    expect(classification.category).not.toBe("mechanical");
  });

  it("classifies sensor disconnect as network problem when link is disconnected", () => {
    const reading = makeReading({ linkMode: "disconnected" });
    const readings = [makeReading(), makeReading(), makeReading()];
    const provider = new SimulatedNetworkTelemetryProvider();
    provider.setCondition("sensor-disconnect");
    const now3 = Date.parse(reading.timestamp) + 60_000;
    const quality = provider.assessDataQuality(reading, readings, now3);
    const classification = classifyFault("NO_TELEMETRY", reading, "sensor-disconnect", quality);

    expect(classification.category).toBe("network");
    expect(classification.assessmentLimited).toBe(true);
  });

  it("classifies invalid sensor values as sensor malfunction, NOT mechanical", () => {
    const reading = makeReading();
    const readings = [makeReading(), makeReading(), makeReading()];
    const provider = new SimulatedNetworkTelemetryProvider();
    const now4 = Date.parse(reading.timestamp) + 60_000;
    const quality = provider.assessDataQuality(reading, readings, now4);
    const classification = classifyFault("INVALID_SENSOR_VALUES", reading, "normal", quality);

    expect(classification.category).toBe("sensor");
    expect(classification.label).toContain("Sensor");
    expect(classification.assessmentLimited).toBe(true);
    expect(classification.category).not.toBe("mechanical");
  });

  it("classifies stale data as insufficient-data", () => {
    const oldTime = new Date(Date.now() - 600_000).toISOString();
    const reading = makeReading({ timestamp: oldTime });
    const readings = [makeReading({ timestamp: oldTime }), makeReading({ timestamp: oldTime }), reading];
    const provider = new SimulatedNetworkTelemetryProvider();
    const quality = provider.assessDataQuality(reading, readings, Date.now());
    const classification = classifyFault("HEALTHY", reading, "normal", quality);

    expect(classification.category).toBe("insufficient-data");
    expect(classification.assessmentLimited).toBe(true);
  });

  it("classifies healthy state with good data as no fault", () => {
    const reading = makeReading();
    const readings = [makeReading(), makeReading(), makeReading()];
    const provider = new SimulatedNetworkTelemetryProvider();
    const now5 = Date.parse(reading.timestamp) + 60_000;
    const quality = provider.assessDataQuality(reading, readings, now5);
    const classification = classifyFault("HEALTHY", reading, "normal", quality);

    expect(classification.category).toBe("none");
    expect(classification.assessmentLimited).toBe(false);
  });

  it("classifies power event as mechanical fault", () => {
    const reading = makeReading();
    const readings = [makeReading(), makeReading(), makeReading()];
    const provider = new SimulatedNetworkTelemetryProvider();
    const now6 = Date.parse(reading.timestamp) + 60_000;
    const quality = provider.assessDataQuality(reading, readings, now6);
    const classification = classifyFault("POWER_EVENT", reading, "normal", quality);

    expect(classification.category).toBe("mechanical");
  });

  it("classifies heatwave load as mechanical fault", () => {
    const reading = makeReading();
    const readings = [makeReading(), makeReading(), makeReading()];
    const provider = new SimulatedNetworkTelemetryProvider();
    const now7 = Date.parse(reading.timestamp) + 60_000;
    const quality = provider.assessDataQuality(reading, readings, now7);
    const classification = classifyFault("HEATWAVE_LOAD", reading, "normal", quality);

    expect(classification.category).toBe("mechanical");
  });
});

describe("Buffered Telemetry Store", () => {
  let store: BufferedTelemetryStore;

  beforeEach(() => {
    store = new BufferedTelemetryStore();
  });

  it("starts empty", () => {
    expect(store.isEmpty).toBe(true);
    expect(store.count).toBe(0);
  });

  it("stores buffered readings", () => {
    const r1 = makeReading({ timestamp: "2024-01-01T00:01:00.000Z" });
    const r2 = makeReading({ timestamp: "2024-01-01T00:02:00.000Z" });
    store.add(r1);
    store.add(r2);
    expect(store.count).toBe(2);
    expect(store.isEmpty).toBe(false);
  });

  it("reconciles buffered readings with existing readings chronologically", () => {
    const existing = [
      makeReading({ timestamp: "2024-01-01T00:00:00.000Z" }),
      makeReading({ timestamp: "2024-01-01T00:05:00.000Z" }),
    ];
    store.add(makeReading({ timestamp: "2024-01-01T00:02:00.000Z" }));
    store.add(makeReading({ timestamp: "2024-01-01T00:03:00.000Z" }));

    const { merged, reconciledCount } = store.reconcile(existing);
    expect(reconciledCount).toBe(2);
    expect(merged).toHaveLength(4);
    // Should be sorted chronologically
    expect(merged[0].timestamp).toBe("2024-01-01T00:00:00.000Z");
    expect(merged[1].timestamp).toBe("2024-01-01T00:02:00.000Z");
    expect(merged[2].timestamp).toBe("2024-01-01T00:03:00.000Z");
    expect(merged[3].timestamp).toBe("2024-01-01T00:05:00.000Z");
  });

  it("deduplicates readings by timestamp", () => {
    const ts = "2024-01-01T00:02:00.000Z";
    const existing = [makeReading({ timestamp: "2024-01-01T00:00:00.000Z" })];
    store.add(makeReading({ timestamp: ts, temperatureC: 38.5 }));
    store.add(makeReading({ timestamp: ts, temperatureC: 39.0 })); // duplicate timestamp

    const { merged } = store.reconcile(existing);
    // Should keep only one reading for the duplicate timestamp
    const duplicates = merged.filter((r) => r.timestamp === ts);
    expect(duplicates).toHaveLength(1);
    // Should keep the last occurrence
    expect(duplicates[0].temperatureC).toBe(39.0);
  });

  it("clears buffer after reconciliation", () => {
    store.add(makeReading({ timestamp: "2024-01-01T00:02:00.000Z" }));
    store.reconcile([]);
    expect(store.isEmpty).toBe(true);
  });

  it("returns empty reconciliation when buffer is empty", () => {
    const existing = [makeReading({ timestamp: "2024-01-01T00:00:00.000Z" })];
    const { merged, reconciledCount } = store.reconcile(existing);
    expect(reconciledCount).toBe(0);
    expect(merged).toEqual(existing);
  });
});

describe("Network Condition Labels", () => {
  it("has labels for all conditions", () => {
    expect(NETWORK_CONDITION_LABELS.normal).toBeDefined();
    expect(NETWORK_CONDITION_LABELS["high-latency"]).toBeDefined();
    expect(NETWORK_CONDITION_LABELS["packet-loss"]).toBeDefined();
    expect(NETWORK_CONDITION_LABELS["sensor-disconnect"]).toBeDefined();
    expect(NETWORK_CONDITION_LABELS["network-interruption"]).toBeDefined();
    expect(NETWORK_CONDITION_LABELS.recovering).toBeDefined();
  });
});

describe("Singleton Provider", () => {
  beforeEach(() => {
    resetNetworkProvider();
  });

  it("returns the same provider instance", () => {
    const p1 = getNetworkProvider();
    const p2 = getNetworkProvider();
    expect(p1).toBe(p2);
  });

  it("returns the same buffer store instance", () => {
    const s1 = getBufferStore();
    const s2 = getBufferStore();
    expect(s1).toBe(s2);
  });

  it("creates a new provider after reset", () => {
    const p1 = getNetworkProvider();
    resetNetworkProvider();
    const p2 = getNetworkProvider();
    expect(p1).not.toBe(p2);
  });
});
