"use client";

import React, { useMemo } from "react";
import { RoundedBox, Text } from "@react-three/drei";
import type { CoachCategory } from "@/types/railway";
import type { TrainCoachTheme } from "@/lib/coachThemes";
import {
  getCoachLiveryTexture,
  getSpeckledFloorTexture,
  getTuftedBerthTexture,
} from "./proceduralTextures";

interface ServiceCoachBuilderProps {
  coachId: string;
  category: CoachCategory;
  theme: TrainCoachTheme;
  isFirstPerson?: boolean;
}

export function ServiceCoachBuilder({
  coachId,
  category,
  theme,
  isFirstPerson = false,
}: ServiceCoachBuilderProps) {
  const coachLength = 21.2;
  const halfLen = coachLength / 2;
  const coachWidth = 3.1;
  const halfWidth = coachWidth / 2;

  const floorTex = useMemo(
    () => getSpeckledFloorTexture(theme.floorColor),
    [theme.floorColor]
  );
  const bodyTex = useMemo(
    () =>
      getCoachLiveryTexture({
        category,
        rakeType: theme.rakeType,
        themeId: theme.id,
        coachId,
      }),
    [category, theme.rakeType, theme.id, coachId]
  );
  const cushionTex = useMemo(() => getTuftedBerthTexture(), []);

  return (
    <group>
      {/* Floor */}
      <mesh position={[0, 0.22, 0]} receiveShadow>
        <boxGeometry args={[coachWidth, 0.12, coachLength]} />
        <meshStandardMaterial map={floorTex} roughness={0.85} />
      </mesh>

      {/* Center Aisle Runner */}
      <mesh position={[0.42, 0.29, 0]} receiveShadow>
        <boxGeometry args={[0.62, 0.015, coachLength - 1.4]} />
        <meshStandardMaterial color="#0F172A" roughness={0.85} />
      </mesh>

      {/* Underframe & Twin Air Tanks */}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[2.92, 0.22, coachLength - 0.3]} />
        <meshStandardMaterial color="#0F172A" metalness={0.55} roughness={0.65} />
      </mesh>
      {[0.75, 1.5].map((tz) => (
        <mesh key={tz} position={[-0.92, -0.08, tz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.22, 0.62, 16]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}

      {/* Lower Livery Side Walls */}
      <mesh position={[-halfWidth, 0.68, 0]}>
        <boxGeometry args={[0.09, 0.88, coachLength]} />
        <meshStandardMaterial map={bodyTex} roughness={0.42} metalness={0.28} />
      </mesh>
      <mesh position={[halfWidth, 0.68, 0]}>
        <boxGeometry args={[0.09, 0.88, coachLength]} />
        <meshStandardMaterial map={bodyTex} roughness={0.42} metalness={0.28} />
      </mesh>

      {/* Upper Translucent Side Walls */}
      <mesh position={[-halfWidth, 1.72, 0]}>
        <boxGeometry args={[0.07, 1.32, coachLength]} />
        <meshStandardMaterial
          color={theme.interiorWallColor}
          transparent
          opacity={isFirstPerson ? 0.55 : 0.22}
        />
      </mesh>
      <mesh position={[halfWidth, 1.72, 0]}>
        <boxGeometry args={[0.07, 1.32, coachLength]} />
        <meshStandardMaterial
          color={theme.interiorWallColor}
          transparent
          opacity={isFirstPerson ? 0.55 : 0.22}
        />
      </mesh>

      {/* End Bulkheads & Sliding Vestibule Doors */}
      {[-halfLen + 0.1, halfLen - 0.1].map((ez, idx) => (
        <group key={idx} position={[0, 1.34, ez]}>
          <mesh>
            <boxGeometry args={[coachWidth, 2.25, 0.16]} />
            <meshStandardMaterial color={theme.exteriorColor} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.06, ez < 0 ? 0.09 : -0.09]}>
            <boxGeometry args={[0.85, 2.0, 0.03]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* GUARD / GENERATOR VAN (SLRD / LPR / EOG) */}
      {category === "BRAKE" && (
        <group>
          <RoundedBox args={[2.1, 1.35, 4.8]} radius={0.08} position={[0, 0.96, -5.6]}>
            <meshStandardMaterial color="#1E3A8A" metalness={0.55} roughness={0.45} />
          </RoundedBox>
          <mesh position={[0, 1.72, -5.6]}>
            <boxGeometry args={[1.1, 0.25, 2.8]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </mesh>

          <RoundedBox args={[0.55, 1.65, 2.1]} radius={0.04} position={[-1.15, 1.1, -0.6]}>
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
          </RoundedBox>
          {[0.4, 0.95, 1.5].map((mz) => (
            <mesh key={mz} position={[-0.86, 1.42, -1.55 + mz]}>
              <boxGeometry args={[0.03, 0.24, 0.24]} />
              <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.65} />
            </mesh>
          ))}

          <RoundedBox args={[0.8, 0.76, 1.5]} radius={0.03} position={[0.95, 0.65, 3.6]}>
            <meshStandardMaterial color="#78350F" roughness={0.65} />
          </RoundedBox>
          <RoundedBox args={[0.55, 0.45, 0.52]} radius={0.04} position={[0.18, 0.68, 3.6]}>
            <meshStandardMaterial color="#0284C7" roughness={0.5} />
          </RoundedBox>

          <mesh position={[-1.1, 0.95, 5.2]}>
            <cylinderGeometry args={[0.05, 0.05, 1.3, 10]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.85} />
          </mesh>
          <mesh position={[-1.1, 1.62, 5.2]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.22, 0.025, 8, 20]} />
            <meshStandardMaterial color="#EF4444" roughness={0.4} />
          </mesh>

          <mesh position={[0, 1.32, 1.0]}>
            <boxGeometry args={[2.5, 2.0, 3.2]} />
            <meshStandardMaterial color="#64748B" wireframe />
          </mesh>

          <mesh position={[-0.9, 1.3, 8.2]}>
            <boxGeometry args={[1.1, 2.1, 1.4]} />
            <meshStandardMaterial color="#475569" roughness={0.6} />
          </mesh>

          <Text position={[0, 2.55, 0]} fontSize={0.34} color="#F8FAFC">
            {`Guard / Luggage / Power Van (${coachId})`}
          </Text>
        </group>
      )}

      {/* GENERAL UNRESERVED COACH (GEN / GS / UR) — Realistic Seating, Backrests, Grab Poles & Racks */}
      {category === "GEN" && (
        <group>
          {Array.from({ length: 9 }).map((_, bay) => {
            const z = -8.2 + bay * 2.04;
            return (
              <group key={bay} position={[0, 0, z]}>
                {/* Main Left Facing 3-Seater Cushioned Bench Pair */}
                {[-0.56, 0.56].map((bzOffset, bi) => (
                  <group key={bi} position={[-0.72, 0.62, bzOffset]}>
                    {/* Steel Underframe */}
                    <mesh position={[0, -0.14, 0]}>
                      <boxGeometry args={[1.48, 0.04, 0.52]} />
                      <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.3} />
                    </mesh>
                    {/* Steel Support Legs */}
                    <mesh position={[-0.55, -0.25, 0]}>
                      <cylinderGeometry args={[0.025, 0.025, 0.24, 8]} />
                      <meshStandardMaterial color="#64748B" metalness={0.8} />
                    </mesh>
                    <mesh position={[0.55, -0.25, 0]}>
                      <cylinderGeometry args={[0.025, 0.025, 0.24, 8]} />
                      <meshStandardMaterial color="#64748B" metalness={0.8} />
                    </mesh>
                    {/* Tufted Seat Cushion */}
                    <RoundedBox args={[1.52, 0.11, 0.54]} radius={0.03} castShadow>
                      <meshStandardMaterial
                        color="#0369A1"
                        map={cushionTex}
                        roughness={0.58}
                      />
                    </RoundedBox>
                    {/* High-Back Padded Backrest */}
                    <RoundedBox
                      args={[1.5, 0.48, 0.09]}
                      radius={0.025}
                      position={[0, 0.28, bi === 0 ? -0.24 : 0.24]}
                    >
                      <meshStandardMaterial
                        color="#0284C7"
                        map={cushionTex}
                        roughness={0.6}
                      />
                    </RoundedBox>
                    {/* Stainless Steel Aisle Armrest & Grab Handle */}
                    <mesh position={[0.76, 0.18, 0]}>
                      <boxGeometry args={[0.03, 0.22, 0.48]} />
                      <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.25} />
                    </mesh>
                  </group>
                ))}

                {/* Right Side 2-Seater Longitudinal Bench + Backrest */}
                <group position={[1.14, 0.62, 0]}>
                  <mesh position={[0, -0.14, 0]}>
                    <boxGeometry args={[0.58, 0.04, 1.56]} />
                    <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.3} />
                  </mesh>
                  <RoundedBox args={[0.6, 0.11, 1.6]} radius={0.03} castShadow>
                    <meshStandardMaterial color="#0369A1" map={cushionTex} roughness={0.58} />
                  </RoundedBox>
                  <RoundedBox
                    args={[0.09, 0.48, 1.56]}
                    radius={0.025}
                    position={[0.28, 0.28, 0]}
                  >
                    <meshStandardMaterial color="#0284C7" map={cushionTex} roughness={0.6} />
                  </RoundedBox>
                  {/* Side Bench End Armrests */}
                  {[-0.78, 0.78].map((az) => (
                    <mesh key={az} position={[0, 0.18, az]}>
                      <boxGeometry args={[0.52, 0.22, 0.03]} />
                      <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.25} />
                    </mesh>
                  ))}
                </group>

                {/* Vertical Stainless Steel Stanchion Pole along Aisle */}
                <mesh position={[0.14, 1.36, -0.92]}>
                  <cylinderGeometry args={[0.022, 0.022, 2.18, 10]} />
                  <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.2} />
                </mesh>

                {/* Overhead Tubular Luggage Rack (Left Main & Right Side) */}
                <group position={[-0.74, 1.92, 0]}>
                  <mesh>
                    <boxGeometry args={[1.42, 0.035, 1.66]} />
                    <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.3} />
                  </mesh>
                  <mesh position={[0.7, 0.06, 0]}>
                    <boxGeometry args={[0.025, 0.1, 1.66]} />
                    <meshStandardMaterial color="#94A3B8" metalness={0.8} />
                  </mesh>
                </group>
                <mesh position={[1.14, 1.92, 0]}>
                  <boxGeometry args={[0.56, 0.035, 1.66]} />
                  <meshStandardMaterial color="#CBD5E1" metalness={0.75} roughness={0.3} />
                </mesh>

                {/* Overhead Aisle Grab Rail + Hanging Straps */}
                <mesh position={[0.42, 2.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.015, 0.015, 1.9, 8]} />
                  <meshStandardMaterial color="#CBD5E1" metalness={0.85} />
                </mesh>
                {[-0.45, 0.45].map((hz) => (
                  <mesh key={hz} position={[0.42, 2.06, hz]}>
                    <torusGeometry args={[0.055, 0.012, 6, 14]} />
                    <meshStandardMaterial color="#FACC15" roughness={0.4} />
                  </mesh>
                ))}

                {/* 4-Bar Window Security Grilles */}
                {[1.18, 1.34, 1.5, 1.66].map((gy) => (
                  <group key={gy}>
                    <mesh position={[-halfWidth + 0.05, gy, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.008, 0.008, 1.45, 6]} />
                      <meshStandardMaterial color="#94A3B8" metalness={0.85} />
                    </mesh>
                    <mesh position={[halfWidth - 0.05, gy, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.008, 0.008, 1.45, 6]} />
                      <meshStandardMaterial color="#94A3B8" metalness={0.85} />
                    </mesh>
                  </group>
                ))}

                {/* 3-Blade Caged Ceiling Fan */}
                <group position={[-0.35, 2.42, 0]}>
                  <mesh>
                    <cylinderGeometry args={[0.2, 0.2, 0.08, 16]} />
                    <meshStandardMaterial color="#CBD5E1" metalness={0.7} wireframe />
                  </mesh>
                  {[0, 2.09, 4.18].map((ang) => (
                    <mesh key={ang} rotation={[0, ang, 0]}>
                      <boxGeometry args={[0.32, 0.01, 0.05]} />
                      <meshStandardMaterial color="#64748B" metalness={0.75} />
                    </mesh>
                  ))}
                </group>
              </group>
            );
          })}
          <Text position={[0, 2.65, 0]} fontSize={0.34} color="#F8FAFC">
            {`General Unreserved Compartment (${coachId})`}
          </Text>
        </group>
      )}

      {/* PANTRY CAR (PC) */}
      {category === "PANTRY" && (
        <group>
          <RoundedBox args={[0.78, 0.92, 13.5]} radius={0.03} position={[-1.08, 0.72, 0]}>
            <meshStandardMaterial color="#CBD5E1" metalness={0.78} roughness={0.28} />
          </RoundedBox>
          <RoundedBox args={[0.72, 0.92, 11.0]} radius={0.03} position={[1.1, 0.72, -1.0]}>
            <meshStandardMaterial color="#94A3B8" metalness={0.78} roughness={0.28} />
          </RoundedBox>
          {[-4.2, 0, 4.2].map((cz) => (
            <RoundedBox key={cz} args={[0.65, 1.85, 1.4]} radius={0.03} position={[1.1, 1.18, cz]}>
              <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.35} />
            </RoundedBox>
          ))}
          <mesh position={[-1.08, 2.22, 0]}>
            <boxGeometry args={[0.85, 0.3, 11.5]} />
            <meshStandardMaterial color="#64748B" metalness={0.8} roughness={0.3} />
          </mesh>
          <Text position={[0, 2.55, 0]} fontSize={0.34} color="#F8FAFC">
            {`Onboard Pantry Car (${coachId})`}
          </Text>
        </group>
      )}
    </group>
  );
}
