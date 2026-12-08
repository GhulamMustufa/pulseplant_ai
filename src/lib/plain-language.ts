import { DetectionFinding } from "./domain";

export function getEquipmentStatus(finding: DetectionFinding) {
  if (finding.healthStatus === "healthy") {
    return { label: "HEALTHY", detail: "No current problems found.", variant: "success" as const };
  }
  if (finding.healthStatus === "unknown") {
    return {
      label: "UNKNOWN",
      detail: "We cannot confirm the equipment's current condition.",
      variant: "secondary" as const,
    };
  }
  if (finding.severity === "critical") {
    return {
      label: "URGENT",
      detail: "A serious issue needs prompt attention.",
      variant: "destructive" as const,
    };
  }
  return {
    label: "NEEDS ATTENTION",
    detail: "Some readings have changed. Check the details.",
    variant: "warning" as const,
  };
}

export const scenarioLabels = {
  healthy: "Healthy operation",
  heatwave: "Hot afternoon",
  "startup-spike": "Motor startup",
  deterioration: "Gradual pump wear",
  "sensor-disconnection": "Sensor disconnected",
  "power-interruption": "Power interruption",
  recovery: "Simulated repair and recovery",
  "internet-disconnection": "Internet connection lost",
  "invalid-values": "Unusual sensor values",
  "insufficient-history": "Not enough reading history",
} as const;
