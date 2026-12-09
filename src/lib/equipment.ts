import { DetectionFinding, TelemetryReading } from "./domain";

// ═══════════════════════════════════════════════════════════════
// Equipment Dependency Model
// ═══════════════════════════════════════════════════════════════

export type EquipmentType =
  | "pump"
  | "chiller"
  | "heat-exchanger"
  | "cooling-loop"
  | "control-panel";

export type EquipmentStatus = "running" | "warning" | "critical" | "stopped" | "offline";

export type ConnectionType = "mechanical" | "fluid" | "electrical" | "control";

export type ImpactSeverity = "direct" | "indirect" | "none";

export interface EquipmentSpecs {
  manufacturer: string;
  model: string;
  powerRatingKw: number;
  location: string;
  installDate: string;
  serialNumber: string;
}

export interface EquipmentMetrics {
  healthScore: number;
  healthStatus: "healthy" | "warning" | "critical" | "unknown";
  temperatureC: number | null;
  vibrationMmS: number | null;
  powerKw: number | null;
  flowRateLpm?: number | null;
  coolingCapacityKw?: number | null;
  efficiencyPercent?: number | null;
}

export interface EquipmentDependency {
  fromId: string;
  toId: string;
  connectionType: ConnectionType;
  impactSeverity: ImpactSeverity;
  label: string;
}

export interface EquipmentNode {
  id: string;
  name: string;
  type: EquipmentType;
  status: EquipmentStatus;
  metrics: EquipmentMetrics;
  specs: EquipmentSpecs;
  isPrimaryAsset: boolean;
  isSimulated: boolean;
  // The finding code from the detection engine, when this equipment is the primary pump
  findingCode?: string;
  // Whether this equipment is the root cause of a propagated failure
  isRootCause?: boolean;
  // Whether this equipment is affected by a propagated failure
  isAffected?: boolean;
  // Depth from root cause (0 = root cause itself, 1 = direct downstream, etc.)
  propagationDepth?: number;
  // A short AI-style diagnostic summary for this equipment
  diagnosticSummary?: string;
  // Recommended inspection action
  recommendedAction?: string;
  // Active anomalies
  anomalies?: string[];
}

export interface EquipmentGraph {
  nodes: EquipmentNode[];
  dependencies: EquipmentDependency[];
}

// ═══════════════════════════════════════════════════════════════
// Configuration — the equipment relationship graph
// This is configurable data, not hardcoded visual connections.
// ═══════════════════════════════════════════════════════════════

const PRIMARY_PUMP_ID = "CHW-P-02";

