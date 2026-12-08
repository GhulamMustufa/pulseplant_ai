import { TelemetryReading, WorkOrder } from "./domain";

export function prioritizeMaintenance(findingCode: string): "low" | "medium" | "high" {
  if (findingCode === "PUMP_DETERIORATION") return "high";
  if (findingCode === "DATA_QUALITY" || findingCode === "POWER_EVENT") return "medium";
  return "low";
}

export function recommendedMaintenanceWindow(priority: WorkOrder["priority"]): string {
  if (priority === "high") return "Tonight off-peak, 22:00–23:30";
  if (priority === "medium") return "Next off-peak period";
  return "Routine scheduled window";
}

export function verifyRecovery(before: TelemetryReading, after: TelemetryReading): "met" | "pending" | "not_met" {
  const vibrationBefore = before.vibrationMmS ?? 100;
  const vibrationAfter = after.vibrationMmS;
  const powerBefore = before.powerKw ?? 100;
  const powerAfter = after.powerKw;
  const temperatureBefore = before.temperatureC ?? 100;
  const temperatureAfter = after.temperatureC;

  if (vibrationAfter === null || powerAfter === null || temperatureAfter === null) return "pending";

  const vibrationRecovered = vibrationAfter <= 2.7 && vibrationAfter < vibrationBefore;
  const powerRecovered = powerAfter <= 19.2 && powerAfter < powerBefore;
  const temperatureRecovered = temperatureAfter <= 38.5 && temperatureAfter < temperatureBefore;

  if (vibrationRecovered && powerRecovered && temperatureRecovered) return "met";
  if (vibrationAfter < vibrationBefore || powerAfter < powerBefore || temperatureAfter < temperatureBefore) {
    return "pending";
  }
  return "not_met";
}

export function deduplicateAlertCodes(activeCodes: string[], findingCode: string, active: boolean): string[] {
  if (!active) return activeCodes.filter((code) => code !== findingCode);
  if (activeCodes.includes(findingCode)) return activeCodes;
  return [...activeCodes, findingCode];
}

export function isRecurringDeterioration(
  previousWorkOrderClosed: boolean,
  findingCode: string,
): boolean {
  return previousWorkOrderClosed && findingCode === "PUMP_DETERIORATION";
}
