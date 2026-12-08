import { describe, expect, it } from "vitest";
import { detectPumpCondition } from "../detection";
import { generateScenarioReadings } from "../scenarios";

describe("deterministic pump detection", () => {
  const now = Date.parse("2026-12-08T06:32:18Z");

  it("detects healthy operation", () => {
    const result = detectPumpCondition(generateScenarioReadings("healthy"), now);
    expect(result.healthStatus).toBe("healthy");
    expect(result.code).toBe("HEALTHY");
  });

  it("recognizes heatwave load without a deterioration alert", () => {
    const result = detectPumpCondition(generateScenarioReadings("heatwave"), now);
    expect(result.code).toBe("HEATWAVE_LOAD");
    expect(result.healthStatus).toBe("healthy");
  });

  it("suppresses immediate startup spike alerts", () => {
    const result = detectPumpCondition(generateScenarioReadings("startup-spike"), now);
    expect(result.code).toBe("STARTUP_TRANSIENT");
  });

  it("detects sustained deterioration", () => {
    const result = detectPumpCondition(generateScenarioReadings("deterioration"), now);
    expect(result.code).toBe("PUMP_DETERIORATION");
    expect(result.severity).toBe("warning");
  });

  it("detects sensor disconnection rather than healthy equipment", () => {
    const result = detectPumpCondition(generateScenarioReadings("sensor-disconnection"), now);
    expect(result.code).toBe("DATA_QUALITY");
    expect(result.healthStatus).toBe("unknown");
  });

  it("never marks the pump healthy when a required reading is null", () => {
    const readings = generateScenarioReadings("healthy");
    readings[1] = { ...readings[1], vibrationMmS: null };
    const result = detectPumpCondition(readings, now);
    expect(result.code).toBe("DATA_QUALITY");
    expect(result.healthStatus).toBe("unknown");
  });

  it("detects a power interruption", () => {
    const result = detectPumpCondition(generateScenarioReadings("power-interruption"), now);
    expect(result.code).toBe("POWER_EVENT");
  });

  it("marks internet disconnection as unknown rather than healthy", () => {
    const result = detectPumpCondition(generateScenarioReadings("internet-disconnection"), now);
    expect(result.code).toBe("INTERNET_DISCONNECTION");
    expect(result.healthStatus).toBe("unknown");
  });

  it("rejects invalid sensor values", () => {
    const result = detectPumpCondition(generateScenarioReadings("invalid-values"), now);
    expect(result.code).toBe("INVALID_SENSOR_VALUES");
  });

  it("does not predict without sufficient history", () => {
    const result = detectPumpCondition(generateScenarioReadings("insufficient-history"), now);
    expect(result.code).toBe("INSUFFICIENT_HISTORY");
  });
});
