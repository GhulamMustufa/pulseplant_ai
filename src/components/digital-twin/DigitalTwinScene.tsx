"use client";

import { Suspense, useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Grid, Environment, ContactShadows, Html } from "@react-three/drei";
import * as THREE from "three";
import { EquipmentModel, EQUIPMENT_3D_POSITIONS, getConnectionPath } from "./EquipmentModels";
import { EquipmentGraph, EquipmentNode, getDownstream } from "@/lib/equipment";

// ═══════════════════════════════════════════════════════════════
// 3D Connection pipes between equipment
// ═══════════════════════════════════════════════════════════════

function ConnectionPipe({
  path,
  isHighlighted,
  color,
}: {
  path: Array<[number, number, number]>;
  isHighlighted: boolean;
  color: string;
}) {
  if (path.length < 2) return null;

  const curve = useMemo(() => {
    const points = path.map((p) => new THREE.Vector3(...p));
    return new THREE.CatmullRomCurve3(points);
  }, [path]);

  const tubeGeo = useMemo(() => {
    return new THREE.TubeGeometry(curve, 20, isHighlighted ? 0.08 : 0.05, 8, false);
  }, [curve, isHighlighted]);

  const pipeColor = isHighlighted ? color : "#4b5563";

  return (
    <mesh geometry={tubeGeo}>
      <meshStandardMaterial
        color={pipeColor}
        roughness={0.5}
        metalness={0.5}
        emissive={isHighlighted ? pipeColor : "#000000"}
        emissiveIntensity={isHighlighted ? 0.2 : 0}
        transparent={!isHighlighted}
        opacity={isHighlighted ? 1 : 0.5}
      />
    </mesh>
  );
}

// ═══════════════════════════════════════════════════════════════
// Animated flow particles along pipes
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// Performance optimization: use frame throttling and memoize geometry
// to avoid unnecessary re-renders when the Digital Twin is inactive.
// ═══════════════════════════════════════════════════════════════

function FlowParticle({ path, speed, color, offset }: {
  path: Array<[number, number, number]>;
  speed: number;
  color: string;
  offset: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const curve = useMemo(() => {
    const points = path.map((p) => new THREE.Vector3(...p));
    return new THREE.CatmullRomCurve3(points);
  }, [path]);

  useFrame((state) => {
    if (!ref.current) return;
    // Skip animation if document is hidden (tab not visible)
    if (typeof document !== "undefined" && document.hidden) return;
    const t = ((state.clock.elapsedTime * speed + offset) % 1);
    const point = curve.getPoint(t);
    ref.current.position.set(point.x, point.y, point.z);
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.06, 8, 8]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} />
    </mesh>
  );
}

// ═══════════════════════════════════════════════════════════════
// Main 3D Scene
// ═══════════════════════════════════════════════════════════════

interface DigitalTwinSceneProps {
  graph: EquipmentGraph;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

function Scene({ graph, selectedId, onSelect }: DigitalTwinSceneProps) {
  const selectedNode = selectedId ? graph.nodes.find((n) => n.id === selectedId) : null;
  const affectedIds = selectedId
    ? graph.nodes.filter((n) => n.isAffected).map((n) => n.id)
    : [];

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 15, 5]} intensity={0.8} castShadow />
      <directionalLight position={[-10, 10, -5]} intensity={0.3} />
      <pointLight position={[0, 8, 0]} intensity={0.3} color="#10b981" />

      {/* Equipment models */}
      {graph.nodes.map((node) => {
        const pos = EQUIPMENT_3D_POSITIONS[node.id];
        if (!pos) return null;
        return (
          <group key={node.id} position={pos}>
            <EquipmentModel
              node={node}
              isSelected={selectedId === node.id}
              onClick={() => onSelect(selectedId === node.id ? null : node.id)}
            />
          </group>
        );
      })}

      {/* Connection pipes */}
      {graph.dependencies.map((dep) => {
        const path = getConnectionPath(dep.fromId, dep.toId);
        const isHighlighted =
          selectedId === dep.fromId ||
          (selectedId !== null && affectedIds.includes(dep.toId));
        const color = dep.connectionType === "fluid" ? "#38bdf8" :
                      dep.connectionType === "electrical" ? "#fbbf24" :
                      dep.connectionType === "control" ? "#a78bfa" : "#94a3b8";

        return (
          <group key={`${dep.fromId}-${dep.toId}`}>
            <ConnectionPipe path={path} isHighlighted={isHighlighted} color={color} />
            {/* Flow particles only when running */}
            {isHighlighted && (
              <>
                <FlowParticle path={path} speed={0.3} color={color} offset={0} />
                <FlowParticle path={path} speed={0.3} color={color} offset={0.33} />
                <FlowParticle path={path} speed={0.3} color={color} offset={0.66} />
              </>
            )}
          </group>
        );
      })}

      {/* Ground grid */}
      <Grid
        args={[30, 30]}
        cellSize={0.5}
        cellThickness={0.5}
        cellColor="#4b5563"
        sectionSize={2}
        sectionThickness={1}
        sectionColor="#6b7280"
        fadeDistance={25}
        fadeStrength={1}
        position={[0, -0.55, 0]}
        infiniteGrid
      />

      {/* Contact shadows */}
      <ContactShadows
        position={[0, -0.54, 0]}
        opacity={0.4}
        scale={20}
        blur={2}
        far={4}
      />

      {/* Environment for reflections */}
      <Environment preset="city" />

      {/* Camera controls */}
      <OrbitControls
        enablePan
        enableZoom
        enableRotate
        minDistance={5}
        maxDistance={25}
        maxPolarAngle={Math.PI / 2.1}
        target={[0, 0.5, 0]}
      />
    </>
  );
}

export function DigitalTwinScene({ graph, selectedId, onSelect }: DigitalTwinSceneProps) {
  return (
    <Canvas
      shadows
      camera={{ position: [8, 8, 12], fov: 45 }}
      style={{ background: "linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)" }}
      className="dark:bg-gradient-to-br dark:from-slate-900 dark:to-slate-800"
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <Suspense fallback={
        <Html center>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-sky-500 border-t-transparent" />
            Loading 3D model...
          </div>
        </Html>
      }>
        <Scene graph={graph} selectedId={selectedId} onSelect={onSelect} />
      </Suspense>
    </Canvas>
  );
}
