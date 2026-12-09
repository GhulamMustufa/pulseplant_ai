import { TelemetryReading } from "./domain";

// ═══════════════════════════════════════════════════════════════
// 5G Network Telemetry Provider Interface
// ═══════════════════════════════════════════════════════════════
//
// This module provides an extensible network telemetry interface.
// In production, a real 5G modem API or network management system
// would implement this interface. For demonstration purposes, we use
// deterministic simulated network metrics clearly labeled as "simulated".
//
// The interface is designed so that actual 5G integration can be
// added later by implementing the NetworkTelemetryProvider interface
// without changing any consumer code.

export type NetworkCondition =
  | "normal"
  | "high-latency"
  | "packet-loss"
  | "sensor-disconnect"
  | "network-interruption"
  | "recovering";

export interface NetworkMetrics {
  /** Round-trip latency in milliseconds */
  latencyMs: number;
  /** Packet loss as percentage (0-100) */
  packetLossPercent: number;
  /** Jitter in milliseconds (variation in latency) */
  jitterMs: number;
  /** Connection status */
  status: "connected" | "degraded" | "disconnected" | "recovering";
  /** Whether these metrics are simulated or measured */
  source: "simulated" | "measured";
  /** Timestamp of this measurement */
  timestamp: string;
  /** Number of sensors currently online (0-5) */
  sensorAvailability: number;
  /** Total number of sensors */
  totalSensors: number;
  /** Timestamp of last successful data transmission */
  lastSuccessfulTransmission: string;
  /** Whether telemetry data is currently buffered (during disconnection) */
  isBuffering: boolean;
  /** Number of buffered readings awaiting reconciliation */
  bufferedReadingsCount: number;
  /** Connection recovery status */
  recoveryStatus: "stable" | "recovering" | "failed";
}

export interface DataQualityAssessment {
  /** Overall data quality score (0-100) */
  score: number;
  /** Whether the latest reading is stale */
  isStale: boolean;
  /** Whether any sensor channels are missing */
  hasMissingChannels: boolean;
  /** Whether data is currently buffered */
  isBuffered: boolean;
  /** Whether the assessment is sufficient for reliable prediction */
  sufficientForPrediction: boolean;
  /** Human-readable explanation of the quality assessment */
  explanation: string;
  /** Individual channel quality */
  channels: Array<{
    name: string;
    state: "normal" | "stale" | "missing" | "flatline";
    lastValue: string;
  }>;
}

export interface NetworkTelemetryProvider {
  /** Get current network metrics */
  getMetrics(): NetworkMetrics;
  /** Set the network condition for simulation */
  setCondition(condition: NetworkCondition): void;
  /** Get the current network condition */
  getCondition(): NetworkCondition;
  /** Assess data quality from a telemetry reading */
  assessDataQuality(reading: TelemetryReading, readings: TelemetryReading[], now: number): DataQualityAssessment;
}

// ═══════════════════════════════════════════════════════════════
// Simulated Network Telemetry Provider
// ═══════════════════════════════════════════════════════════════

const NORMAL_METRICS: Omit<NetworkMetrics, "timestamp" | "lastSuccessfulTransmission"> = {
  latencyMs: 12,
  packetLossPercent: 0,
  jitterMs: 2,
  status: "connected",
  source: "simulated",
  sensorAvailability: 5,
  totalSensors: 5,
  isBuffering: false,
  bufferedReadingsCount: 0,
  recoveryStatus: "stable",
};

const CONDITION_METRICS: Record<NetworkCondition, Partial<NetworkMetrics>> = {
  normal: {},
  "high-latency": {
    latencyMs: 180,
    jitterMs: 35,
    status: "degraded",
    packetLossPercent: 0.2,
  },
  "packet-loss": {
    latencyMs: 45,
    jitterMs: 15,
    packetLossPercent: 8,
    status: "degraded",
  },
  "sensor-disconnect": {
    sensorAvailability: 3,
    status: "degraded",
    packetLossPercent: 0,
    latencyMs: 15,
  },
  "network-interruption": {
    status: "disconnected",
    latencyMs: 0,
    packetLossPercent: 100,
    jitterMs: 0,
    sensorAvailability: 0,
    isBuffering: true,
    recoveryStatus: "failed",
  },
  recovering: {
    status: "recovering",
    latencyMs: 60,
    jitterMs: 12,
    packetLossPercent: 2,
    sensorAvailability: 4,
    isBuffering: false,
    recoveryStatus: "recovering",
  },
};

