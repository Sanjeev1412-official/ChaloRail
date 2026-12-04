"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Text } from "@react-three/drei";
import type { CoachCompositionItem } from "@/types/railway";
import type { TrainCoachTheme } from "@/lib/coachThemes";
import { LocomotiveMesh } from "./LocomotiveMesh";
import { FullTrainCoachShell } from "./FullTrainCoachShell";

export type FullTrainCameraMode =
  | "FOLLOW_COACH"
  | "TRAIN_OVERVIEW"
  | "LOCO_FRONT";

export const TRAIN_COACH_LENGTH = 21.2;
export const TRAIN_COACH_GAP = 0.8;
export const TRAIN_COACH_PITCH = TRAIN_COACH_LENGTH + TRAIN_COACH_GAP;
export const TRAIN_FIRST_COACH_Z = 18.6;

interface FullTrainSceneProps {
  trainNumber: string;
  trainName?: string;
  coaches: CoachCompositionItem[];
  activeCoachId: string;
  theme: TrainCoachTheme;
  cutawayRoof: boolean;
  hideActiveCoachShell?: boolean;
  onSelectCoach: (coach: CoachCompositionItem) => void;
}

export const FullTrainScene = React.memo(function FullTrainScene({
  trainNumber,
  trainName,
  coaches,
  activeCoachId,
  theme,
  cutawayRoof,
  hideActiveCoachShell = false,
  onSelectCoach,
}: FullTrainSceneProps) {
  const sleeperRef = useRef<THREE.InstancedMesh>(null);
  const mastRef = useRef<THREE.InstancedMesh>(null);
  const armRef = useRef<THREE.InstancedMesh>(null);
  const canopyPillarRef = useRef<THREE.InstancedMesh>(null);

  const totalCoaches = coaches.length;
  const locoZ = 0;
  const trainEndZ =
    TRAIN_FIRST_COACH_Z + Math.max(0, totalCoaches - 1) * TRAIN_COACH_PITCH + 12;
  const trackLength = trainEndZ + 32;
  const trackCenterZ = (trainEndZ - 16) / 2;

  const activeCoachIndex = useMemo(() => {
    const idx = coaches.findIndex(
      (c) => c.coachId.toUpperCase() === activeCoachId.toUpperCase()
    );
    return idx >= 0 ? idx : 0;
  }, [coaches, activeCoachId]);

  const activeCoachZ = TRAIN_FIRST_COACH_Z + activeCoachIndex * TRAIN_COACH_PITCH;

  const sleeperCount = Math.min(340, Math.max(50, Math.ceil(trackLength / 1.4)));
  const mastCount = Math.min(26, Math.max(4, Math.ceil(trackLength / 28)));
  const pillarCount = Math.min(24, Math.max(4, Math.ceil(trackLength / 28)));

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const startZ = -18;

    if (sleeperRef.current) {
      for (let i = 0; i < sleeperCount; i++) {
        const z = startZ + (i / (sleeperCount - 1)) * trackLength;
        dummy.position.set(0, -0.52, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        sleeperRef.current.setMatrixAt(i, dummy.matrix);
      }
      sleeperRef.current.instanceMatrix.needsUpdate = true;
    }

    if (mastRef.current && armRef.current) {
      for (let i = 0; i < mastCount; i++) {
        const z = startZ + 4 + i * 28;
        dummy.position.set(2.55, 2.05, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mastRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(1.25, 4.1, z);
        dummy.updateMatrix();
        armRef.current.setMatrixAt(i, dummy.matrix);
      }
      mastRef.current.instanceMatrix.needsUpdate = true;
      armRef.current.instanceMatrix.needsUpdate = true;
    }

    if (canopyPillarRef.current) {
      for (let i = 0; i < pillarCount; i++) {
        const z = startZ + 6 + i * 28;
        dummy.position.set(-4.1, 2.05, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        canopyPillarRef.current.setMatrixAt(i, dummy.matrix);
      }
      canopyPillarRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [sleeperCount, mastCount, pillarCount, trackLength]);

  return (
    <group>
      {/* Indian Railways Boarding Platform (Left Side X = -3.85) */}
      <group>
        <mesh position={[-3.85, -0.1, trackCenterZ]} receiveShadow>
          <boxGeometry args={[3.9, 0.72, trackLength]} />
          <meshStandardMaterial color="#1E293B" roughness={0.9} />
        </mesh>
        <mesh position={[-1.98, 0.27, trackCenterZ]}>
          <boxGeometry args={[0.14, 0.015, trackLength]} />
          <meshStandardMaterial color="#FACC15" roughness={0.5} />
        </mesh>
        <mesh position={[-4.2, 4.0, trackCenterZ]}>
          <boxGeometry args={[3.4, 0.1, trackLength]} />
          <meshStandardMaterial color="#334155" roughness={0.7} transparent opacity={0.45} />
        </mesh>
        <instancedMesh
          ref={canopyPillarRef}
          args={[undefined, undefined, pillarCount]}
        >
          <cylinderGeometry args={[0.12, 0.14, 3.8, 10]} />
          <meshStandardMaterial color="#64748B" metalness={0.6} roughness={0.4} />
        </instancedMesh>

        <group position={[-2.9, 3.35, activeCoachZ]}>
          <mesh>
            <boxGeometry args={[0.12, 0.55, 1.85]} />
            <meshStandardMaterial color="#0F172A" />
          </mesh>
          <Text
            position={[0.08, 0, 0]}
            rotation={[0, Math.PI / 2, 0]}
            fontSize={0.28}
            color="#38BDF8"
            anchorX="center"
            anchorY="middle"
          >
            {`BOARDING: ${activeCoachId}`}
          </Text>
        </group>
      </group>

      {/* Ballast Track Bed */}
      <mesh position={[0, -0.62, trackCenterZ]} receiveShadow>
        <boxGeometry args={[4.4, 0.16, trackLength]} />
        <meshStandardMaterial color="#1E293B" roughness={0.95} />
      </mesh>

      {/* Broad-Gauge Steel Rails */}
      <mesh position={[-0.84, -0.44, trackCenterZ]}>
        <boxGeometry args={[0.08, 0.1, trackLength]} />
        <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0.84, -0.44, trackCenterZ]}>
        <boxGeometry args={[0.08, 0.1, trackLength]} />
        <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.3} />
      </mesh>

      {/* Instanced Concrete Sleepers */}
      <instancedMesh
        ref={sleeperRef}
        args={[undefined, undefined, sleeperCount]}
      >
        <boxGeometry args={[2.6, 0.1, 0.24]} />
        <meshStandardMaterial color="#334155" roughness={0.92} />
      </instancedMesh>

      {/* Instanced OHE Electrification Masts & Cantilevers */}
      <instancedMesh ref={mastRef} args={[undefined, undefined, mastCount]}>
        <boxGeometry args={[0.16, 4.9, 0.16]} />
        <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={armRef} args={[undefined, undefined, mastCount]}>
        <boxGeometry args={[2.65, 0.08, 0.08]} />
        <meshStandardMaterial color="#64748B" metalness={0.7} roughness={0.35} />
      </instancedMesh>

      {/* Continuous Overhead 25kV Catenary Contact Wire */}
      <mesh position={[0, 3.95, trackCenterZ]}>
        <boxGeometry args={[0.025, 0.025, trackLength]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 4.35, trackCenterZ]}>
        <boxGeometry args={[0.02, 0.02, trackLength]} />
        <meshStandardMaterial color="#64748B" metalness={0.9} roughness={0.25} />
      </mesh>

      {/* Front Locomotive */}
      <LocomotiveMesh
        positionZ={locoZ}
        trainNumber={trainNumber}
        theme={theme}
      />

      {/* Every Coach in the Rake in Exact Position Order */}
      {coaches.map((coach, idx) => {
        if (hideActiveCoachShell && idx === activeCoachIndex) {
          return null;
        }
        return (
          <FullTrainCoachShell
            key={`${coach.position}-${coach.coachId}`}
            coach={coach}
            positionZ={TRAIN_FIRST_COACH_Z + idx * TRAIN_COACH_PITCH}
            coachLength={TRAIN_COACH_LENGTH}
            trainNumber={trainNumber}
            trainName={trainName}
            theme={theme}
            isSelected={
              coach.coachId.toUpperCase() === activeCoachId.toUpperCase()
            }
            isLastCoach={idx === coaches.length - 1}
            cutawayRoof={cutawayRoof}
            onSelectCoach={onSelectCoach}
          />
        );
      })}
    </group>
  );
});
