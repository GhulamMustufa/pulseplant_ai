"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { EquipmentNode, EquipmentType } from "@/lib/equipment";

// ═══════════════════════════════════════════════════════════════
// Procedural 3D equipment models built from primitives
// These use gray-shaded materials with dark outlines matching the
// isometric engineering illustration aesthetic.
// ═══════════════════════════════════════════════════════════════

const GRAY_MATERIAL = new THREE.MeshStandardMaterial({
  color: 0x9ca3af,
  roughness: 0.65,
  metalness: 0.35,
});

const DARK_GRAY_MATERIAL = new THREE.MeshStandardMaterial({
  color: 0x4b5563,
  roughness: 0.6,
  metalness: 0.4,
});

const PIPE_MATERIAL = new THREE.MeshStandardMaterial({
  color: 0x6b7280,
  roughness: 0.5,
  metalness: 0.5,
});

function getHealthColor(node: EquipmentNode): number {
  if (node.metrics.healthStatus === "critical") return 0xef4444;
  if (node.metrics.healthStatus === "warning") return 0xf59e0b;
  if (node.isRootCause) return 0xf59e0b;
  if (node.isAffected) return 0xf59e0b;
  return 0x10b981;
}

function getHealthEmissive(node: EquipmentNode): number {
  if (node.metrics.healthStatus === "critical") return 0xef4444;
  if (node.metrics.healthStatus === "warning" || node.isRootCause) return 0xf59e0b;
  return 0x000000;
}

// ═══════════════════════════════════════════════════════════════
// Pump model — motor + pump body + pipes
// ═══════════════════════════════════════════════════════════════

function PumpModel({ node, isSelected, onClick }: {
  node: EquipmentNode;
  isSelected: boolean;
  onClick: () => void;
}) {
  const fanRef = useRef<THREE.Mesh>(null);
  const motorRef = useRef<THREE.Mesh>(null);
  const healthColor = getHealthColor(node);
  const emissive = getHealthEmissive(node);

  useFrame((state) => {
    if (fanRef.current) {
      // Skip animation if document is hidden (performance optimization)
      if (typeof document !== "undefined" && document.hidden) return;
      const speed = node.status === "running" ? 8 : 0;
      fanRef.current.rotation.z = state.clock.elapsedTime * speed;
    }
    if (motorRef.current) {
      if (typeof document !== "undefined" && document.hidden) return;
      const speed = node.status === "running" ? 6 : 0;
      motorRef.current.rotation.x = state.clock.elapsedTime * speed;
    }
  });

  const selectionMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: isSelected ? 0x10b981 : 0x9ca3af,
      roughness: 0.55,
      metalness: 0.4,
      emissive: isSelected ? 0x10b981 : emissive,
      emissiveIntensity: isSelected ? 0.15 : emissive ? 0.08 : 0,
    });
    return mat;
  }, [isSelected, emissive]);

  return (
    <group onClick={(e) => { e.stopPropagation(); onClick(); }}>
      {/* Base plate */}
      <mesh position={[0, -0.5, 0]} material={DARK_GRAY_MATERIAL} castShadow receiveShadow>
        <boxGeometry args={[3, 0.15, 2]} />
      </mesh>

      {/* Motor body (cylinder) */}
      <mesh position={[-0.8, 0.2, 0]} material={selectionMaterial} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 1.4, 24]} />
        <mesh ref={motorRef} />
      </mesh>

      {/* Motor cooling fins */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh
          key={i}
          position={[-0.8, 0.2, 0]}
          rotation={[0, (i / 8) * Math.PI * 2, 0]}
          material={DARK_GRAY_MATERIAL}
          castShadow
        >
          <boxGeometry args={[0.08, 1.3, 1.1]} />
        </mesh>
      ))}

      {/* Motor end cap */}
      <mesh position={[-1.5, 0.2, 0]} rotation={[0, 0, Math.PI / 2]} material={DARK_GRAY_MATERIAL} castShadow>
        <cylinderGeometry args={[0.52, 0.52, 0.2, 24]} />
      </mesh>

      {/* Coupling between motor and pump */}
      <mesh position={[-0.1, 0.2, 0]} material={GRAY_MATERIAL} castShadow>
        <cylinderGeometry args={[0.25, 0.25, 0.3, 16]} />
      </mesh>

      {/* Pump body (volute) */}
      <mesh position={[0.4, 0.1, 0]} material={selectionMaterial} castShadow>
        <cylinderGeometry args={[0.6, 0.7, 0.6, 24]} />
      </mesh>

      {/* Pump top dome */}
      <mesh position={[0.4, 0.5, 0]} material={selectionMaterial} castShadow>
        <sphereGeometry args={[0.35, 16, 8]} />
      </mesh>

      {/* Fan inside pump (visible through gap) */}
      <mesh ref={fanRef} position={[0.4, 0.2, 0]} material={DARK_GRAY_MATERIAL}>
        <torusGeometry args={[0.3, 0.05, 4, 8]} />
      </mesh>
      <mesh position={[0.4, 0.2, 0]} material={DARK_GRAY_MATERIAL}>
        <boxGeometry args={[0.6, 0.04, 0.04]} />
      </mesh>

      {/* Outlet pipe going up */}
      <mesh position={[0.4, 1.0, 0]} material={PIPE_MATERIAL} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 1.0, 16]} />
      </mesh>
      {/* Outlet pipe horizontal */}
      <mesh position={[0.8, 1.4, 0]} rotation={[0, 0, Math.PI / 2]} material={PIPE_MATERIAL} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.8, 16]} />
      </mesh>

      {/* Inlet pipe from left */}
      <mesh position={[-0.1, -0.2, 0]} rotation={[0, 0, Math.PI / 2]} material={PIPE_MATERIAL} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.6, 16]} />
      </mesh>

      {/* Health indicator light */}
      <mesh position={[0.4, 0.8, 0.35]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial
          color={healthColor}
          emissive={healthColor}
          emissiveIntensity={node.status === "running" ? 0.8 : 0.3}
        />
      </mesh>

      {/* Selection ring */}
      {isSelected && (
        <mesh position={[0, -0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.2, 1.35, 32]} />
          <meshBasicMaterial color={0x10b981} side={THREE.DoubleSide} transparent opacity={0.6} />
        </mesh>
      )}

      {/* Label */}
      <mesh position={[0, 1.8, 0]}>
        <sprite scale={[1.5, 0.3, 1]}>
          <spriteMaterial>
            <canvasTexture attach="map" {...createLabelTexture(node.name, healthColor)} />
          </spriteMaterial>
        </sprite>
      </mesh>
    </group>
  );
}

