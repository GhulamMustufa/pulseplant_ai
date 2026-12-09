"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import {
  EquipmentGraph,
  EquipmentNode,
  getDownstream,
  getUpstream,
  getAffectedEquipment,
  getPropagationDepths,
  getEquipmentById,
  EQUIPMENT_TYPE_LABELS,
  CONNECTION_TYPE_LABELS,
} from "@/lib/equipment";

interface DependencyGraphProps {
  graph: EquipmentGraph;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

const STATUS_COLORS: Record<string, { fill: string; stroke: string; text: string }> = {
  healthy: { fill: "#10b98120", stroke: "#10b981", text: "text-emerald-500" },
  warning: { fill: "#f59e0b20", stroke: "#f59e0b", text: "text-amber-500" },
  critical: { fill: "#ef444420", stroke: "#ef4444", text: "text-rose-500" },
  unknown: { fill: "#64748b20", stroke: "#64748b", text: "text-muted-foreground" },
};

const CONNECTION_COLORS: Record<string, string> = {
  fluid: "#38bdf8",
  mechanical: "#94a3b8",
  electrical: "#fbbf24",
  control: "#a78bfa",
};

// Layout positions for nodes in the graph (normalized 0-1)
const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  "ECP-01": { x: 0.08, y: 0.15 },
  "CHW-P-02": { x: 0.08, y: 0.55 },
  "CHL-01": { x: 0.42, y: 0.55 },
  "HEX-01": { x: 0.72, y: 0.35 },
  "CDL-01": { x: 0.92, y: 0.55 },
};