export class SimulatedNetworkTelemetryProvider implements NetworkTelemetryProvider {
  private condition: NetworkCondition = "normal";
  private bufferCount = 0;
  private lastSuccessfulTx: string;

  constructor(initialTime: string = new Date().toISOString()) {
    this.lastSuccessfulTx = initialTime;
  }

  setCondition(condition: NetworkCondition): void {
    if (this.condition === condition) return;
    this.condition = condition;
  }

  getCondition(): NetworkCondition {
    return this.condition;
  }

  getMetrics(): NetworkMetrics {
    const overrides = CONDITION_METRICS[this.condition];
    const base: NetworkMetrics = {
      ...NORMAL_METRICS,
      ...overrides,
      timestamp: new Date().toISOString(),
      lastSuccessfulTransmission: this.lastSuccessfulTx,
      source: "simulated",
    } as NetworkMetrics;

    // Track buffering
    if (base.isBuffering) {
      this.bufferCount++;
      base.bufferedReadingsCount = this.bufferCount;
    } else if (this.condition === "recovering") {
      // On recovery, reconcile buffered readings
      if (this.bufferCount > 0) {
        this.lastSuccessfulTx = new Date().toISOString();
      }
      this.bufferCount = 0;
    } else if (base.status === "connected") {
      this.lastSuccessfulTx = base.timestamp;
      this.bufferCount = 0;
    }

    return base;
  }

  assessDataQuality(
    reading: TelemetryReading,
    readings: TelemetryReading[],
    now: number,
  ): DataQualityAssessment {
    const channels: DataQualityAssessment["channels"] = [
      {
        name: "Temperature",
        state: reading.sensorQuality.temperature ?? "normal",
        lastValue: reading.temperatureC !== null ? `${reading.temperatureC.toFixed(1)}°C` : "—",
      },
      {
        name: "Vibration",
        state: reading.sensorQuality.vibration ?? "normal",
        lastValue: reading.vibrationMmS !== null ? `${reading.vibrationMmS.toFixed(1)} mm/s` : "—",
      },
      {
        name: "Power",
        state: reading.sensorQuality.power ?? "normal",
        lastValue: reading.powerKw !== null ? `${reading.powerKw.toFixed(1)} kW` : "—",
      },
    ];

    const timestamp = Date.parse(reading.timestamp);
    const ageSeconds = Number.isFinite(timestamp) ? (now - timestamp) / 1000 : 9999;
    const isStale = ageSeconds > 300;
    const hasMissingChannels = channels.some((c) => c.state === "missing" || c.state === "stale");
    const isDisconnected = reading.linkMode === "disconnected";
    const isBuffered = this.condition === "network-interruption" && this.bufferCount > 0;

    // Data quality scoring — deterministic, based on observable factors
    let score = 100;
    if (isDisconnected) {
      score = 0;
    } else if (isStale) {
      score = 30;
    } else if (hasMissingChannels) {
      score = 45;
    } else if (readings.length < 3) {
      score = 60;
    }

    // Penalize for network condition
    if (this.condition === "high-latency") score = Math.min(score, 80);
    if (this.condition === "packet-loss") score = Math.min(score, 70);
    if (this.condition === "sensor-disconnect") score = Math.min(score, 50);

    const sufficientForPrediction = score >= 60 && !isDisconnected && !isStale && readings.length >= 3;

    let explanation = "All sensor channels are fresh and reporting normally.";
    if (isDisconnected) {
      explanation = "Network connection is disconnected. No live telemetry is available. Assessment is not possible.";
    } else if (isStale) {
      explanation = `Latest reading is stale (${Math.round(ageSeconds)}s old). Assessment may not reflect current pump state.`;
    } else if (hasMissingChannels) {
      const missing = channels.filter((c) => c.state === "missing" || c.state === "stale").map((c) => c.name);
      explanation = `${missing.join(", ")} sensor channel${missing.length > 1 ? "s are" : " is"} ${missing.length > 1 ? "missing or stale" : "missing"}. Assessment is limited.`;
    } else if (readings.length < 3) {
      explanation = `Only ${readings.length} reading(s) available. Need at least 3 for reliable trend assessment.`;
    } else if (this.condition === "packet-loss") {
      explanation = "Network is experiencing packet loss. Some readings may be incomplete.";
    } else if (this.condition === "high-latency") {
      explanation = "Network latency is elevated. Data is arriving but with delay.";
    }

    return {
      score,
      isStale,
      hasMissingChannels,
      isBuffered,
      sufficientForPrediction,
      explanation,
      channels,
    };
  }
}