// ═══════════════════════════════════════════════════════════════
// Chiller model — large box with fins and pipes
// ═══════════════════════════════════════════════════════════════

function ChillerModel({ node, isSelected, onClick }: {
  node: EquipmentNode;
  isSelected: boolean;
  onClick: () => void;
}) {
  const fanRefs = useRef<THREE.Mesh[]>([]);
  const healthColor = getHealthColor(node);
  const emissive = getHealthEmissive(node);

  useFrame((state) => {
    fanRefs.current.forEach((fan, i) => {
      if (fan) fan.rotation.y = state.clock.elapsedTime * (node.status === "running" ? 3 + i * 0.5 : 0);
    });
  });

  const bodyMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: isSelected ? 0x10b981 : 0x9ca3af,
    roughness: 0.6,
    metalness: 0.35,
    emissive: isSelected ? 0x10b981 : emissive,
    emissiveIntensity: isSelected ? 0.12 : emissive ? 0.06 : 0,
  }), [isSelected, emissive]);

  return (
    <group onClick={(e) => { e.stopPropagation(); onClick(); }}>
      {/* Base */}
      <mesh position={[0, -0.5, 0]} material={DARK_GRAY_MATERIAL} castShadow receiveShadow>
        <boxGeometry args={[3.5, 0.15, 2.5]} />
      </mesh>

      {/* Main body */}
      <mesh position={[0, 0.3, 0]} material={bodyMaterial} castShadow receiveShadow>
        <boxGeometry args={[3, 1.6, 2]} />
      </mesh>

      {/* Cooling fins on top */}
      {Array.from({ length: 10 }).map((_, i) => (
        <mesh
          key={`fin-${i}`}
          position={[-1.2 + i * 0.27, 1.2, 0]}
          material={DARK_GRAY_MATERIAL}
          castShadow
        >
          <boxGeometry args={[0.08, 0.2, 1.8]} />
        </mesh>
      ))}

      {/* Fan housings on top */}
      {[-0.8, 0, 0.8].map((x, i) => (
        <group key={`fan-${i}`} position={[x, 1.5, 0]}>
          <mesh material={DARK_GRAY_MATERIAL} castShadow>
            <cylinderGeometry args={[0.35, 0.35, 0.15, 16]} />
          </mesh>
          <mesh
            ref={(el) => { if (el) fanRefs.current[i] = el; }}
            position={[0, 0.1, 0]}
            material={GRAY_MATERIAL}
          >
            <boxGeometry args={[0.6, 0.02, 0.08]} />
          </mesh>
          <mesh
            ref={(el) => { if (el) fanRefs.current[i + 3] = el; }}
            position={[0, 0.1, 0]}
            rotation={[0, Math.PI / 2, 0]}
            material={GRAY_MATERIAL}
          >
            <boxGeometry args={[0.6, 0.02, 0.08]} />
          </mesh>
        </group>
      ))}

      {/* Inlet/outlet pipes */}
      <mesh position={[-1.7, 0.3, 0]} rotation={[0, 0, Math.PI / 2]} material={PIPE_MATERIAL} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.6, 16]} />
      </mesh>
      <mesh position={[1.7, 0.3, 0]} rotation={[0, 0, Math.PI / 2]} material={PIPE_MATERIAL} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.6, 16]} />
      </mesh>

      {/* Health indicator */}
      <mesh position={[1.3, 0.9, 1.01]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial
          color={healthColor}
          emissive={healthColor}
          emissiveIntensity={node.status === "running" ? 0.8 : 0.3}
        />
      </mesh>

      {/* Selection ring */}
      {isSelected && (
        <mesh position={[0, -0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.5, 1.65, 32]} />
          <meshBasicMaterial color={0x10b981} side={THREE.DoubleSide} transparent opacity={0.6} />
        </mesh>
      )}

      {/* Label */}
      <mesh position={[0, 2.2, 0]}>
        <sprite scale={[1.8, 0.36, 1]}>
          <spriteMaterial>
            <canvasTexture attach="map" {...createLabelTexture(node.name, healthColor)} />
          </spriteMaterial>
        </sprite>
      </mesh>
    </group>
  );
}