export function DependencyGraph({ graph, selectedId, onSelect }: DependencyGraphProps) {
  const affectedIds = useMemo(
    () => selectedId ? getAffectedEquipment(graph, selectedId) : [],
    [graph, selectedId],
  );
  const depths = useMemo(
    () => selectedId ? getPropagationDepths(graph, selectedId) : new Map<string, number>(),
    [graph, selectedId],
  );
  const rootNode = selectedId ? getEquipmentById(graph, selectedId) : null;

  const width = 700;
  const height = 320;
  const padX = 60;
  const padY = 40;

  const pos = (id: string) => {
    const p = NODE_POSITIONS[id] ?? { x: 0.5, y: 0.5 };
    return { x: padX + p.x * (width - 2 * padX), y: padY + p.y * (height - 2 * padY) };
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Equipment Dependency Graph</CardTitle>
          {rootNode && (
            <Badge variant={rootNode.isRootCause ? "warning" : "secondary"} className="text-[9px]">
              Root: {rootNode.name}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ minWidth: 600 }}>
            {/* Grid background */}
            <defs>
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="0.8" fill="hsl(var(--muted-foreground))" opacity="0.2" />
              </pattern>
            </defs>
            <rect width={width} height={height} fill="url(#grid)" />

            {/* Draw connections */}
            {graph.dependencies.map((dep) => {
              const from = pos(dep.fromId);
              const to = pos(dep.toId);
              const isHighlighted =
                selectedId === dep.fromId ||
                (affectedIds.includes(dep.toId) && depths.get(dep.toId) === (depths.get(dep.fromId) ?? 0) + 1);
              const color = CONNECTION_COLORS[dep.connectionType] ?? "#94a3b8";

              // Curve the line slightly
              const midX = (from.x + to.x) / 2;
              const midY = (from.y + to.y) / 2 - 15;

              return (
                <g key={`${dep.fromId}-${dep.toId}`}>
                  <path
                    d={`M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`}
                    fill="none"
                    stroke={color}
                    strokeWidth={isHighlighted ? 2.5 : 1.2}
                    strokeDasharray={isHighlighted ? "none" : "4 3"}
                    opacity={selectedId && !isHighlighted ? 0.25 : 0.7}
                    markerEnd="url(#arrow)"
                  />
                  {isHighlighted && (
                    <text
                      x={midX}
                      y={midY - 5}
                      textAnchor="middle"
                      className="fill-muted-foreground"
                      style={{ fontSize: 8 }}
                    >
                      {dep.label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Arrow marker */}
            <defs>
              <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0,0 L6,3 L0,6 Z" fill="hsl(var(--muted-foreground))" opacity="0.6" />
              </marker>
            </defs>

            {/* Draw nodes */}
            {graph.nodes.map((node) => {
              const p = pos(node.id);
              const isSelected = selectedId === node.id;
              const isAffected = affectedIds.includes(node.id);
              const isRootCause = node.isRootCause;
              const colors = STATUS_COLORS[node.metrics.healthStatus] ?? STATUS_COLORS.unknown;
              const radius = node.isPrimaryAsset ? 28 : 22;

              return (
                <g
                  key={node.id}
                  transform={`translate(${p.x}, ${p.y})`}
                  onClick={() => onSelect(isSelected ? null : node.id)}
                  style={{ cursor: "pointer" }}
                >
                  {/* Glow ring for selected/root cause */}
                  {(isSelected || isRootCause) && (
                    <circle
                      r={radius + 6}
                      fill="none"
                      stroke={isRootCause ? "#f59e0b" : "#10b981"}
                      strokeWidth="2"
                      strokeDasharray="3 2"
                      opacity="0.6"
                    >
                      <animate attributeName="stroke-dashoffset" from="0" to="12" dur="2s" repeatCount="indefinite" />
                    </circle>
                  )}

                  {/* Main circle */}
                  <circle
                    r={radius}
                    fill={colors.fill}
                    stroke={colors.stroke}
                    strokeWidth={isSelected ? 3 : 1.5}
                    opacity={selectedId && !isSelected && !isAffected ? 0.4 : 1}
                  />

                  {/* Equipment type icon/label */}
                  <text
                    textAnchor="middle"
                    dy="-4"
                    className="fill-foreground"
                    style={{ fontSize: 9, fontWeight: 700 }}
                  >
                    {node.name.split(" ")[0]}
                  </text>
                  <text
                    textAnchor="middle"
                    dy="8"
                    className={colors.text}
                    style={{ fontSize: 11, fontWeight: 700 }}
                  >
                    {node.metrics.healthScore}
                  </text>

                  {/* Root cause indicator */}
                  {isRootCause && (
                    <text
                      textAnchor="middle"
                      dy={radius + 14}
                      className="fill-amber-500"
                      style={{ fontSize: 8, fontWeight: 600 }}
                    >
                      ROOT CAUSE
                    </text>
                  )}

                  {/* Affected indicator */}
                  {isAffected && !isRootCause && (
                    <text
                      textAnchor="middle"
                      dy={radius + 14}
                      className="fill-amber-500"
                      style={{ fontSize: 7 }}
                    >
                      affected (d{depths.get(node.id)})
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap gap-3 text-[9px] text-muted-foreground">
          {Object.entries(CONNECTION_TYPE_LABELS).map(([key, label]) => (
            <span key={key} className="flex items-center gap-1">
              <span className="h-0.5 w-4 rounded" style={{ backgroundColor: CONNECTION_COLORS[key] }} />
              {label}
            </span>
          ))}
        </div>

        {/* Selected equipment detail */}
        {rootNode && (
          <div className="mt-3 rounded-lg border border-border bg-card/50 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">{rootNode.name}</span>
              <Badge variant={rootNode.metrics.healthStatus === "healthy" ? "success" : "warning"} className="text-[8px]">
                {rootNode.metrics.healthStatus}
              </Badge>
            </div>
            <div className="mt-1 text-[10px] text-muted-foreground">
              {EQUIPMENT_TYPE_LABELS[rootNode.type]}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-[10px]">
              <div>Health: <span className="font-bold">{rootNode.metrics.healthScore}</span></div>
              <div>Upstream: <span className="font-bold">{getUpstream(graph, rootNode.id).length}</span></div>
              <div>Downstream: <span className="font-bold">{getDownstream(graph, rootNode.id).length}</span></div>
            </div>
            {affectedIds.length > 0 && (
              <div className="mt-2 text-[10px] text-amber-500">
                {affectedIds.length} equipment affected downstream
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
