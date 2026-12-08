import { DetectionFinding, TelemetryReading } from "./domain";
import { detectFlatline, validateTelemetryFreshness } from "./telemetry";

export function detectPumpCondition(
  readings: TelemetryReading[],
  now = Date.now(),
): DetectionFinding {
  if (readings.length === 0) {
    return {
      code: "NO_TELEMETRY",
      severity: "warning",
      title: "No telemetry available",
      evidence: ["No sensor readings were supplied."],
      likelyCause: "Sensor stream unavailable",
      alternatives: ["Temporary application disconnection"],
      healthStatus: "unknown",
      healthScore: 50,
      uncertainty: "high",
      recommendedAction: "Check the sensor connection and resume telemetry.",
      humanReviewRequired: true,
    };
  }

  const latest = readings[readings.length - 1];
  const invalidSensorValues =
    [latest.temperatureC, latest.vibrationMmS, latest.powerKw].some(
      (value) => value !== null && (!Number.isFinite(value) || value < 0),
    );
  const missingSensorValues = readings.some((reading) =>
    [reading.temperatureC, reading.vibrationMmS, reading.powerKw].some((value) => value === null),
  );
  const disconnected =
    latest.linkMode === "disconnected" ||
    Object.values(latest.sensorQuality).some((state) => state === "missing" || state === "stale");
  const freshness = validateTelemetryFreshness(latest, now);

  if (latest.linkMode === "disconnected") {
    return {
      code: "INTERNET_DISCONNECTION",
      severity: "warning",
      title: "Telemetry connection disconnected",
      evidence: ["The live sensor connection has stopped."],
      likelyCause: "Network or 5G gateway disconnection",
      alternatives: ["Application connectivity interruption"],
      healthStatus: "unknown",
      healthScore: 0,
      uncertainty: "high",
      recommendedAction: "Restore connectivity and continue monitoring. Do not infer pump health.",
      humanReviewRequired: true,
    };
  }

  if (invalidSensorValues) {
    return {
      code: "INVALID_SENSOR_VALUES",
      severity: "warning",
      title: "Invalid sensor values rejected",
      evidence: ["One or more readings are outside valid numeric ranges."],
      likelyCause: "Sensor encoding or calibration fault",
      alternatives: ["Temporary network corruption"],
      healthStatus: "unknown",
      healthScore: 0,
      uncertainty: "high",
      recommendedAction: "Inspect the affected sensor and reject invalid readings.",
      humanReviewRequired: true,
    };
  }

  if (disconnected || freshness !== "fresh") {
    const sensors = Object.entries(latest.sensorQuality)
      .filter(([, state]) => state !== "normal")
      .map(([sensor]) => sensor)
      .join(", ");
    return {
      code: "DATA_QUALITY",
      severity: "warning",
      title: "Sensor data-quality problem",
      evidence: [
        freshness === "stale"
          ? "The latest timestamp is stale."
          : `Data-quality issue detected${sensors ? ` for ${sensors}` : ""}.`,
        "Missing or repeated sensor values cannot confirm pump health.",
      ],
      likelyCause: "Sensor connection, data freshness, or flatline fault",
      alternatives: ["Temporary network interruption", "Sensor installation fault"],
      healthStatus: "unknown",
      healthScore: 0,
      uncertainty: "high",
      recommendedAction: "Check the affected sensor connection and data stream.",
      humanReviewRequired: true,
    };
  }

  if (missingSensorValues) {
    return {
      code: "DATA_QUALITY",
      severity: "warning",
      title: "Required sensor readings are missing",
      evidence: ["Temperature, vibration, or power data is missing from the reading history."],
      likelyCause: "Sensor connection or data collection fault",
      alternatives: ["Temporary telemetry interruption"],
      healthStatus: "unknown",
      healthScore: 0,
      uncertainty: "high",
      recommendedAction: "Inspect the affected sensor and restore complete readings before assessing pump health.",
      humanReviewRequired: true,
    };
  }

  const flatlineSensors = detectFlatline(readings);

  if (freshness !== "fresh" || flatlineSensors.length > 0) {
    const sensors = flatlineSensors.join(", ") || "Vibration";
    return {
      code: "DATA_QUALITY",
      severity: "warning",
      title: "Sensor data-quality problem",
      evidence: [
        `Repeated or flatlined sensor data detected for ${sensors}.`,
        "Missing or repeated sensor values cannot confirm pump health.",
      ],
      likelyCause: "Sensor connection, data freshness, or flatline fault",
      alternatives: ["Temporary network interruption", "Sensor installation fault"],
      healthStatus: "unknown",
      healthScore: 55,
      uncertainty: "high",
      recommendedAction: "Check the affected sensor connection and data stream.",
      humanReviewRequired: true,
    };
  }

  if (readings.length < 3) {
    return {
      code: "INSUFFICIENT_HISTORY",
      severity: "warning",
      title: "Insufficient history for prediction",
      evidence: ["Only a short reading history is available."],
      likelyCause: "Prediction is not justified by the available evidence",
      alternatives: ["Continue observation before classifying a trend"],
      healthStatus: "unknown",
      healthScore: 0,
      uncertainty: "high",
      recommendedAction: "Continue monitoring until enough valid periods are available.",
      humanReviewRequired: true,
    };
  }

  if (latest.pumpState === "stopped" || latest.powerKw !== null && latest.powerKw < 1) {
    return {
      code: "POWER_EVENT",
      severity: "warning",
      title: "Power interruption detected",
      evidence: [
        "Pump state changed to stopped.",
        `Latest power reading is ${latest.powerKw ?? "unknown"} kW.`,
      ],
      likelyCause: "Supply interruption or pump state change",
      alternatives: ["Manual shutdown", "Control-system fault"],
      healthStatus: "warning",
      healthScore: 60,
      uncertainty: "medium",
      recommendedAction: "Check power restoration and confirm pump operating status.",
      humanReviewRequired: true,
    };
  }

  const startupReading = readings.find((reading) => reading.pumpState === "starting");
  const startupSpike =
    latest.pumpState === "running" &&
    startupReading !== undefined &&
    (startupReading.vibrationMmS ?? 0) > 5 &&
    (startupReading.powerKw ?? 0) > 25 &&
    (latest.vibrationMmS ?? 0) < 4 &&
    (latest.powerKw ?? 0) < 22;
  if (startupSpike) {
    return {
      code: "STARTUP_TRANSIENT",
      severity: "info",
      title: "Brief startup spike",
      evidence: [
        "A startup-state reading showed a temporary vibration and power increase.",
        "Subsequent readings returned toward the healthy baseline.",
      ],
      likelyCause: "Motor startup transient",
      alternatives: ["Brief elevated cooling demand"],
      healthStatus: "healthy",
      healthScore: 92,
      uncertainty: "low",
      recommendedAction: "Continue monitoring subsequent readings.",
      humanReviewRequired: true,
    };
  }

  const heatwave =
    latest.ambientTemperatureC !== null &&
    latest.ambientTemperatureC >= 33 &&
    latest.coolingLoadPercent >= 82 &&
    (latest.powerKw ?? 0) > 19;
  const vibrationTrend = readings.every((reading) => (reading.vibrationMmS ?? 0) >= 2.4);
  const sustainedDeterioration =
    readings.length >= 3 &&
    readings[readings.length - 1].vibrationMmS! > 3 &&
    readings[readings.length - 1].powerKw! > 19 &&
    vibrationTrend &&
    (readings[readings.length - 1].vibrationMmS! - readings[0].vibrationMmS! > 0.7);

  if (sustainedDeterioration && !heatwave) {
    return {
      code: "PUMP_DETERIORATION",
      severity: "warning",
      title: "Readings show possible pump wear",
      evidence: [
        `Vibration increased from ${readings[0].vibrationMmS?.toFixed(1)} to ${latest.vibrationMmS?.toFixed(1)} mm/s.`,
        `Power increased from ${readings[0].powerKw?.toFixed(1)} to ${latest.powerKw?.toFixed(1)} kW.`,
        latest.temperatureC !== null ? `Temperature is ${latest.temperatureC.toFixed(1)}°C.` : "Temperature is unavailable.",
      ],
      likelyCause: "Possible coupling, bearing, or mechanical resistance issue",
      alternatives: ["Temporary alignment change", "Expected cooling-load increase"],
      healthStatus: "warning",
      healthScore: 78,
      illustrativeRiskWindow: "Illustrative: elevated review need within 48–72 hours",
      uncertainty: "medium",
      recommendedAction: "Schedule an inspection of the coupling and bearings.",
      humanReviewRequired: true,
    };
  }

  if (heatwave) {
    return {
      code: "HEATWAVE_LOAD",
      severity: "info",
      title: "Expected heatwave load response",
      evidence: [
        `Ambient temperature is ${latest.ambientTemperatureC}°C.`,
        `Cooling load is ${latest.coolingLoadPercent}%.`,
        `Power is ${latest.powerKw?.toFixed(1)} kW within the elevated-load pattern.`,
      ],
      likelyCause: "Normal cooling-demand response",
      alternatives: ["Mechanical deterioration could coexist"],
      healthStatus: "healthy",
      healthScore: 88,
      uncertainty: "medium",
      recommendedAction: "Continue monitoring and compare vibration with the load-adjusted baseline.",
      humanReviewRequired: true,
    };
  }

  return {
    code: "HEALTHY",
    severity: "info",
    title: "Stable healthy operation",
    evidence: [
      `Temperature is ${latest.temperatureC?.toFixed(1) ?? "unknown"}°C.`,
      `Vibration is ${latest.vibrationMmS?.toFixed(1) ?? "unknown"} mm/s.`,
      `Power is ${latest.powerKw?.toFixed(1) ?? "unknown"} kW.`,
    ],
    likelyCause: "No sustained abnormal trend detected",
    alternatives: [],
    healthStatus: "healthy",
    healthScore: 94,
    uncertainty: "low",
    recommendedAction: "No immediate deterioration action; continue routine monitoring.",
    humanReviewRequired: true,
  };
}