export const EQUIPMENT_CONFIG: EquipmentNode[] = [
  {
    id: PRIMARY_PUMP_ID,
    name: "Chiller Pump P2",
    type: "pump",
    status: "running",
    isPrimaryAsset: true,
    isSimulated: false,
    specs: {
      manufacturer: "Grundfos",
      model: "NB 100-250",
      powerRatingKw: 18.6,
      location: "Plant Room B",
      installDate: "2023-06-15",
      serialNumber: "GRD-NB100-250-04582",
    },
    metrics: {
      healthScore: 94,
      healthStatus: "healthy",
      temperatureC: 38,
      vibrationMmS: 2.4,
      powerKw: 18.6,
      flowRateLpm: 1200,
      efficiencyPercent: 87,
    },
    diagnosticSummary: "Pump operating within normal parameters. No anomalies detected.",
    recommendedAction: "Continue routine monitoring.",
    anomalies: [],
  },
  {
    id: "CHL-01",
    name: "Chiller Unit A1",
    type: "chiller",
    status: "running",
    isPrimaryAsset: false,
    isSimulated: true,
    specs: {
      manufacturer: "Carrier",
      model: "30XA-402",
      powerRatingKw: 240,
      location: "Plant Room B",
      installDate: "2022-11-20",
      serialNumber: "CAR-30XA-402-11293",
    },
    metrics: {
      healthScore: 91,
      healthStatus: "healthy",
      temperatureC: 7.2,
      vibrationMmS: 1.1,
      powerKw: 198,
      coolingCapacityKw: 380,
      efficiencyPercent: 82,
    },
    diagnosticSummary: "Chiller operating normally. Supply water temperature on target.",
    recommendedAction: "Continue routine monitoring.",
    anomalies: [],
  },
  {
    id: "HEX-01",
    name: "Plate Heat Exchanger HX-3",
    type: "heat-exchanger",
    status: "running",
    isPrimaryAsset: false,
    isSimulated: true,
    specs: {
      manufacturer: "Alfa Laval",
      model: "M15-BFG",
      powerRatingKw: 0,
      location: "Plant Room B",
      installDate: "2023-01-10",
      serialNumber: "AL-M15-BFG-07741",
    },
    metrics: {
      healthScore: 93,
      healthStatus: "healthy",
      temperatureC: 12.8,
      vibrationMmS: null,
      powerKw: null,
      coolingCapacityKw: 350,
      efficiencyPercent: 89,
    },
    diagnosticSummary: "Heat exchanger operating efficiently. No fouling detected.",
    recommendedAction: "Continue routine monitoring.",
    anomalies: [],
  },
  {
    id: "CDL-01",
    name: "Cooling Distribution Loop",
    type: "cooling-loop",
    status: "running",
    isPrimaryAsset: false,
    isSimulated: true,
    specs: {
      manufacturer: "System Design",
      model: "Loop-A",
      powerRatingKw: 0,
      location: "Building-wide",
      installDate: "2022-08-01",
      serialNumber: "CDL-A-001",
    },
    metrics: {
      healthScore: 90,
      healthStatus: "healthy",
      temperatureC: 14.5,
      vibrationMmS: null,
      powerKw: null,
      flowRateLpm: 3400,
      efficiencyPercent: 85,
    },
    diagnosticSummary: "Distribution loop balanced. All zones receiving rated flow.",
    recommendedAction: "Continue routine monitoring.",
    anomalies: [],
  },
  {
    id: "ECP-01",
    name: "Electrical Control Panel",
    type: "control-panel",
    status: "running",
    isPrimaryAsset: false,
    isSimulated: true,
    specs: {
      manufacturer: "Schneider Electric",
      model: "PM8000",
      powerRatingKw: 0,
      location: "Plant Room B",
      installDate: "2022-06-05",
      serialNumber: "SE-PM8000-03017",
    },
    metrics: {
      healthScore: 96,
      healthStatus: "healthy",
      temperatureC: 28.5,
      vibrationMmS: null,
      powerKw: 0.3,
      efficiencyPercent: 99,
    },
    diagnosticSummary: "Control panel nominal. All circuits energized.",
    recommendedAction: "Continue routine monitoring.",
    anomalies: [],
  },
];

export const DEPENDENCY_CONFIG: EquipmentDependency[] = [
  // Pump feeds chiller (fluid connection)
  {
    fromId: PRIMARY_PUMP_ID,
    toId: "CHL-01",
    connectionType: "fluid",
    impactSeverity: "direct",
    label: "Chilled water supply",
  },
  // Chiller feeds heat exchanger (fluid connection)
  {
    fromId: "CHL-01",
    toId: "HEX-01",
    connectionType: "fluid",
    impactSeverity: "direct",
    label: "Primary refrigerant loop",
  },
  // Heat exchanger feeds distribution loop (fluid connection)
  {
    fromId: "HEX-01",
    toId: "CDL-01",
    connectionType: "fluid",
    impactSeverity: "direct",
    label: "Secondary cooling loop",
  },
  // Control panel controls pump (electrical/control connection)
  {
    fromId: "ECP-01",
    toId: PRIMARY_PUMP_ID,
    connectionType: "electrical",
    impactSeverity: "direct",
    label: "Power and VFD control",
  },
  // Control panel controls chiller (electrical/control connection)
  {
    fromId: "ECP-01",
    toId: "CHL-01",
    connectionType: "control",
    impactSeverity: "direct",
    label: "Chiller sequencing",
  },
];

// ═══════════════════════════════════════════════════════════════
// Equipment graph operations
// ═══════════════════════════════════════════════════════════════

export function createInitialEquipmentGraph(): EquipmentGraph {
  return {
    nodes: EQUIPMENT_CONFIG.map((node) => ({ ...node })),
    dependencies: DEPENDENCY_CONFIG.map((dep) => ({ ...dep })),
  };
}

/**
 * Returns the downstream dependencies of a given equipment node.
 * These are equipment that depend ON the given equipment (i.e., if the
 * given equipment fails, these are affected).
 */
export function getDownstream(graph: EquipmentGraph, equipmentId: string): EquipmentDependency[] {
  return graph.dependencies.filter((dep) => dep.fromId === equipmentId);
}

/**
 * Returns the upstream dependencies of a given equipment node.
 * These are equipment that the given equipment depends on (i.e., if an
 * upstream equipment fails, the given equipment is affected).
 */
export function getUpstream(graph: EquipmentGraph, equipmentId: string): EquipmentDependency[] {
  return graph.dependencies.filter((dep) => dep.toId === equipmentId);
}

/**
 * Returns all equipment that are transitively downstream of the given equipment.
 * This traces the full propagation path.
 */
