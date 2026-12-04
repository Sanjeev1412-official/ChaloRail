"use client";

import React, { useMemo, useState } from "react";
import { RoundedBox, Text } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import type { CoachCompositionItem } from "@/types/railway";
import type { TrainCoachTheme } from "@/lib/coachThemes";
import { classifyCoachCode } from "@/lib/coachUtils";
import { getCoachLiveryTexture } from "./proceduralTextures";

interface FullTrainCoachShellProps {
  coach: CoachCompositionItem;
  positionZ: number;
  coachLength: number;
  trainNumber: string;
  trainName?: string;
  theme: TrainCoachTheme;
  isSelected: boolean;
  isLastCoach: boolean;
  cutawayRoof: boolean;
  onSelectCoach: (coach: CoachCompositionItem) => void;
}

export const FullTrainCoachShell = React.memo(function FullTrainCoachShell({
  coach,
  positionZ,
  coachLength,
  trainNumber,
  trainName,
  theme,
  isSelected,
  isLastCoach,
  cutawayRoof,
  onSelectCoach,
}: FullTrainCoachShellProps) {
  const [hovered, setHovered] = useState(false);
  const info = useMemo(
    () => classifyCoachCode(coach.coachId, coach.classCode),
    [coach.coachId, coach.classCode]
  );

  const liveryTex = useMemo(
    () =>
      getCoachLiveryTexture({
        category: info.category,
        rakeType: theme.rakeType,
        themeId: theme.id,
        coachId: coach.coachId,
        trainNumber,
        trainName,
      }),
    [info.category, theme.rakeType, theme.id, coach.coachId, trainNumber, trainName]
  );

  const halfLen = coachLength / 2;
  const isAc =
    info.category === "1A" ||
    info.category === "2A" ||
    info.category === "3A" ||
    info.category === "3E" ||
    info.category === "CC" ||
    info.category === "EC";
  const isNonAcBarred =
    info.category === "SL" || info.category === "GEN" || info.category === "2S";

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelectCoach(coach);
  };

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "pointer";
    setHovered(true);
  };

  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "auto";
    setHovered(false);
  };

  const bayCount = info.category === "1A" ? 6 : isNonAcBarred ? 10 : 8;
  const bayPitch = (coachLength - 2.6) / bayCount;

  const endColor =
    isNonAcBarred && theme.rakeType === "ICF"
      ? "#1E3A8A"
      : isNonAcBarred
      ? "#B45309"
      : "#94A3B8";

  return (
    <group position={[0, 0, positionZ]}>
      {/* Underframe Chassis */}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[2.92, 0.24, coachLength - 0.3]} />
        <meshStandardMaterial color="#0F172A" metalness={0.6} roughness={0.6} />
      </mesh>

      {/* Under-slung Battery Box & Twin Silver Cylindrical Air Tanks (Reference Image 1) */}
      <mesh position={[0, -0.08, -0.8]}>
        <boxGeometry args={[2.15, 0.32, 1.8]} />
        <meshStandardMaterial color="#1E293B" metalness={0.55} roughness={0.5} />
      </mesh>
      {[0.75, 1.5].map((tz) => (
        <mesh
          key={tz}
          position={[-0.92, -0.1, tz]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.24, 0.24, 0.65, 16]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}

      {/* Twin FIAT / ICF Bogies with Coil Springs & Disc Wheels */}
      {[-halfLen + 2.35, halfLen - 2.35].map((bz) => (
        <group key={bz} position={[0, -0.22, bz]}>
          <mesh>
            <boxGeometry args={[2.18, 0.2, 2.35]} />
            <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.45} />
          </mesh>
          {/* Vertical Coil Springs */}
          {[-0.45, 0.45].map((sz) => (
            <group key={sz}>
              <mesh position={[-1.08, -0.02, sz]}>
                <cylinderGeometry args={[0.1, 0.1, 0.26, 10]} />
                <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
              </mesh>
              <mesh position={[1.08, -0.02, sz]}>
                <cylinderGeometry args={[0.1, 0.1, 0.26, 10]} />
                <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
              </mesh>
            </group>
          ))}
          {[-0.82, 0.82].map((wz) => (
            <group key={wz}>
              <mesh position={[-0.84, -0.04, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.25, 0.25, 0.12, 16]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.88} roughness={0.25} />
              </mesh>
              <mesh position={[0.84, -0.04, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.25, 0.25, 0.12, 16]} />
                <meshStandardMaterial color="#94A3B8" metalness={0.88} roughness={0.25} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Floor Deck */}
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[3.04, 0.08, coachLength]} />
        <meshStandardMaterial color="#1E293B" roughness={0.85} />
      </mesh>

      {/* Full-Height Livery Sidewalls (Image 1..5 Exact Livery Textures) */}
      <mesh
        position={[-1.51, 1.24, 0]}
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <boxGeometry args={[0.08, 2.02, coachLength]} />
        <meshStandardMaterial
          map={liveryTex}
          emissive={isSelected ? "#2563EB" : hovered ? "#3B82F6" : "#000000"}
          emissiveIntensity={isSelected ? 0.28 : hovered ? 0.16 : 0}
          transparent={cutawayRoof}
          opacity={cutawayRoof ? 0.42 : 1}
          roughness={0.38}
          metalness={0.24}
        />
      </mesh>
      <mesh
        position={[1.51, 1.24, 0]}
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <boxGeometry args={[0.08, 2.02, coachLength]} />
        <meshStandardMaterial
          map={liveryTex}
          emissive={isSelected ? "#2563EB" : hovered ? "#3B82F6" : "#000000"}
          emissiveIntensity={isSelected ? 0.28 : hovered ? 0.16 : 0}
          transparent={cutawayRoof}
          opacity={cutawayRoof ? 0.42 : 1}
          roughness={0.38}
          metalness={0.24}
        />
      </mesh>

      {/* Recessed Boarding Vestibule Doors + Bright Yellow Grab Handrails + 3-Step Footboard */}
      {[-halfLen + 0.65, halfLen - 0.65].map((dz, di) => (
        <group key={di} position={[0, 1.22, dz]}>
          {[-1.535, 1.535].map((sx, si) => (
            <group key={si}>
              {/* Door Recess */}
              <mesh position={[sx, -0.04, 0]}>
                <boxGeometry args={[0.05, 1.82, 0.72]} />
                <meshStandardMaterial color="#0F172A" roughness={0.65} />
              </mesh>
              {/* Yellow Vertical Boarding Handrails (Reference Images 3 & 5) */}
              <mesh position={[sx + (sx < 0 ? -0.03 : 0.03), -0.1, -0.36]}>
                <cylinderGeometry args={[0.018, 0.018, 1.5, 8]} />
                <meshStandardMaterial color="#FACC15" roughness={0.35} metalness={0.2} />
              </mesh>
              <mesh position={[sx + (sx < 0 ? -0.03 : 0.03), -0.1, 0.36]}>
                <cylinderGeometry args={[0.018, 0.018, 1.5, 8]} />
                <meshStandardMaterial color="#FACC15" roughness={0.35} metalness={0.2} />
              </mesh>
              {/* 3-Step Stainless Footboard Ladder (Reference Images 1 & 3) */}
              {[-0.98, -1.16, -1.34].map((stepY) => (
                <mesh key={stepY} position={[sx + (sx < 0 ? -0.08 : 0.08), stepY, 0]}>
                  <boxGeometry args={[0.16, 0.03, 0.68]} />
                  <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.3} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* Yellow Destination Route Board & Square Coach Number Plate (shown on active/hovered coach to minimize WebGL SDF text draw calls) */}
      {(isSelected || hovered) && (
        <>
          <group position={[-1.56, 1.88, 0]}>
            <mesh>
              <boxGeometry args={[0.025, 0.22, 2.2]} />
              <meshStandardMaterial color="#FACC15" roughness={0.42} />
            </mesh>
            <Text
              position={[-0.02, 0, 0]}
              rotation={[0, -Math.PI / 2, 0]}
              fontSize={0.13}
              color="#0F172A"
              anchorX="center"
              anchorY="middle"
            >
              {trainName ? `${trainNumber} ${trainName.slice(0, 18)}` : `TRAIN ${trainNumber}`}
            </Text>
          </group>
          <group position={[-1.56, 1.62, -2.4]}>
            <mesh>
              <boxGeometry args={[0.025, 0.34, 0.34]} />
              <meshStandardMaterial color="#FACC15" roughness={0.4} />
            </mesh>
            <Text
              position={[-0.02, 0, 0]}
              rotation={[0, -Math.PI / 2, 0]}
              fontSize={0.18}
              color="#0F172A"
              anchorX="center"
              anchorY="middle"
            >
              {coach.coachId}
            </Text>
          </group>
        </>
      )}

      {/* Window Panes: LHB Silver Frames + Tinted Glass OR Sleeper/General Barred Windows */}
      {info.category !== "BRAKE" &&
        Array.from({ length: bayCount }).map((_, idx) => {
          const wz = -((bayCount - 1) * bayPitch) / 2 + idx * bayPitch;
          const winW = bayPitch * 0.68;
          const isEmergencyWindow = isAc && (idx === 1 || idx === bayCount - 2);

          return (
            <group key={idx} position={[0, 1.38, wz]}>
              {/* Silver/Red Aluminum Window Bezel */}
              {[-1.552, 1.552].map((wx, wi) => (
                <group key={wi} position={[wx, 0, 0]}>
                  <mesh>
                    <boxGeometry args={[0.025, 0.68, winW + 0.08]} />
                    <meshStandardMaterial
                      color={isEmergencyWindow ? "#DC2626" : "#CBD5E1"}
                      metalness={0.65}
                      roughness={0.3}
                    />
                  </mesh>
                  <mesh position={[wx < 0 ? -0.008 : 0.008, 0, 0]}>
                    <boxGeometry args={[0.02, 0.58, winW]} />
                    <meshStandardMaterial
                      color={isAc ? "#0F4C81" : "#0F172A"}
                      emissive="#0369A1"
                      emissiveIntensity={cutawayRoof ? 0.25 : 0.16}
                      transparent
                      opacity={cutawayRoof ? 0.32 : isAc ? 0.82 : 0.68}
                      metalness={0.55}
                      roughness={0.16}
                    />
                  </mesh>
                </group>
              ))}

              {/* Cutaway Interior Berth / Seat Silhouettes Visible Inside Every Coach */}
              {cutawayRoof && info.isReservable && (
                <group>
                  {info.category === "CC" ||
                  info.category === "EC" ||
                  info.category === "2S" ? (
                    <>
                      <mesh position={[-0.75, -0.92, 0]}>
                        <boxGeometry args={[1.2, 0.35, 0.55]} />
                        <meshStandardMaterial color={theme.berthBaseColor} />
                      </mesh>
                      <mesh position={[0.85, -0.92, 0]}>
                        <boxGeometry args={[1.0, 0.35, 0.55]} />
                        <meshStandardMaterial color={theme.berthBaseColor} />
                      </mesh>
                    </>
                  ) : (
                    <>
                      <mesh position={[-0.65, -0.84, -0.38]}>
                        <boxGeometry args={[1.38, 0.12, 0.45]} />
                        <meshStandardMaterial color={theme.berthBaseColor} />
                      </mesh>
                      <mesh position={[-0.65, -0.84, 0.38]}>
                        <boxGeometry args={[1.38, 0.12, 0.45]} />
                        <meshStandardMaterial color={theme.berthBaseColor} />
                      </mesh>
                      {info.category !== "1A" && (
                        <mesh position={[1.06, -0.84, 0]}>
                          <boxGeometry args={[0.56, 0.12, 1.25]} />
                          <meshStandardMaterial color={theme.berthBaseColor} />
                        </mesh>
                      )}
                    </>
                  )}
                </group>
              )}
            </group>
          );
        })}

      {/* Coach End Bulkheads & Dual Vertical Black Tubular Vestibule Bellows (Reference Image 1) */}
      <mesh position={[0, 1.32, -halfLen + 0.08]}>
        <boxGeometry args={[2.98, 2.2, 0.16]} />
        <meshStandardMaterial color={endColor} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.32, halfLen - 0.08]}>
        <boxGeometry args={[2.98, 2.2, 0.16]} />
        <meshStandardMaterial color={endColor} roughness={0.5} />
      </mesh>

      {[-0.36, 0.36].map((gx) => (
        <mesh key={gx} position={[gx, 1.28, -halfLen - 0.26]}>
          <cylinderGeometry args={[0.18, 0.18, 2.02, 12]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 1.26, -halfLen - 0.28]}>
        <boxGeometry args={[0.72, 1.94, 0.56]} />
        <meshStandardMaterial color="#0F172A" roughness={0.9} />
      </mesh>

      {/* Red Tail Lamp & X-Indicator on Last Coach */}
      {isLastCoach && (
        <group position={[0, 1.35, halfLen + 0.04]}>
          <mesh position={[0, 0.22, 0]}>
            <boxGeometry args={[0.75, 0.75, 0.03]} />
            <meshStandardMaterial color="#FACC15" emissive="#CA8A04" emissiveIntensity={0.35} />
          </mesh>
          <mesh position={[0, -0.45, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 0.06, 12]} />
            <meshStandardMaterial color="#EF4444" emissive="#EF4444" emissiveIntensity={1.6} />
          </mesh>
        </group>
      )}

      {/* Corrugated Arched Silver Roof Shell + LHB Center AC Roof Hump & Louvers (Reference Image 1) */}
      {!cutawayRoof && (
        <group>
          <RoundedBox
            args={[3.04, 0.36, coachLength]}
            radius={0.16}
            smoothness={3}
            position={[0, 2.4, 0]}
            onClick={handleClick}
            onPointerOver={handleOver}
            onPointerOut={handleOut}
          >
            <meshStandardMaterial
              color={isSelected ? "#60A5FA" : hovered ? "#93C5FD" : "#BCC6D0"}
              metalness={0.55}
              roughness={0.36}
            />
          </RoundedBox>
          {isAc && (
            <group>
              <RoundedBox
                args={[1.85, 0.16, coachLength * 0.52]}
                radius={0.04}
                position={[0, 2.62, 0]}
              >
                <meshStandardMaterial color="#94A3B8" metalness={0.6} roughness={0.38} />
              </RoundedBox>
              {[-halfLen + 1.4, halfLen - 1.4].map((vz) => (
                <mesh key={vz} position={[0, 2.58, vz]}>
                  <boxGeometry args={[2.2, 0.1, 1.3]} />
                  <meshStandardMaterial color="#64748B" metalness={0.55} roughness={0.45} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      )}

      {/* Active Coach Selection Glow Ring */}
      {(isSelected || hovered) && (
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[3.28, 0.08, coachLength + 0.2]} />
          <meshStandardMaterial
            color={isSelected ? "#3B82F6" : "#F59E0B"}
            emissive={isSelected ? "#3B82F6" : "#F59E0B"}
            emissiveIntensity={0.95}
          />
        </mesh>
      )}

      {/* Floating Coach Board Tag Above Coach */}
      <Text
        position={[0, 3.12, 0]}
        fontSize={0.48}
        color={
          isSelected
            ? "#60A5FA"
            : coach.vacantBerths && coach.vacantBerths > 0
            ? "#34D399"
            : coach.splitVacantBerths && coach.splitVacantBerths > 0
            ? "#FBBF24"
            : "#F8FAFC"
        }
        outlineWidth={0.04}
        outlineColor="#0F172A"
        anchorX="center"
        anchorY="middle"
      >
        {`#${coach.position} ${coach.coachId}${
          coach.vacantBerths && coach.vacantBerths > 0
            ? ` (${coach.vacantBerths} AVL)`
            : coach.splitVacantBerths && coach.splitVacantBerths > 0
            ? ` (${coach.splitVacantBerths} SPLIT)`
            : ""
        }`}
      </Text>
    </group>
  );
});