// ═══════════════════════════════════════════════════════════════
// Heat Exchanger model — plate stack
// ═══════════════════════════════════════════════════════════════

function HeatExchangerModel({ node, isSelected, onClick }: {
  node: EquipmentNode;
  isSelected: boolean;
  onClick: () => void;
}) {
  const healthColor = getHealthColor(node);
  const emissive = getHealthEmissive(node);

  const bodyMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: isSelected ? 0x10b981 : 0x9ca3af,
    roughness: 0.6,
    metalness: 0.35,
    emissive: isSelected ? 0x10b981 : emissive,
    emissiveIntensity: isSelected ? 0.12 : emissive ? 0.06 : 0,
  }), [isSelected, emissive]);

  return (
    <group onClick={(e) => { e.stopPropagation(); onClick(); }}>
      {/* Base */}
      <mesh position={[0, -0.5, 0]} material={DARK_GRAY_MATERIAL} castShadow receiveShadow>
        <boxGeometry args={[2.5, 0.15, 1.8]} />
      </mesh>

      {/* End plates */}
      <mesh position={[-0.9, 0.3, 0]} material={DARK_GRAY_MATERIAL} castShadow>
        <boxGeometry args={[0.12, 1.4, 1.4]} />
      </mesh>
      <mesh position={[0.9, 0.3, 0]} material={DARK_GRAY_MATERIAL} castShadow>
        <boxGeometry args={[0.12, 1.4, 1.4]} />
      </mesh>

      {/* Heat exchange plates */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh
          key={i}
          position={[-0.65 + i * 0.18, 0.3, 0]}
          material={bodyMaterial}
          castShadow
        >
          <boxGeometry args={[0.06, 1.3, 1.3]} />
        </mesh>
      ))}

      {/* Top bar */}
      <mesh position={[0, 1.1, 0]} material={DARK_GRAY_MATERIAL} castShadow>
        <boxGeometry args={[2, 0.1, 1.5]} />
      </mesh>

      {/* Pipes */}
      <mesh position={[-1.2, 0.3, 0]} rotation={[0, 0, Math.PI / 2]} material={PIPE_MATERIAL} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 0.6, 12]} />
      </mesh>
      <mesh position={[1.2, 0.3, 0]} rotation={[0, 0, Math.PI / 2]} material={PIPE_MATERIAL} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 0.6, 12]} />
      </mesh>

      {/* Health indicator */}
      <mesh position={[0.8, 0.9, 0.71]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial
          color={healthColor}
          emissive={healthColor}
          emissiveIntensity={0.8}
        />
      </mesh>

      {/* Selection ring */}
      {isSelected && (
        <mesh position={[0, -0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.0, 1.15, 32]} />
          <meshBasicMaterial color={0x10b981} side={THREE.DoubleSide} transparent opacity={0.6} />
        </mesh>
      )}

      {/* Label */}
      <mesh position={[0, 1.6, 0]}>
        <sprite scale={[1.8, 0.36, 1]}>
          <spriteMaterial>
            <canvasTexture attach="map" {...createLabelTexture(node.name, healthColor)} />
          </spriteMaterial>
        </sprite>
      </mesh>
    </group>
  );
}

