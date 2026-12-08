import { describe, expect, it } from "vitest";
import { baseReading } from "../scenarios";
import { detectFlatline, validateTelemetryFreshness } from "../telemetry";

describe("sensor telemetry quality", () => {
  it("detects stale timestamps", () => {
    const reading = baseReading({ timestamp: "2026-12-08T06:00:00Z" });
    expect(validateTelemetryFreshness(reading, Date.parse("2026-12-08T06:32:18Z"))).toBe("stale");
  });

  it("detects marked repeated sensor values as flatline", () => {
    const quality = { temperature: "flatline" as const, vibration: "normal" as const, power: "normal" as const };
    const readings = [
      baseReading({ temperatureC: 38, sensorQuality: quality }),
      baseReading({ temperatureC: 38, sensorQuality: quality }),
      baseReading({ temperatureC: 38, sensorQuality: quality }),
    ];
    expect(detectFlatline(readings)).toContain("Temperature");
  });
});
