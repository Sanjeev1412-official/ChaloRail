"use client";

import React from "react";
import { RoundedBox, Text } from "@react-three/drei";
import type { TrainCoachTheme } from "@/lib/coachThemes";

interface LocomotiveMeshProps {
  positionZ: number;
  trainNumber: string;
  theme: TrainCoachTheme;
}

export const LocomotiveMesh = React.memo(function LocomotiveMesh({
  positionZ,
  trainNumber,
  theme,
}: LocomotiveMeshProps) {
  const isVandeBharat = theme.id === "VANDE_BHARAT";
  const bodyPrimary = "#F8FAFC";
  const bodyAccent = isVandeBharat
    ? "#1D4ED8"
    : theme.id === "TEJAS_LHB"
    ? "#EA580C"
    : "#DC2626";
  const locoCode = isVandeBharat ? "VANDE BHARAT" : "WAP-7";

  return (
    <group position={[0, 0, positionZ]}>
      {/* Heavy Locomotive Underframe & Fuel/Battery Skirts */}
      <mesh position={[0, 0.14, 0]} castShadow>
        <boxGeometry args={[2.98, 0.34, 14.0]} />
        <meshStandardMaterial color="#0F172A" metalness={0.65} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.02, 0]}>
        <boxGeometry args={[2.45, 0.28, 4.2]} />
        <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.6} />
      </mesh>

      {/* Front & Rear Crimson Buffer Beams + Yellow/Black Hazard Cowcatcher */}
      <mesh position={[0, -0.04, -7.08]}>
        <boxGeometry args={[2.86, 0.38, 0.26]} />
        <meshStandardMaterial color="#DC2626" roughness={0.42} />
      </mesh>
      <mesh position={[0, -0.28, -7.18]} rotation={[0.38, 0, 0]}>
        <boxGeometry args={[2.62, 0.32, 0.14]} />
        <meshStandardMaterial color="#FACC15" roughness={0.45} />
      </mesh>
      {/* Front Coupling Hook */}
      <mesh position={[0, -0.05, -7.28]}>
        <boxGeometry args={[0.38, 0.22, 0.28]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
      </mesh>

      {/* Twin Co-Co 3-Axle Bogies & Steel Wheels */}
      {[-4.1, 4.1].map((bz) => (
        <group key={bz} position={[0, -0.2, bz]}>
          <mesh>
            <boxGeometry args={[2.32, 0.24, 3.8]} />
            <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.45} />
          </mesh>
          {[-1.3, 0, 1.3].map((wz) => (
            <group key={wz}>
              <mesh position={[-0.84, -0.06, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.28, 0.28, 0.14, 18]} />
                <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.28} />
              </mesh>
              <mesh position={[0.84, -0.06, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.28, 0.28, 0.14, 18]} />
                <meshStandardMaterial color="#64748B" metalness={0.85} roughness={0.28} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {isVandeBharat ? (
        <group>
          {/* Vande Bharat Streamlined Body */}
          <RoundedBox
            args={[3.06, 2.38, 11.4]}
            radius={0.2}
            smoothness={3}
            position={[0, 1.44, 1.3]}
            castShadow
          >
            <meshStandardMaterial color={bodyPrimary} roughness={0.32} metalness={0.2} />
          </RoundedBox>
          {/* Tapered Bullet Nose Cone */}
          <mesh position={[0, 1.12, -5.45]} rotation={[0.42, 0, 0]} castShadow>
            <boxGeometry args={[2.86, 1.85, 3.3]} />
            <meshStandardMaterial color={bodyPrimary} roughness={0.28} metalness={0.22} />
          </mesh>
          {/* Wrap-Around Black Visor Windshield */}
          <mesh position={[0, 1.74, -5.25]} rotation={[0.44, 0, 0]}>
            <boxGeometry args={[2.72, 0.74, 1.45]} />
            <meshStandardMaterial color="#020617" metalness={0.92} roughness={0.12} />
          </mesh>
          {/* Cobalt Blue & Saffron Speed Stripes */}
          {[-1.54, 1.54].map((sx, idx) => (
            <group key={idx}>
              <mesh position={[sx, 1.18, 1.1]}>
                <boxGeometry args={[0.04, 0.36, 11.4]} />
                <meshStandardMaterial color="#1D4ED8" roughness={0.35} />
              </mesh>
              <mesh position={[sx, 0.92, 1.1]}>
                <boxGeometry args={[0.04, 0.1, 11.4]} />
                <meshStandardMaterial color="#F97316" roughness={0.35} />
              </mesh>
            </group>
          ))}
        </group>
      ) : (
        <group>
          {/* Iconic Indian Railways WAP-7 Body */}
          <RoundedBox
            args={[3.04, 2.42, 13.8]}
            radius={0.16}
            smoothness={3}
            position={[0, 1.46, 0]}
            castShadow
          >
            <meshStandardMaterial color={bodyPrimary} roughness={0.38} metalness={0.22} />
          </RoundedBox>

          {/* WAP-7 Crimson Lower Waist Stripe & Dark Slate Roof Crown */}
          <mesh position={[0, 1.12, 0]}>
            <boxGeometry args={[3.08, 0.62, 13.84]} />
            <meshStandardMaterial color={bodyAccent} roughness={0.38} metalness={0.2} />
          </mesh>
          <mesh position={[0, 2.66, 0]}>
            <boxGeometry args={[2.65, 0.14, 13.1]} />
            <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.4} />
          </mesh>

          {/* Front & Rear Sloped Cab Windshields with Black Visor Mask */}
          {[-6.92, 6.92].map((fz, i) => (
            <group key={i} position={[0, 1.88, fz]}>
              <mesh>
                <boxGeometry args={[2.56, 0.72, 0.05]} />
                <meshStandardMaterial color="#0F172A" roughness={0.35} />
              </mesh>
              <mesh position={[-0.64, 0, fz < 0 ? -0.02 : 0.02]}>
                <boxGeometry args={[0.96, 0.56, 0.04]} />
                <meshStandardMaterial color="#020617" metalness={0.9} roughness={0.12} />
              </mesh>
              <mesh position={[0.64, 0, fz < 0 ? -0.02 : 0.02]}>
                <boxGeometry args={[0.96, 0.56, 0.04]} />
                <meshStandardMaterial color="#020617" metalness={0.9} roughness={0.12} />
              </mesh>
            </group>
          ))}

          {/* Cab Side Doors & Windows */}
          {[-5.5, 5.5].map((dz) => (
            <group key={dz}>
              <mesh position={[-1.53, 1.45, dz]}>
                <boxGeometry args={[0.04, 1.55, 0.72]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.4} roughness={0.4} />
              </mesh>
              <mesh position={[1.53, 1.45, dz]}>
                <boxGeometry args={[0.04, 1.55, 0.72]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.4} roughness={0.4} />
              </mesh>
            </group>
          ))}

          {/* Machine Room Cooling Louvers & Portholes */}
          {[-3.2, -1.1, 1.1, 3.2].map((lz) => (
            <group key={lz}>
              <mesh position={[-1.53, 1.86, lz]}>
                <boxGeometry args={[0.04, 0.58, 1.18]} />
                <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.4} />
              </mesh>
              <mesh position={[1.53, 1.86, lz]}>
                <boxGeometry args={[0.04, 0.58, 1.18]} />
                <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.4} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Twin Lower LED Headlights + Upper High-Beam Lamp */}
      {[-0.86, 0.86].map((hx) => (
        <mesh key={hx} position={[hx, 0.82, -7.02]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.12, 16]} />
          <meshStandardMaterial
            color="#FEF9C3"
            emissive="#FDE047"
            emissiveIntensity={2.0}
          />
        </mesh>
      ))}
      <mesh position={[0, 2.42, -6.96]}>
        <boxGeometry args={[0.48, 0.24, 0.1]} />
        <meshStandardMaterial
          color="#FFFFFF"
          emissive="#FEF08A"
          emissiveIntensity={1.9}
        />
      </mesh>

      {/* High-Voltage Roof Busbar & Raised Rear Pantograph Touching 25kV OHE Wire */}
      <mesh position={[0, 2.78, 0]}>
        <boxGeometry args={[0.08, 0.06, 9.2]} />
        <meshStandardMaterial color="#DC2626" roughness={0.4} />
      </mesh>
      <group position={[0, 2.74, 3.6]}>
        <mesh position={[-0.45, 0.1, 0]}>
          <cylinderGeometry args={[0.07, 0.09, 0.2, 8]} />
          <meshStandardMaterial color="#991B1B" roughness={0.4} />
        </mesh>
        <mesh position={[0.45, 0.1, 0]}>
          <cylinderGeometry args={[0.07, 0.09, 0.2, 8]} />
          <meshStandardMaterial color="#991B1B" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.48, 0.32]} rotation={[0.55, 0, 0]}>
          <boxGeometry args={[0.08, 0.88, 0.06]} />
          <meshStandardMaterial color="#DC2626" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.94, 0.22]} rotation={[-0.55, 0, 0]}>
          <boxGeometry args={[0.06, 0.84, 0.05]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.21, 0]}>
          <boxGeometry args={[1.38, 0.05, 0.16]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Folded Front Pantograph */}
      <group position={[0, 2.76, -3.6]}>
        <mesh>
          <boxGeometry args={[1.1, 0.14, 1.2]} />
          <meshStandardMaterial color="#991B1B" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>

      {/* Floating Locomotive Identifier */}
      <Text
        position={[0, 3.45, 0]}
        fontSize={0.55}
        color="#F8FAFC"
        outlineWidth={0.04}
        outlineColor="#0F172A"
        anchorX="center"
        anchorY="middle"
      >
        {`${locoCode} • ${trainNumber}`}
      </Text>
    </group>
  );
});