// ═══════════════════════════════════════════════════════════════
// Fault Classification — the critical AI requirement
// ═══════════════════════════════════════════════════════════════
//
// Distinguishes between:
// A. Mechanical equipment abnormality
// B. Sensor malfunction
// C. Network connectivity problem
// D. Insufficient or unreliable telemetry
//
// This prevents a disconnected sensor from triggering a false
// mechanical failure diagnosis.

export type FaultCategory = "mechanical" | "sensor" | "network" | "insufficient-data" | "none";

export interface FaultClassification {
  category: FaultCategory;
  label: string;
  description: string;
  /** Whether the AI assessment is limited */
  assessmentLimited: boolean;
  /** Human-readable explanation of why this category was chosen */
  reasoning: string;
}

export function classifyFault(
  findingCode: string,
  reading: TelemetryReading,
  networkCondition: NetworkCondition,
  dataQuality: DataQualityAssessment,
): FaultClassification {
  // Category C: Network connectivity problem
  if (networkCondition === "network-interruption" || reading.linkMode === "disconnected") {
    return {
      category: "network",
      label: "Network Connectivity Problem",
      description: "The telemetry connection has been interrupted. This is NOT a mechanical equipment failure.",
      assessmentLimited: true,
      reasoning: "The sensor link is disconnected. No mechanical diagnosis can be made until connectivity is restored.",
    };
  }

  // Category D: Insufficient or unreliable telemetry
  if (!dataQuality.sufficientForPrediction) {
    if (dataQuality.isStale) {
      return {
        category: "insufficient-data",
        label: "Stale Telemetry",
        description: "Sensor data is stale. The latest reading does not reflect current pump state.",
        assessmentLimited: true,
        reasoning: `Latest reading is ${Math.round((Date.now() - Date.parse(reading.timestamp)) / 1000)}s old. Predictions based on stale data are unreliable.`,
      };
    }
    if (dataQuality.hasMissingChannels) {
      return {
        category: "insufficient-data",
        label: "Incomplete Sensor Data",
        description: "One or more sensor channels are missing or stale. Assessment is limited.",
        assessmentLimited: true,
        reasoning: "Missing sensor channels prevent a complete health assessment.",
      };
    }
    return {
      category: "insufficient-data",
      label: "Insufficient Reading History",
      description: "Not enough valid readings to support a reliable prediction.",
      assessmentLimited: true,
      reasoning: "At least 3 consecutive valid readings are needed for trend assessment.",
    };
  }

  // Category B: Sensor malfunction
  if (findingCode === "DATA_QUALITY" || findingCode === "INVALID_SENSOR_VALUES") {
    return {
      category: "sensor",
      label: "Sensor Malfunction",
      description: "A sensor is producing invalid, flatlined, or inconsistent data. This is NOT a mechanical equipment failure.",
      assessmentLimited: true,
      reasoning: "The detection engine found data quality issues — invalid values, flatlines, or missing channels. This indicates a sensor problem, not a mechanical fault.",
    };
  }

  // Category A: Mechanical equipment abnormality
  if (
    findingCode === "PUMP_DETERIORATION" ||
    findingCode === "POWER_EVENT" ||
    findingCode === "STARTUP_TRANSIENT" ||
    findingCode === "HEATWAVE_LOAD"
  ) {
    return {
      category: "mechanical",
      label: "Mechanical Equipment Abnormality",
      description: "The sensor data quality is good. The detected anomaly reflects an actual equipment condition.",
      assessmentLimited: false,
      reasoning: "Sensor data quality is sufficient and readings are consistent. The detected pattern indicates a real equipment condition, not a sensor or network issue.",
    };
  }

  // Category: No fault detected
  return {
    category: "none",
    label: "No Fault Detected",
    description: "All systems are operating normally.",
    assessmentLimited: false,
    reasoning: "Sensor data quality is good, network connectivity is stable, and no abnormal patterns were detected.",
  };
}

