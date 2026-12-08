import { TelemetryReading } from "./domain";

export type ScenarioId =
  | "healthy"
  | "heatwave"
  | "startup-spike"
  | "deterioration"
  | "sensor-disconnection"
  | "power-interruption"
  | "recovery"
  | "internet-disconnection"
  | "invalid-values"
  | "insufficient-history";

export function baseReading(overrides: Partial<TelemetryReading> = {}): TelemetryReading {
  return {
    timestamp: "2026-12-08T14:32:18+08:00",
    temperatureC: 38,
    vibrationMmS: 2.4,
    powerKw: 18.6,
    ambientTemperatureC: 30,
    coolingLoadPercent: 72,
    pumpState: "running",
    sensorQuality: {
      temperature: "normal",
      vibration: "normal",
      power: "normal",
    },
    source: "simulated",
    linkMode: "simulated-5g",
    ...overrides,
  };
}

export function generateScenarioReadings(scenario: ScenarioId): TelemetryReading[] {
  const now = new Date("2026-12-08T14:32:18+08:00");
  const readingAt = (minutes: number) =>
    new Date(now.getTime() - minutes * 60 * 1000).toISOString();

  switch (scenario) {
    case "heatwave":
      return [
        baseReading({ timestamp: readingAt(60), ambientTemperatureC: 29, coolingLoadPercent: 68, powerKw: 17.8 }),
        baseReading({ timestamp: readingAt(30), ambientTemperatureC: 34, coolingLoadPercent: 86, powerKw: 20.6 }),
        baseReading({ timestamp: readingAt(0), ambientTemperatureC: 35, coolingLoadPercent: 89, powerKw: 21.1 }),
      ];
    case "startup-spike":
      return [
        baseReading({ timestamp: readingAt(4), pumpState: "starting", vibrationMmS: 5.8, powerKw: 28.4 }),
        baseReading({ timestamp: readingAt(2), pumpState: "running", vibrationMmS: 3.1, powerKw: 20.2 }),
        baseReading({ timestamp: readingAt(0), pumpState: "running", vibrationMmS: 2.5, powerKw: 18.8 }),
      ];
    case "deterioration":
      return [
        baseReading({ timestamp: readingAt(60), vibrationMmS: 2.5, powerKw: 18.8, temperatureC: 37.8 }),
        baseReading({ timestamp: readingAt(30), vibrationMmS: 3.1, powerKw: 19.8, temperatureC: 38.7 }),
        baseReading({ timestamp: readingAt(0), vibrationMmS: 3.4, powerKw: 20.6, temperatureC: 39.2 }),
      ];
    case "sensor-disconnection":
      return [
        baseReading({
          timestamp: readingAt(10),
          vibrationMmS: null,
          sensorQuality: { temperature: "normal", vibration: "missing", power: "normal" },
        }),
        baseReading({
          timestamp: readingAt(5),
          vibrationMmS: null,
          sensorQuality: { temperature: "normal", vibration: "stale", power: "normal" },
        }),
        baseReading({
          timestamp: "2026-12-08T14:32:18+08:00",
          vibrationMmS: null,
          sensorQuality: { temperature: "normal", vibration: "missing", power: "normal" },
        }),
      ];
    case "power-interruption":
      return [
        baseReading({ timestamp: readingAt(4), pumpState: "running", powerKw: 18.4 }),
        baseReading({ timestamp: readingAt(2), pumpState: "stopped", powerKw: 0.1, vibrationMmS: 0.2 }),
        baseReading({ timestamp: readingAt(0), pumpState: "stopped", powerKw: 0.1, vibrationMmS: 0.2 }),
      ];
    case "recovery":
      return [
        baseReading({ timestamp: readingAt(60), temperatureC: 39.2, vibrationMmS: 3.4, powerKw: 20.6 }),
        baseReading({ timestamp: readingAt(30), temperatureC: 38.7, vibrationMmS: 2.9, powerKw: 19.4 }),
        baseReading({ timestamp: readingAt(0), temperatureC: 38.1, vibrationMmS: 2.5, powerKw: 18.8 }),
      ];
    case "internet-disconnection":
      return [
        baseReading({ timestamp: "2026-12-08T13:00:00Z", linkMode: "disconnected" }),
      ];
    case "invalid-values":
      return [
        baseReading({
          timestamp: "2026-12-08T14:32:18Z",
          temperatureC: Number.NaN,
          vibrationMmS: -9,
          sensorQuality: { temperature: "missing", vibration: "stale", power: "normal" },
        }),
      ];
    case "insufficient-history":
      return [baseReading({ timestamp: "2026-12-08T14:32:18Z", vibrationMmS: 3.1 })];
    case "healthy":
    default:
      return [
        baseReading({ timestamp: readingAt(60) }),
        baseReading({ timestamp: readingAt(30) }),
        baseReading({ timestamp: readingAt(0) }),
      ];
  }
}
