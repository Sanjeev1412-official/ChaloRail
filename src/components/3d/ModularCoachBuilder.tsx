"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import type { CoachSchema } from "@/lib/coachSchemas";
import type { TrainCoachTheme } from "@/lib/coachThemes";
import {
  SeatMesh,
  type CoachRenderStyle,
  type SeatVisualState,
} from "./SeatMesh";
import {
  getCoachLiveryTexture,
  getSpeckledFloorTexture,
} from "./proceduralTextures";
import type { CameraPreset, CoachAvailabilityMode, CoachCategory } from "@/types/railway";

interface ModularCoachBuilderProps {
  schema: CoachSchema;
  theme: TrainCoachTheme;
  renderStyle: CoachRenderStyle;
  cameraPreset: CameraPreset;
  mode: CoachAvailabilityMode;
  vacantSeats: number[];
  splitVacantSeats?: number[];
  selectedSeats: number[];
  topRecommendedSeats: number[];
  hoveredSeat: number | null;
  hideTracks?: boolean;
  onHoverSeat: (seatNumber: number | null) => void;
  onSelectSeat: (seatNumber: number) => void;
}

export const ModularCoachBuilder = React.memo(function ModularCoachBuilder({
  schema,
  theme,
  renderStyle,
  cameraPreset,
  mode,
  vacantSeats,
  splitVacantSeats = [],
  selectedSeats,
  topRecommendedSeats,
  hoveredSeat,
  hideTracks = false,
  onHoverSeat,
  onSelectSeat,
}: ModularCoachBuilderProps) {
  const ribMeshRef = useRef<THREE.InstancedMesh>(null);
  const windowLeftRef = useRef<THREE.InstancedMesh>(null);
  const windowRightRef = useRef<THREE.InstancedMesh>(null);
  const sleeperTieRef = useRef<THREE.InstancedMesh>(null);

  const coachLength = schema.totalBays * schema.bayLength + 2.4;
  const halfLength = coachLength / 2;
  const halfWidth = schema.coachWidth / 2;
  const isFirstPersonOrWalk =
    cameraPreset === "FIRST_PERSON_POV" || cameraPreset === "AISLE_WALK";

  const floorTexture = useMemo(
    () => getSpeckledFloorTexture(theme.floorColor),
    [theme.floorColor]
  );
  const bodyTexture = useMemo(
    () =>
      getCoachLiveryTexture({
        category: schema.code as CoachCategory,
        rakeType: theme.rakeType,
        themeId: theme.id,
        coachId: schema.code,
      }),
    [schema.code, theme.rakeType, theme.id]
  );

  const bayCenters = useMemo(() => {
    const startZ = -((schema.totalBays - 1) * schema.bayLength) / 2;
    return Array.from({ length: schema.totalBays }, (_, i) => ({
      bayNumber: i + 1,
      z: startZ + i * schema.bayLength,
    }));
  }, [schema.totalBays, schema.bayLength]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const startZ = -((schema.totalBays - 1) * schema.bayLength) / 2;

    if (ribMeshRef.current) {
      for (let i = 0; i <= schema.totalBays; i++) {
        const z = startZ - schema.bayLength / 2 + i * schema.bayLength;
        dummy.position.set(schema.code === "1A" ? -0.52 : -0.7, 1.24, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        ribMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      ribMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (windowLeftRef.current && windowRightRef.current) {
      for (let i = 0; i < schema.totalBays; i++) {
        const z = startZ + i * schema.bayLength;
        dummy.position.set(-halfWidth + 0.04, 1.34, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        windowLeftRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(halfWidth - 0.04, 1.34, z);
        dummy.updateMatrix();
        windowRightRef.current.setMatrixAt(i, dummy.matrix);
      }
      windowLeftRef.current.instanceMatrix.needsUpdate = true;
      windowRightRef.current.instanceMatrix.needsUpdate = true;
    }

    if (sleeperTieRef.current) {
      const tieCount = 28;
      for (let i = 0; i < tieCount; i++) {
        const z = -halfLength - 1 + (i / (tieCount - 1)) * (coachLength + 2);
        dummy.position.set(0, -0.52, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        sleeperTieRef.current.setMatrixAt(i, dummy.matrix);
      }
      sleeperTieRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [schema.totalBays, schema.bayLength, schema.code, halfWidth, halfLength, coachLength]);

  const vacantSet = useMemo(() => new Set(vacantSeats), [vacantSeats]);
  const splitVacantSet = useMemo(() => new Set(splitVacantSeats), [splitVacantSeats]);
  const selectedSet = useMemo(() => new Set(selectedSeats), [selectedSeats]);
  const recommendedSet = useMemo(
    () => new Set(topRecommendedSeats),
    [topRecommendedSeats]
  );

  const resolveVisualState = (seatNumber: number): SeatVisualState => {
    if (selectedSet.has(seatNumber)) return "SELECTED";
    if (mode !== "CURRENT_VACANCY") return "UNVERIFIED";
    if (vacantSet.has(seatNumber)) {
      if (recommendedSet.has(seatNumber)) return "TOP_RECOMMENDED";
      return "AVAILABLE";
    }
    if (splitVacantSet.has(seatNumber)) return "TOP_RECOMMENDED";
    return "BOOKED";
  };

  return (
    <group>
      {/* Broad-Gauge Railway Track Rails & Sleepers (when standalone) */}
      {!hideTracks && (
        <>
          <mesh position={[-0.84, -0.44, 0]}>
            <boxGeometry args={[0.07, 0.09, coachLength + 4]} />
            <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.35} />
          </mesh>
          <mesh position={[0.84, -0.44, 0]}>
            <boxGeometry args={[0.07, 0.09, coachLength + 4]} />
            <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.35} />
          </mesh>
          <instancedMesh ref={sleeperTieRef} args={[undefined, undefined, 28]}>
            <boxGeometry args={[2.55, 0.1, 0.22]} />
            <meshStandardMaterial color="#334155" roughness={0.95} />
          </instancedMesh>
        </>
      )}

      {/* Underframe Chassis Skirt, Twin Silver Air Tanks & Bogies */}
      <mesh position={[0, -0.18, 0]}>
        <boxGeometry args={[schema.coachWidth - 0.16, 0.24, coachLength - 0.4]} />
        <meshStandardMaterial color="#0F172A" metalness={0.5} roughness={0.65} />
      </mesh>
      {[0.75, 1.5].map((tz) => (
        <mesh
          key={tz}
          position={[-0.92, -0.22, tz]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.22, 0.22, 0.62, 16]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
      {[-halfLength + 2.8, halfLength - 2.8].map((bz) => (
        <group key={bz} position={[0, -0.32, bz]}>
          <mesh>
            <boxGeometry args={[2.2, 0.18, 2.2]} />
            <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.5} />
          </mesh>
          {[-0.75, 0.75].map((wz) => (
            <group key={wz}>
              <mesh position={[-0.84, -0.02, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.24, 0.24, 0.12, 16]} />
                <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
              </mesh>
              <mesh position={[0.84, -0.02, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.24, 0.24, 0.12, 16]} />
                <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Coach Floor Deck with Anti-Slip Texture */}
      <mesh position={[0, 0, 0]} receiveShadow>
        <boxGeometry args={[schema.coachWidth, 0.14, coachLength]} />
        <meshStandardMaterial
          color="#FFFFFF"
          map={floorTexture}
          roughness={0.82}
          metalness={0.1}
        />
      </mesh>

      {/* Aisle Carpet / Anti-Slip Runner Strip */}
      <mesh position={[schema.aisleX, 0.075, 0]} receiveShadow>
        <boxGeometry args={[0.64, 0.016, coachLength - 1.4]} />
        <meshStandardMaterial color={theme.aisleCarpetColor} roughness={0.88} />
      </mesh>

      {/* Lower Coach Side Skirt / Exterior Livery (Window Sill Down) */}
      <mesh position={[-halfWidth, 0.46, 0]}>
        <boxGeometry args={[0.09, 0.88, coachLength]} />
        <meshStandardMaterial
          map={bodyTexture}
          roughness={0.42}
          metalness={0.35}
        />
      </mesh>
      <mesh position={[halfWidth, 0.46, 0]}>
        <boxGeometry args={[0.09, 0.88, coachLength]} />
        <meshStandardMaterial
          map={bodyTexture}
          roughness={0.42}
          metalness={0.35}
        />
      </mesh>

      {/* Upper Translucent Side Walls */}
      <mesh position={[-halfWidth, 1.66, 0]}>
        <boxGeometry args={[0.07, 1.5, coachLength]} />
        <meshStandardMaterial
          color={theme.interiorWallColor}
          roughness={0.5}
          transparent
          opacity={isFirstPersonOrWalk ? 0.55 : 0.24}
        />
      </mesh>
      <mesh position={[halfWidth, 1.66, 0]}>
        <boxGeometry args={[0.07, 1.5, coachLength]} />
        <meshStandardMaterial
          color={theme.interiorWallColor}
          roughness={0.5}
          transparent
          opacity={isFirstPersonOrWalk ? 0.55 : 0.24}
        />
      </mesh>

      {/* Interior Ceiling AC Duct / Cutaway Roof (Visible in 1st-Person / Aisle Walk) */}
      {isFirstPersonOrWalk && (
        <group position={[0, 2.48, 0]}>
          <mesh>
            <boxGeometry args={[schema.coachWidth - 0.1, 0.08, coachLength - 0.2]} />
            <meshStandardMaterial color={theme.interiorWallColor} roughness={0.6} />
          </mesh>
          {/* Central LED Cove Light Strip */}
          <mesh position={[schema.aisleX, -0.05, 0]}>
            <boxGeometry args={[0.28, 0.02, coachLength - 1.6]} />
            <meshStandardMaterial
              color="#F8FAFC"
              emissive="#BAE6FD"
              emissiveIntensity={0.75}
            />
          </mesh>
        </group>
      )}

      {/* Vestibule End-Caps with Sliding Doors & Washroom Alcoves */}
      {[-halfLength + 0.1, halfLength - 0.1].map((ez, idx) => (
        <group key={idx} position={[0, 1.24, ez]}>
          <mesh>
            <boxGeometry args={[schema.coachWidth, 2.38, 0.16]} />
            <meshStandardMaterial color={theme.exteriorColor} roughness={0.5} />
          </mesh>
          {/* Vestibule Center Sliding Door with Porthole */}
          <mesh position={[0, -0.1, ez < 0 ? 0.09 : -0.09]}>
            <boxGeometry args={[0.85, 2.02, 0.03]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.32, ez < 0 ? 0.11 : -0.11]}>
            <boxGeometry args={[0.32, 0.42, 0.02]} />
            <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.15} />
          </mesh>
          {/* Left & Right Lavatory Doors with Brass Handles */}
          {[-1.08, 1.08].map((lx) => (
            <group key={lx} position={[lx, -0.1, ez < 0 ? 0.09 : -0.09]}>
              <mesh>
                <boxGeometry args={[0.62, 1.98, 0.03]} />
                <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.38} />
              </mesh>
              <mesh position={[lx < 0 ? 0.22 : -0.22, -0.05, ez < 0 ? 0.025 : -0.025]}>
                <boxGeometry args={[0.06, 0.14, 0.03]} />
                <meshStandardMaterial color="#FACC15" metalness={0.85} roughness={0.25} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Instanced Bay Partition Ribs */}
      <instancedMesh
        ref={ribMeshRef}
        args={[undefined, undefined, schema.totalBays + 1]}
      >
        <boxGeometry args={[schema.code === "1A" ? 1.95 : 1.66, 2.2, 0.05]} />
        <meshStandardMaterial
          color={theme.partitionColor}
          transparent
          opacity={
            schema.layoutType === "CHAIR_CAR"
              ? 0.05
              : schema.code === "1A"
              ? 0.72
              : 0.34
          }
          roughness={0.55}
        />
      </instancedMesh>

      {/* Instanced Bay Windows (Left & Right) */}
      <instancedMesh
        ref={windowLeftRef}
        args={[undefined, undefined, schema.totalBays]}
      >
        <boxGeometry args={[0.04, 0.9, schema.bayLength * 0.74]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#0284C7"
          emissiveIntensity={0.28}
          transparent
          opacity={0.42}
        />
      </instancedMesh>
      <instancedMesh
        ref={windowRightRef}
        args={[undefined, undefined, schema.totalBays]}
      >
        <boxGeometry args={[0.04, 0.9, schema.bayLength * 0.74]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#0284C7"
          emissiveIntensity={0.28}
          transparent
          opacity={0.42}
        />
      </instancedMesh>

      {/* Bay-Level Authentic Details (Tables, Grilles, Fans, Overhead Bins, Ladders) */}
      {bayCenters.map(({ bayNumber, z }) => (
        <group key={bayNumber} position={[0, 0, z]}>
          {/* Sleeper / AC Bay Details */}
          {schema.layoutType === "SLEEPER_AC" && (
            <>
              {/* Fold-out Window Snack Table with Cup Rim (Main Compartment) */}
              {theme.hasSnackTables && (
                <group position={[-halfWidth + 0.3, 0.84, 0]}>
                  <RoundedBox args={[0.52, 0.03, 0.36]} radius={0.01}>
                    <meshStandardMaterial color="#CBD5E1" metalness={0.4} roughness={0.4} />
                  </RoundedBox>
                  {/* Stainless Bottle Holder Ring on Wall */}
                  <mesh position={[-0.18, 0.14, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.045, 0.008, 8, 16]} />
                    <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.25} />
                  </mesh>
                </group>
              )}

              {/* Wall Electrical Switchboard (Button1..4) & Berth Plaque (BOardSide) */}
              <group position={[-halfWidth + 0.06, 1.05, 0]}>
                <mesh>
                  <boxGeometry args={[0.03, 0.16, 0.22]} />
                  <meshStandardMaterial color="#F8FAFC" roughness={0.38} />
                </mesh>
                {[-0.06, -0.02, 0.02, 0.06].map((bz) => (
                  <mesh key={bz} position={[0.018, 0.03, bz]}>
                    <boxGeometry args={[0.012, 0.028, 0.022]} />
                    <meshStandardMaterial color="#334155" />
                  </mesh>
                ))}
              </group>
              {/* Berth Number Info Plaque (BOardSide) on Bay Partition */}
              <mesh position={[-0.75, 1.56, -schema.bayLength * 0.46]}>
                <boxGeometry args={[0.42, 0.14, 0.02]} />
                <meshStandardMaterial color="#1E3A8A" roughness={0.4} />
              </mesh>
              {theme.hasBedding && (
                <mesh position={[-halfWidth + 0.07, 1.62, -0.45]}>
                  <boxGeometry args={[0.04, 0.08, 0.08]} />
                  <meshStandardMaterial
                    color="#FEF3C7"
                    emissive="#FDE68A"
                    emissiveIntensity={0.85}
                  />
                </mesh>
              )}

              {/* 1A First AC Corner Washbasin Vanity */}
              {theme.isLuxuryCabin && bayNumber === 1 && (
                <group position={[-halfWidth + 0.28, 0.82, -schema.bayLength * 0.36]}>
                  <RoundedBox args={[0.38, 0.14, 0.34]} radius={0.03}>
                    <meshStandardMaterial color="#F8FAFC" roughness={0.25} />
                  </RoundedBox>
                  <mesh position={[-0.2, 0.45, 0]}>
                    <boxGeometry args={[0.02, 0.55, 0.32]} />
                    <meshStandardMaterial color="#93C5FD" metalness={0.9} roughness={0.1} />
                  </mesh>
                </group>
              )}

              {/* Climbing Ladder Rungs on Aisle Side of Main Bay */}
              <group position={[0.14, 0, -schema.bayLength * 0.44]}>
                <mesh position={[0, 1.15, 0]}>
                  <boxGeometry args={[0.03, 1.75, 0.03]} />
                  <meshStandardMaterial color={theme.metalAccentColor} metalness={0.85} roughness={0.25} />
                </mesh>
                {[0.82, 1.18, 1.54].map((ry) => (
                  <mesh key={ry} position={[-0.08, ry, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
                    <meshStandardMaterial color={theme.metalAccentColor} metalness={0.85} roughness={0.25} />
                  </mesh>
                ))}
              </group>
            </>
          )}

          {/* Non-AC Sleeper / 2S Window Security Grilles */}
          {theme.hasWindowGrilles &&
            [1.08, 1.24, 1.4, 1.56].map((gy) => (
              <group key={gy}>
                <mesh position={[-halfWidth + 0.05, gy, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.008, 0.008, schema.bayLength * 0.72, 6]} />
                  <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.3} />
                </mesh>
                <mesh position={[halfWidth - 0.05, gy, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.008, 0.008, schema.bayLength * 0.72, 6]} />
                  <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.3} />
                </mesh>
              </group>
            ))}

          {/* Non-AC Sleeper / 2S Caged Ceiling Fans with 3 Blades */}
          {theme.hasCeilingFans && (
            <group position={[schema.layoutType === "CHAIR_CAR" ? 0 : -0.45, 2.28, 0]}>
              <mesh>
                <cylinderGeometry args={[0.2, 0.2, 0.08, 16]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.7} roughness={0.35} wireframe />
              </mesh>
              {[0, 2.09, 4.18].map((ang) => (
                <mesh key={ang} rotation={[0, ang, 0]} position={[0, 0, 0]}>
                  <boxGeometry args={[0.32, 0.01, 0.05]} />
                  <meshStandardMaterial color="#64748B" metalness={0.75} />
                </mesh>
              ))}
              <mesh position={[0, 0.08, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 0.12, 8]} />
                <meshStandardMaterial color="#64748B" metalness={0.8} />
              </mesh>
            </group>
          )}

          {/* 2S Overhead Tubular Luggage Racks */}
          {schema.code === "2S" && (
            <>
              <mesh position={[-halfWidth + 0.34, 1.92, 0]}>
                <boxGeometry args={[0.52, 0.03, schema.bayLength * 0.92]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.3} />
              </mesh>
              <mesh position={[halfWidth - 0.34, 1.92, 0]}>
                <boxGeometry args={[0.52, 0.03, schema.bayLength * 0.92]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.8} roughness={0.3} />
              </mesh>
            </>
          )}

          {/* AC Roller Blind Housing at Top of Windows */}
          {theme.hasRollerBlinds && (
            <>
              <mesh position={[-halfWidth + 0.06, 1.76, 0]}>
                <boxGeometry args={[0.05, 0.07, schema.bayLength * 0.75]} />
                <meshStandardMaterial color="#475569" roughness={0.5} />
              </mesh>
              <mesh position={[halfWidth - 0.06, 1.76, 0]}>
                <boxGeometry args={[0.05, 0.07, schema.bayLength * 0.75]} />
                <meshStandardMaterial color="#475569" roughness={0.5} />
              </mesh>
            </>
          )}

          {/* Chair Car Overhead Aircraft-Style Luggage Bins & Window Pillars */}
          {schema.layoutType === "CHAIR_CAR" && theme.hasOverheadBins && (
            <>
              <RoundedBox
                args={[0.56, 0.24, schema.bayLength * 0.94]}
                radius={0.04}
                position={[-halfWidth + 0.34, 1.98, 0]}
              >
                <meshStandardMaterial color="#E2E8F0" roughness={0.45} />
              </RoundedBox>
              <RoundedBox
                args={[0.56, 0.24, schema.bayLength * 0.94]}
                radius={0.04}
                position={[halfWidth - 0.34, 1.98, 0]}
              >
                <meshStandardMaterial color="#E2E8F0" roughness={0.45} />
              </RoundedBox>
            </>
          )}
        </group>
      ))}

      {/* Vande Bharat / Chair Car Structural Window Pillars on Every 3rd Row */}
      {schema.layoutType === "CHAIR_CAR" &&
        schema.seats
          .filter((s) => s.berthType === "W" && s.windowAlignment === "PILLAR_BLOCKED")
          .map((s) => (
            <mesh
              key={`pillar-${s.seatNumber}`}
              position={[
                s.section === "LEFT_3" ? -halfWidth + 0.06 : halfWidth - 0.06,
                1.34,
                s.position3D[2],
              ]}
            >
              <boxGeometry args={[0.1, 0.95, 0.24]} />
              <meshStandardMaterial color={theme.exteriorColor} roughness={0.4} />
            </mesh>
          ))}

      {/* Seats & Berths */}
      {schema.seats.map((seat) => (
        <SeatMesh
          key={seat.seatNumber}
          seat={seat}
          layoutType={schema.layoutType}
          theme={theme}
          renderStyle={renderStyle}
          visualState={resolveVisualState(seat.seatNumber)}
          isVacancyMode={mode === "CURRENT_VACANCY"}
          isHovered={hoveredSeat === seat.seatNumber}
          onHover={onHoverSeat}
          onSelect={onSelectSeat}
        />
      ))}
    </group>
  );
});