// ═══════════════════════════════════════════════════════════════
// Buffered Telemetry — stores readings during temporary disconnection
// and reconciles them chronologically after reconnection
// ═══════════════════════════════════════════════════════════════

export class BufferedTelemetryStore {
  private buffer: TelemetryReading[] = [];

  add(reading: TelemetryReading): void {
    this.buffer.push(reading);
  }

  get count(): number {
    return this.buffer.length;
  }

  get isEmpty(): boolean {
    return this.buffer.length === 0;
  }

  /**
   * Reconciles buffered readings with the main readings array.
   * Returns the merged array sorted by timestamp.
   */
  reconcile(existing: TelemetryReading[]): {
    merged: TelemetryReading[];
    reconciledCount: number;
  } {
    if (this.buffer.length === 0) {
      return { merged: existing, reconciledCount: 0 };
    }

    const merged = [...existing, ...this.buffer].sort((a, b) =>
      Date.parse(a.timestamp) - Date.parse(b.timestamp),
    );

    // Deduplicate by timestamp (keep the last occurrence)
    const seen = new Map<string, TelemetryReading>();
    for (const reading of merged) {
      seen.set(reading.timestamp, reading);
    }

    const reconciledCount = this.buffer.length;
    this.buffer = [];

    return {
      merged: Array.from(seen.values()),
      reconciledCount,
    };
  }

  clear(): void {
    this.buffer = [];
  }
}

// ═══════════════════════════════════════════════════════════════
// Network condition labels
// ═══════════════════════════════════════════════════════════════

export const NETWORK_CONDITION_LABELS: Record<NetworkCondition, string> = {
  normal: "Normal connectivity",
  "high-latency": "High latency",
  "packet-loss": "Intermittent packet loss",
  "sensor-disconnect": "Sensor disconnection",
  "network-interruption": "Complete network interruption",
  recovering: "Network recovery",
};

export const NETWORK_CONDITION_DESCRIPTIONS: Record<NetworkCondition, string> = {
  normal: "5G connection is stable with low latency and zero packet loss.",
  "high-latency": "Network latency is elevated. Data is arriving but with noticeable delay.",
  "packet-loss": "Packets are being dropped intermittently. Some readings may be incomplete.",
  "sensor-disconnect": "One or more sensors have lost connectivity while the network remains partially up.",
  "network-interruption": "The 5G connection has been completely interrupted. Telemetry is being buffered.",
  recovering: "Network connectivity is being restored. Buffered data will be reconciled.",
};

// ═══════════════════════════════════════════════════════════════
// Singleton provider for the simulation
// ═══════════════════════════════════════════════════════════════

let providerInstance: SimulatedNetworkTelemetryProvider | null = null;
let bufferStoreInstance: BufferedTelemetryStore | null = null;

export function getNetworkProvider(): SimulatedNetworkTelemetryProvider {
  if (!providerInstance) {
    providerInstance = new SimulatedNetworkTelemetryProvider();
  }
  return providerInstance;
}

export function getBufferStore(): BufferedTelemetryStore {
  if (!bufferStoreInstance) {
    bufferStoreInstance = new BufferedTelemetryStore();
  }
  return bufferStoreInstance;
}

export function resetNetworkProvider(): void {
  providerInstance = null;
  bufferStoreInstance = null;
}
