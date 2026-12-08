import { z } from "zod";

export const sensorStateSchema = z.enum(["normal", "stale", "missing", "flatline"]);
export type SensorState = z.infer<typeof sensorStateSchema>;

export const healthStatusSchema = z.enum(["healthy", "warning", "critical", "unknown"]);
export type HealthStatus = z.infer<typeof healthStatusSchema>;

export const telemetryReadingSchema = z.object({
  timestamp: z.string().datetime(),
  temperatureC: z.number().nullable(),
  vibrationMmS: z.number().nullable(),
  powerKw: z.number().nullable(),
  ambientTemperatureC: z.number().nullable(),
  coolingLoadPercent: z.number().min(0).max(100),
  pumpState: z.enum(["running", "starting", "stopped"]),
  sensorQuality: z.record(sensorStateSchema),
  source: z.enum(["simulated", "real"]),
  linkMode: z.enum(["simulated-5g", "network", "disconnected"]),
});
export type TelemetryReading = z.infer<typeof telemetryReadingSchema>;

export const detectionFindingSchema = z.object({
  code: z.string().min(1),
  severity: z.enum(["info", "warning", "critical"]),
  title: z.string().min(1),
  evidence: z.array(z.string()),
  likelyCause: z.string(),
  alternatives: z.array(z.string()),
  healthStatus: healthStatusSchema,
  healthScore: z.number().min(0).max(100),
  illustrativeRiskWindow: z.string().optional(),
  uncertainty: z.enum(["low", "medium", "high"]),
  recommendedAction: z.string(),
  humanReviewRequired: z.literal(true),
});
export type DetectionFinding = z.infer<typeof detectionFindingSchema>;

export const workOrderSchema = z.object({
  id: z.string(),
  title: z.string(),
  priority: z.enum(["low", "medium", "high"]),
  status: z.enum(["open", "assigned", "scheduled", "in_progress", "repair_complete", "verified_closed", "rejected", "reopened"]),
  findingCode: z.string().optional(),
  findingEvidence: z.array(z.string()).optional(),
  assignee: z.string().optional(),
  scheduledWindow: z.string().optional(),
  beforeReadings: telemetryReadingSchema,
  afterReadings: telemetryReadingSchema.optional(),
  recoveryStatus: z.enum(["pending", "met", "not_met"]),
});
export type WorkOrder = z.infer<typeof workOrderSchema>;
