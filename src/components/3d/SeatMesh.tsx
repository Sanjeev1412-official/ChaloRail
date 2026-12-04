"use client";

import React, { useMemo } from "react";
import { RoundedBox, Text } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import type { SeatBlueprint } from "@/lib/coachSchemas";
import type { TrainCoachTheme } from "@/lib/coachThemes";
import { getTuftedBerthTexture } from "./proceduralTextures";

export type SeatVisualState =
  | "BOOKED"
  | "AVAILABLE"
  | "UNVERIFIED"
  | "TOP_RECOMMENDED"
  | "SELECTED";

export type CoachRenderStyle = "REALISTIC" | "XRAY";

interface SeatMeshProps {
  seat: SeatBlueprint;
  layoutType: "SLEEPER_AC" | "CHAIR_CAR";
  theme: TrainCoachTheme;
  renderStyle: CoachRenderStyle;
  visualState: SeatVisualState;
  isVacancyMode?: boolean;
  isHovered: boolean;
  onHover: (seatNumber: number | null) => void;
  onSelect: (seatNumber: number) => void;
}

const STATUS_COLORS: Record<
  SeatVisualState,
  { color: string; emissive: string; intensity: number }
> = {
  AVAILABLE: { color: "#10B981", emissive: "#059669", intensity: 0.25 },
  UNVERIFIED: { color: "#64748B", emissive: "#334155", intensity: 0.05 },
  TOP_RECOMMENDED: { color: "#F59E0B", emissive: "#D97706", intensity: 0.55 },
  SELECTED: { color: "#3B82F6", emissive: "#2563EB", intensity: 0.65 },
  BOOKED: { color: "#475569", emissive: "#1E293B", intensity: 0.05 },
};