export function getAffectedEquipment(graph: EquipmentGraph, rootId: string): string[] {
  const visited = new Set<string>();
  const queue = [rootId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);
    const downstream = getDownstream(graph, current);
    for (const dep of downstream) {
      if (!visited.has(dep.toId)) {
        queue.push(dep.toId);
      }
    }
  }
  // Remove the root itself from the "affected" set
  visited.delete(rootId);
  return Array.from(visited);
}

/**
 * Returns the propagation depth of each equipment from the root cause.
 * Root cause = 0, direct downstream = 1, etc.
 */
export function getPropagationDepths(graph: EquipmentGraph, rootId: string): Map<string, number> {
  const depths = new Map<string, number>();
  depths.set(rootId, 0);
  const queue = [rootId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentDepth = depths.get(current) ?? 0;
    const downstream = getDownstream(graph, current);
    for (const dep of downstream) {
      if (!depths.has(dep.toId)) {
        depths.set(dep.toId, currentDepth + 1);
        queue.push(dep.toId);
      }
    }
  }
  return depths;
}

/**
 * Returns the propagation path from root cause to a specific equipment.
 */
export function getPropagationPath(graph: EquipmentGraph, rootId: string, targetId: string): string[] {
  if (rootId === targetId) return [rootId];
  const visited = new Set<string>();
  const queue: Array<{ id: string; path: string[] }> = [{ id: rootId, path: [rootId] }];
  while (queue.length > 0) {
    const { id, path } = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const downstream = getDownstream(graph, id);
    for (const dep of downstream) {
      const newPath = [...path, dep.toId];
      if (dep.toId === targetId) return newPath;
      if (!visited.has(dep.toId)) {
        queue.push({ id: dep.toId, path: newPath });
      }
    }
  }
  return [];
}

export function getEquipmentById(graph: EquipmentGraph, id: string): EquipmentNode | undefined {
  return graph.nodes.find((node) => node.id === id);
}

export function getPrimaryEquipment(graph: EquipmentGraph): EquipmentNode {
  const primary = graph.nodes.find((node) => node.isPrimaryAsset);
  if (!primary) throw new Error("Primary equipment not found in graph");
  return primary;
}

// ═══════════════════════════════════════════════════════════════
// Cascade propagation — update equipment metrics based on pump deterioration
// ═══════════════════════════════════════════════════════════════

/**
 * Calculates how a fault in the primary pump propagates to downstream equipment.
 * Uses the detection finding's health score to determine the severity of impact.
 *
 * The impact is attenuated by depth — equipment further downstream is less
 * affected than equipment directly connected to the pump.
 */
