import { TelemetryReading } from "./domain";

export function validateTelemetryFreshness(
  reading: TelemetryReading,
  now = Date.now(),
): "fresh" | "stale" | "missing" {
  const timestamp = Date.parse(reading.timestamp);
  if (!Number.isFinite(timestamp)) return "missing";

  const ageSeconds = (now - timestamp) / 1000;
  if (ageSeconds > 300) return "stale";
  if (Object.values(reading.sensorQuality).some((state) => state === "missing")) {
    return "missing";
  }
  return "fresh";
}

export function detectFlatline(readings: TelemetryReading[]): string[] {
  if (readings.length < 3) return [];

  const affected: string[] = [];
  const fields = [
    ["temperatureC", "Temperature"],
    ["vibrationMmS", "Vibration"],
    ["powerKw", "Power"],
  ] as const;

  for (const [key, label] of fields) {
    const values = readings.slice(-3).map((reading) => reading[key]);
    const qualityKey = key === "temperatureC" ? "temperature" : key === "vibrationMmS" ? "vibration" : "power";
    const markedFlatline = readings.slice(-3).some(
      (reading) => reading.sensorQuality[qualityKey] === "flatline",
    );
    if (markedFlatline && values.every((value) => value !== null) && new Set(values).size === 1) {
      affected.push(label);
    }
  }
  return affected;
}