export const SeatMesh = React.memo(function SeatMesh({
  seat,
  layoutType,
  theme,
  renderStyle,
  visualState,
  isVacancyMode = false,
  isHovered,
  onHover,
  onSelect,
}: SeatMeshProps) {
  const [x, y, z] = seat.position3D;
  const [w, h, d] = seat.dimensions3D;
  const isBooked = visualState === "BOOKED";
  const isUnverified = visualState === "UNVERIFIED";
  const isUnavailable = isBooked;
  const isVacantHighlight = isVacancyMode && visualState === "AVAILABLE";
  const statusPalette = STATUS_COLORS[visualState];
  const berthTexture = useMemo(() => getTuftedBerthTexture(), []);

  const cushionColor = useMemo(() => {
    if (renderStyle === "XRAY") return statusPalette.color;
    if (visualState === "SELECTED") return "#2563EB";
    if (visualState === "TOP_RECOMMENDED") return "#B45309";
    if (isBooked) return "#1E293B";
    if (isVacantHighlight) return "#059669";
    return theme.berthBaseColor;
  }, [renderStyle, visualState, isBooked, isVacantHighlight, statusPalette.color, theme.berthBaseColor]);

  const emissiveIntensity = useMemo(() => {
    if (isBooked || isUnverified) return 0.03;
    const base =
      renderStyle === "XRAY"
        ? statusPalette.intensity
        : isVacantHighlight || visualState === "TOP_RECOMMENDED"
        ? 0.24
        : 0.12;
    return isHovered ? base + 0.28 : base;
  }, [isBooked, isUnverified, renderStyle, statusPalette.intensity, isVacantHighlight, visualState, isHovered]);

  const labelColor = isBooked
    ? "#64748B"
    : isVacantHighlight
    ? "#ECFDF5"
    : "#F8FAFC";

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "pointer";
    onHover(seat.seatNumber);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "auto";
    onHover(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(seat.seatNumber);
  };

  if (layoutType === "CHAIR_CAR") {
    return (
      <group position={[x, y, z]}>
        {/* Pedestal Base & Footrest */}
        <mesh position={[0, -0.22, 0.02]}>
          <cylinderGeometry args={[0.045, 0.09, 0.34, 12]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.34, -0.14]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, w * 0.72, 8]} />
          <meshStandardMaterial color={theme.metalAccentColor} metalness={0.8} roughness={0.25} />
        </mesh>

        {/* Sculpted Seat Cushion */}
        <RoundedBox
          args={[w, 0.11, d]}
          radius={0.035}
          smoothness={3}
          castShadow
          receiveShadow
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
          onClick={handleClick}
        >
          <meshStandardMaterial
            color={cushionColor}
            map={berthTexture}
            emissive={statusPalette.emissive}
            emissiveIntensity={emissiveIntensity}
            roughness={0.55}
            metalness={0.05}
          />
        </RoundedBox>

        {/* Status Piping Strip along Front Edge */}
        <mesh position={[0, -0.02, -d / 2 - 0.005]}>
          <boxGeometry args={[w * 0.85, 0.035, 0.015]} />
          <meshStandardMaterial
            color={statusPalette.color}
            emissive={statusPalette.color}
            emissiveIntensity={isBooked || isUnverified ? 0.08 : 0.75}
          />
        </mesh>

        {/* Ergonomic Reclined Backrest */}
        <group position={[0, 0.29, 0.17]} rotation={[0.16, 0, 0]}>
          <RoundedBox
            args={[w * 0.94, h, 0.1]}
            radius={0.035}
            smoothness={3}
            castShadow
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
          >
            <meshStandardMaterial
              color={cushionColor}
              map={berthTexture}
              emissive={statusPalette.emissive}
              emissiveIntensity={emissiveIntensity}
              roughness={0.55}
              metalness={0.05}
            />
          </RoundedBox>

          {/* Winged Headrest & White Antimacassar Cover */}
          <RoundedBox
            args={[w * 0.68, 0.16, 0.11]}
            radius={0.03}
            smoothness={2}
            position={[0, h / 2 + 0.06, 0.01]}
          >
            <meshStandardMaterial
              color={isUnavailable ? "#475569" : "#F8FAFC"}
              roughness={0.75}
            />
          </RoundedBox>

          {/* Folded Seatback Snack Tray */}
          <RoundedBox
            args={[w * 0.78, 0.24, 0.02]}
            radius={0.01}
            smoothness={2}
            position={[0, -0.02, 0.058]}
          >
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.2} />
          </RoundedBox>
        </group>

        {/* Molded Left & Right Armrests */}
        <RoundedBox
          args={[0.045, 0.045, d * 0.78]}
          radius={0.015}
          position={[-w / 2 - 0.02, 0.16, 0.02]}
        >
          <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.25} />
        </RoundedBox>
        <RoundedBox
          args={[0.045, 0.045, d * 0.78]}
          radius={0.015}
          position={[w / 2 + 0.02, 0.16, 0.02]}
        >
          <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.25} />
        </RoundedBox>

        {/* Seat Number Badge */}
        <Text
          position={[0, 0.065, -0.04]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.13}
          color={labelColor}
          anchorX="center"
          anchorY="middle"
        >
          {seat.seatNumber}
        </Text>
      </group>
    );
  }

  // Sleeper / AC Tier Realistic Berth
  const isSide = seat.section === "SIDE";
  const isLower = seat.berthType === "LB" || seat.berthType === "SL";
  const isUpperOrMid =
    seat.berthType === "MB" ||
    seat.berthType === "UB" ||
    seat.berthType === "SU";

  return (
    <group position={[x, y, z]}>
      {/* Metallic Berth Under-Frame */}
      <mesh position={[0, -h / 2 - 0.015, 0]}>
        <boxGeometry args={[w + 0.02, 0.028, d + 0.02]} />
        <meshStandardMaterial
          color={theme.metalAccentColor}
          metalness={0.75}
          roughness={0.32}
        />
      </mesh>

      {/* Tufted Padded Rexine Mattress */}
      <RoundedBox
        args={[w, h, d]}
        radius={0.032}
        smoothness={3}
        castShadow
        receiveShadow
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshStandardMaterial
          color={cushionColor}
          map={berthTexture}
          bumpMap={berthTexture}
          bumpScale={0.012}
          emissive={statusPalette.emissive}
          emissiveIntensity={emissiveIntensity}
          roughness={0.58}
          metalness={0.06}
        />
      </RoundedBox>

      {/* Status Edge Piping on Aisle Side */}
      <mesh
        position={[
          isSide ? -w / 2 - 0.016 : w / 2 + 0.016,
          0,
          0,
        ]}
      >
        <boxGeometry args={[0.022, h * 0.72, d * 0.94]} />
        <meshStandardMaterial
          color={statusPalette.color}
          emissive={statusPalette.color}
          emissiveIntensity={isBooked || isUnverified ? 0.06 : 0.8}
        />
      </mesh>

      {/* Lower Berth Daytime Backrest Cushion */}
      {isLower && !isSide && (
        <RoundedBox
          args={[w * 0.92, 0.34, 0.09]}
          radius={0.03}
          smoothness={2}
          position={[0, h / 2 + 0.2, seat.seatNumber % 2 === 1 ? -d / 2 + 0.05 : d / 2 - 0.05]}
        >
          <meshStandardMaterial
            color={cushionColor}
            map={berthTexture}
            roughness={0.62}
          />
        </RoundedBox>
      )}

      {/* AC Coach Bedding: Crisp White Pillow & Folded Railway Blanket */}
      {theme.hasBedding && !isUnavailable && (
        <group>
          {/* Pillow at window side */}
          <RoundedBox
            args={isSide ? [0.42, 0.075, 0.3] : [0.3, 0.075, 0.42]}
            radius={0.028}
            smoothness={2}
            position={
              isSide
                ? [0.05, h / 2 + 0.042, -d / 2 + 0.26]
                : [-w / 2 + 0.25, h / 2 + 0.042, 0]
            }
          >
            <meshStandardMaterial color="#F8FAFC" roughness={0.85} />
          </RoundedBox>

          {/* Folded Blanket at aisle side */}
          <RoundedBox
            args={isSide ? [0.46, 0.055, 0.36] : [0.34, 0.055, 0.46]}
            radius={0.02}
            smoothness={2}
            position={
              isSide
                ? [-0.02, h / 2 + 0.032, d / 2 - 0.32]
                : [w / 2 - 0.28, h / 2 + 0.032, 0]
            }
          >
            <meshStandardMaterial color={theme.blanketColor} roughness={0.9} />
          </RoundedBox>
        </group>
      )}

      {/* Upper / Middle Berth Stainless Safety Guard Rail & Diagonal Support Chains */}
      {isUpperOrMid && (
        <>
          <group
            position={[
              isSide ? -w / 2 - 0.015 : w / 2 + 0.015,
              h / 2 + 0.09,
              0,
            ]}
          >
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.014, 0.014, d * 0.78, 8]} />
              <meshStandardMaterial
                color={theme.metalAccentColor}
                metalness={0.85}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[0, -0.05, -d * 0.32]}>
              <cylinderGeometry args={[0.01, 0.01, 0.1, 6]} />
              <meshStandardMaterial color={theme.metalAccentColor} metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[0, -0.05, d * 0.32]}>
              <cylinderGeometry args={[0.01, 0.01, 0.1, 6]} />
              <meshStandardMaterial color={theme.metalAccentColor} metalness={0.85} roughness={0.22} />
            </mesh>
          </group>

          {/* Diagonal Berth Support Chains (from GLB Mirror_Chain reference) */}
          {!isSide && (
            <group position={[w / 2 - 0.12, h / 2 + 0.24, seat.seatNumber % 2 === 1 ? -d / 2 + 0.04 : d / 2 - 0.04]}>
              <mesh rotation={[0, 0, -0.68]}>
                <cylinderGeometry args={[0.008, 0.008, 0.56, 6]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
              </mesh>
            </group>
          )}
        </>
      )}

      {/* 2A / 1A / Humsafar Pleated Privacy Curtains */}
      {theme.hasCurtains && (seat.berthType === "LB" || seat.berthType === "SL") && (
        <group
          position={[
            isSide ? -w / 2 - 0.05 : w / 2 + 0.05,
            0.55,
            0,
          ]}
        >
          {/* Curtain Rod */}
          <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.01, 0.01, d * 0.96, 8]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Gathered Curtain Drape */}
          <mesh position={[0, 0.02, -d * 0.25]}>
            <boxGeometry args={[0.022, 1.06, d * 0.28]} />
            <meshStandardMaterial
              color={theme.curtainColor}
              roughness={0.88}
              transparent
              opacity={0.82}
            />
          </mesh>
        </group>
      )}

      {/* Crisp Berth Number & Type Label */}
      <Text
        position={[0, h / 2 + 0.018, 0]}
        rotation={[-Math.PI / 2, 0, isSide ? Math.PI / 2 : 0]}
        fontSize={0.16}
        color={labelColor}
        outlineWidth={isVacantHighlight ? 0.015 : 0}
        outlineColor="#064E3B"
        anchorX="center"
        anchorY="middle"
      >
        {`${seat.seatNumber} ${seat.berthType}`}
      </Text>
    </group>
  );
});