export function propagateCascade(
  graph: EquipmentGraph,
  primaryFinding: DetectionFinding,
  primaryReadings: TelemetryReading,
): EquipmentGraph {
  const pumpHealth = primaryFinding.healthScore;
  const pumpHealthStatus = primaryFinding.healthStatus;
  const isFaultDetected = pumpHealthStatus === "warning" || pumpHealthStatus === "critical";
  const pumpCode = primaryFinding.code;

  // If the pump is healthy or unknown (data quality), reset downstream to healthy
  if (!isFaultDetected) {
    return {
      nodes: graph.nodes.map((node) => {
        if (node.isPrimaryAsset) {
          return updatePrimaryMetrics(node, primaryFinding, primaryReadings);
        }
        // Reset downstream to healthy baseline
        return resetToBaseline(node);
      }),
      dependencies: graph.dependencies,
    };
  }

  const depths = getPropagationDepths(graph, PRIMARY_PUMP_ID);
  const affectedIds = getAffectedEquipment(graph, PRIMARY_PUMP_ID);

  return {
    nodes: graph.nodes.map((node) => {
      if (node.isPrimaryAsset) {
        return updatePrimaryMetrics(node, primaryFinding, primaryReadings, true);
      }

      const depth = depths.get(node.id);
      const isAffected = affectedIds.includes(node.id);

      if (!isAffected || depth === undefined) {
        // Equipment not downstream of the pump (e.g., control panel)
        return node;
      }

      // Attenuation factor: depth 1 = 60% of impact, depth 2 = 36%, depth 3 = ~22%
      const attenuation = Math.pow(0.6, depth);
      const healthDeficit = 94 - pumpHealth; // How far the pump has fallen from healthy
      const impactAmount = healthDeficit * attenuation;

      const affectedHealthScore = Math.max(20, node.metrics.healthScore - impactAmount);
      const affectedHealthStatus: EquipmentMetrics["healthStatus"] =
        affectedHealthScore < 50 ? "critical" : affectedHealthScore < 75 ? "warning" : "healthy";

      // Temperature increase attenuated by depth
      const tempIncrease = (depth === 1 ? 1.5 : depth === 2 ? 0.8 : 0.4) * (healthDeficit / 16);

      // Flow rate decrease
      const flowDecrease = attenuation * (healthDeficit / 94) * 100;

      const anomalies: string[] = [];
      if (affectedHealthStatus === "warning") {
        anomalies.push(`Reduced performance from upstream pump degradation (depth ${depth})`);
      }
      if (affectedHealthStatus === "critical") {
        anomalies.push(`Severe performance impact from pump failure (depth ${depth})`);
      }

      const status: EquipmentStatus =
        affectedHealthStatus === "critical" ? "critical" :
        affectedHealthStatus === "warning" ? "warning" : "running";

      return {
        ...node,
        status,
        isAffected: true,
        propagationDepth: depth,
        metrics: {
          ...node.metrics,
          healthScore: Math.round(affectedHealthScore),
          healthStatus: affectedHealthStatus,
          temperatureC: node.metrics.temperatureC !== null
            ? Math.round((node.metrics.temperatureC + tempIncrease) * 10) / 10
            : null,
          flowRateLpm: node.metrics.flowRateLpm != null
            ? Math.round(node.metrics.flowRateLpm * (1 - flowDecrease / 100))
            : null,
          coolingCapacityKw: node.metrics.coolingCapacityKw != null
            ? Math.round(node.metrics.coolingCapacityKw * (1 - flowDecrease / 200) * 10) / 10
            : null,
          efficiencyPercent: node.metrics.efficiencyPercent != null
            ? Math.max(40, Math.round(node.metrics.efficiencyPercent - impactAmount * 0.5))
            : null,
        },
        diagnosticSummary: affectedHealthStatus === "healthy"
          ? `${node.name} operating normally despite upstream changes.`
          : `${node.name} showing performance degradation from reduced cooling flow. Impact attenuated at depth ${depth}.`,
        recommendedAction: affectedHealthStatus === "healthy"
          ? "Continue monitoring."
          : `Inspect upstream pump (CHW-P-02) — ${node.name} degradation is secondary to pump issue.`,
        anomalies,
      };
    }),
    dependencies: graph.dependencies,
  };
}

function updatePrimaryMetrics(
  node: EquipmentNode,
  finding: DetectionFinding,
  reading: TelemetryReading,
  isRootCause = false,
): EquipmentNode {
  const status: EquipmentStatus =
    finding.healthStatus === "critical" ? "critical" :
    finding.healthStatus === "warning" ? "warning" :
    finding.healthStatus === "unknown" ? "offline" :
    reading.pumpState === "stopped" ? "stopped" : "running";

  const anomalies: string[] = [];
  if (finding.code !== "HEALTHY" && finding.code !== "NO_TELEMETRY") {
    anomalies.push(finding.title);
  }

  return {
    ...node,
    status,
    isRootCause,
    metrics: {
      ...node.metrics,
      healthScore: finding.healthScore,
      healthStatus: finding.healthStatus,
      temperatureC: reading.temperatureC,
      vibrationMmS: reading.vibrationMmS,
      powerKw: reading.powerKw,
    },
    findingCode: finding.code,
    diagnosticSummary: finding.likelyCause,
    recommendedAction: finding.recommendedAction,
    anomalies,
  };
}

function resetToBaseline(node: EquipmentNode): EquipmentNode {
  // Find the original config to reset
  const original = EQUIPMENT_CONFIG.find((n) => n.id === node.id);
  if (!original) return node;
  return {
    ...original,
    isAffected: false,
    isRootCause: false,
    propagationDepth: undefined,
  };
}

// ═══════════════════════════════════════════════════════════════
// Equipment metadata helpers
// ═══════════════════════════════════════════════════════════════

export const EQUIPMENT_TYPE_LABELS: Record<EquipmentType, string> = {
  pump: "Cooling Water Pump",
  chiller: "Chiller Unit",
  "heat-exchanger": "Heat Exchanger",
  "cooling-loop": "Cooling Distribution Loop",
  "control-panel": "Electrical Control Panel",
};

export const CONNECTION_TYPE_LABELS: Record<ConnectionType, string> = {
  mechanical: "Mechanical",
  fluid: "Fluid / Hydraulic",
  electrical: "Electrical",
  control: "Control Signal",
};

export const EQUIPMENT_TYPE_ICONS: Record<EquipmentType, string> = {
  pump: "pump",
  chiller: "chiller",
  "heat-exchanger": "heat-exchanger",
  "cooling-loop": "cooling-loop",
  "control-panel": "control-panel",
};
