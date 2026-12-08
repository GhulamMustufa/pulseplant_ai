import { describe, expect, it } from "vitest";
import {
  deduplicateAlertCodes,
  isRecurringDeterioration,
  prioritizeMaintenance,
  recommendedMaintenanceWindow,
  verifyRecovery,
} from "../maintenance";
import { baseReading, generateScenarioReadings } from "../scenarios";

describe("maintenance and recovery", () => {
  it("prioritizes deterioration work", () => {
    expect(prioritizeMaintenance("PUMP_DETERIORATION")).toBe("high");
  });

  it("provides an off-peak window for high priority work", () => {
    expect(recommendedMaintenanceWindow("high")).toContain("off");
  });

  it("verifies recovery only after readings meet thresholds", () => {
    const readings = generateScenarioReadings("recovery");
    expect(verifyRecovery(readings[0], readings[2])).toBe("met");
  });

  it("keeps partial recovery pending", () => {
    expect(
      verifyRecovery(
        baseReading({ temperatureC: 39.2, vibrationMmS: 3.4, powerKw: 20.6 }),
        baseReading({ temperatureC: 38.8, vibrationMmS: 3.0, powerKw: 20.1 }),
      ),
    ).toBe("pending");
  });

  it("does not classify repair with unchanged readings as recovered", () => {
    const before = baseReading({ temperatureC: 39.2, vibrationMmS: 3.4, powerKw: 20.6 });
    expect(verifyRecovery(before, before)).toBe("not_met");
  });

  it("deduplicates repeated alert codes", () => {
    expect(deduplicateAlertCodes([], "PUMP_DETERIORATION", true)).toEqual(["PUMP_DETERIORATION"]);
    expect(deduplicateAlertCodes(["PUMP_DETERIORATION"], "PUMP_DETERIORATION", true)).toEqual(["PUMP_DETERIORATION"]);
  });

  it("detects recurring deterioration after closure", () => {
    expect(isRecurringDeterioration(true, "PUMP_DETERIORATION")).toBe(true);
  });
});