// ═══════════════════════════════════════════════════════════════
// Cooling Distribution Loop — pipes forming a loop
// ═══════════════════════════════════════════════════════════════

function CoolingLoopModel({ node, isSelected, onClick }: {
  node: EquipmentNode;
  isSelected: boolean;
  onClick: () => void;
}) {
  const healthColor = getHealthColor(node);

  const loopMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: isSelected ? 0x10b981 : 0x6b7280,
    roughness: 0.5,
    metalness: 0.5,
  }), [isSelected]);

  return (
    <group onClick={(e) => { e.stopPropagation(); onClick(); }}>
      {/* Base */}
      <mesh position={[0, -0.5, 0]} material={DARK_GRAY_MATERIAL} receiveShadow>
        <boxGeometry args={[2.5, 0.1, 2]} />
      </mesh>

      {/* Loop pipes forming a rectangle */}
      {/* Bottom pipe */}
      <mesh position={[0, 0, 0]} material={loopMaterial} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 2, 12]} />
      </mesh>
      {/* Top pipe */}
      <mesh position={[0, 0.8, 0]} material={loopMaterial} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 2, 12]} />
      </mesh>
      {/* Left pipe */}
      <mesh position={[-0.9, 0.4, 0]} rotation={[0, 0, Math.PI / 2]} material={loopMaterial} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.8, 12]} />
      </mesh>
      {/* Right pipe */}
      <mesh position={[0.9, 0.4, 0]} rotation={[0, 0, Math.PI / 2]} material={loopMaterial} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.8, 12]} />
      </mesh>

      {/* Valve on top */}
      <mesh position={[0, 1.0, 0]} material={DARK_GRAY_MATERIAL} castShadow>
        <boxGeometry args={[0.3, 0.2, 0.3]} />
      </mesh>
      <mesh position={[0, 1.2, 0]} rotation={[0, 0, 0]} material={GRAY_MATERIAL}>
        <cylinderGeometry args={[0.04, 0.04, 0.2, 8]} />
      </mesh>

      {/* Flow indicator (animated dots would need shader, use small spheres) */}
      <mesh position={[0, 0.8, 0]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color={healthColor} emissive={healthColor} emissiveIntensity={0.5} />
      </mesh>

      {/* Selection ring */}
      {isSelected && (
        <mesh position={[0, -0.44, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.0, 1.15, 32]} />
          <meshBasicMaterial color={0x10b981} side={THREE.DoubleSide} transparent opacity={0.6} />
        </mesh>
      )}

      {/* Label */}
      <mesh position={[0, 1.6, 0]}>
        <sprite scale={[1.8, 0.36, 1]}>
          <spriteMaterial>
            <canvasTexture attach="map" {...createLabelTexture(node.name, healthColor)} />
          </spriteMaterial>
        </sprite>
      </mesh>
    </group>
  );
}

// ═══════════════════════════════════════════════════════════════
// Control Panel model — tall cabinet
// ═══════════════════════════════════════════════════════════════

function ControlPanelModel({ node, isSelected, onClick }: {
  node: EquipmentNode;
  isSelected: boolean;
  onClick: () => void;
}) {
  const healthColor = getHealthColor(node);
  const blinkRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (blinkRef.current) {
      const mat = blinkRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.3 + Math.sin(state.clock.elapsedTime * 3) * 0.3;
    }
  });

  const bodyMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: isSelected ? 0x10b981 : 0x6b7280,
    roughness: 0.55,
    metalness: 0.45,
  }), [isSelected]);

  return (
    <group onClick={(e) => { e.stopPropagation(); onClick(); }}>
      {/* Base */}
      <mesh position={[0, -0.5, 0]} material={DARK_GRAY_MATERIAL} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.15, 1.2]} />
      </mesh>

      {/* Cabinet body */}
      <mesh position={[0, 0.5, 0]} material={bodyMaterial} castShadow receiveShadow>
        <boxGeometry args={[1.5, 2.2, 0.9]} />
      </mesh>

      {/* Door panel */}
      <mesh position={[0, 0.5, 0.46]} material={DARK_GRAY_MATERIAL}>
        <boxGeometry args={[1.3, 2.0, 0.04]} />
      </mesh>

      {/* Display screen */}
      <mesh position={[0, 1.2, 0.48]}>
        <boxGeometry args={[0.8, 0.4, 0.02]} />
        <meshStandardMaterial color={0x0f172a} emissive={0x10b981} emissiveIntensity={0.15} />
      </mesh>

      {/* Indicator LEDs */}
      {[-0.3, 0, 0.3].map((x, i) => (
        <mesh key={i} ref={i === 1 ? blinkRef : undefined} position={[x, 0.7, 0.48]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial
            color={i === 0 ? 0x10b981 : i === 1 ? 0xf59e0b : 0x38bdf8}
            emissive={i === 0 ? 0x10b981 : i === 1 ? 0xf59e0b : 0x38bdf8}
            emissiveIntensity={0.6}
          />
        </mesh>
      ))}

      {/* Breaker switches */}
      {Array.from({ length: 4 }).map((_, i) => (
        <mesh key={`switch-${i}`} position={[-0.45 + i * 0.3, 0.3, 0.48]} material={GRAY_MATERIAL}>
          <boxGeometry args={[0.12, 0.15, 0.03]} />
        </mesh>
      ))}

      {/* Cable conduit going down */}
      <mesh position={[0, -0.3, 0.4]} material={PIPE_MATERIAL}>
        <cylinderGeometry args={[0.08, 0.08, 0.5, 8]} />
      </mesh>

      {/* Health indicator */}
      <mesh position={[0.6, 1.5, 0.48]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color={healthColor} emissive={healthColor} emissiveIntensity={0.6} />
      </mesh>

      {/* Selection ring */}
      {isSelected && (
        <mesh position={[0, -0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.8, 0.95, 32]} />
          <meshBasicMaterial color={0x10b981} side={THREE.DoubleSide} transparent opacity={0.6} />
        </mesh>
      )}

      {/* Label */}
      <mesh position={[0, 2.0, 0]}>
        <sprite scale={[1.6, 0.32, 1]}>
          <spriteMaterial>
            <canvasTexture attach="map" {...createLabelTexture(node.name, healthColor)} />
          </spriteMaterial>
        </sprite>
      </mesh>
    </group>
  );
}

// ═══════════════════════════════════════════════════════════════
// Label texture helper
// ═══════════════════════════════════════════════════════════════

function createLabelTexture(text: string, color: number): { image: HTMLCanvasElement } {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
  ctx.fillRect(0, 0, 256, 64);
  const hex = "#" + color.toString(16).padStart(6, "0");
  ctx.strokeStyle = hex;
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 252, 60);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 32);
  return { image: canvas };
}

// ═══════════════════════════════════════════════════════════════
// Main equipment model dispatcher
// ═══════════════════════════════════════════════════════════════

export function EquipmentModel({
  node,
  isSelected,
  onClick,
}: {
  node: EquipmentNode;
  isSelected: boolean;
  onClick: () => void;
}) {
  switch (node.type) {
    case "pump":
      return <PumpModel node={node} isSelected={isSelected} onClick={onClick} />;
    case "chiller":
      return <ChillerModel node={node} isSelected={isSelected} onClick={onClick} />;
    case "heat-exchanger":
      return <HeatExchangerModel node={node} isSelected={isSelected} onClick={onClick} />;
    case "cooling-loop":
      return <CoolingLoopModel node={node} isSelected={isSelected} onClick={onClick} />;
    case "control-panel":
      return <ControlPanelModel node={node} isSelected={isSelected} onClick={onClick} />;
    default:
      return null;
  }
}

// Position mapping for the 3D scene
export const EQUIPMENT_3D_POSITIONS: Record<string, [number, number, number]> = {
  "ECP-01": [-5, 0, -2],
  "CHW-P-02": [-5, 0, 2],
  "CHL-01": [-1, 0, 2],
  "HEX-01": [3, 0, 0],
  "CDL-01": [6, 0, 2],
};

// Connection paths for 3D pipes between equipment
export function getConnectionPath(
  fromId: string,
  toId: string,
): Array<[number, number, number]> {
  const from = EQUIPMENT_3D_POSITIONS[fromId];
  const to = EQUIPMENT_3D_POSITIONS[toId];
  if (!from || !to) return [];
  // Simple L-shaped path
  return [
    [from[0], 0.5, from[2]],
    [(from[0] + to[0]) / 2, 0.5, from[2]],
    [(from[0] + to[0]) / 2, 0.5, to[2]],
    [to[0], 0.5, to[2]],
  ];
}
