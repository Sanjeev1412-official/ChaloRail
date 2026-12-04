"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import type { CoachSchema } from "@/lib/coachSchemas";
import { resolveTrainCoachTheme } from "@/lib/coachThemes";
import type { CanvasViewScope } from "@/store/useSeatStore";
import type {
  CameraPreset,
  CoachAvailabilityMode,
  CoachBuildType,
  CoachCategory,
  CoachCompositionItem,
  VacantBerthSegment,
} from "@/types/railway";
import { ModularCoachBuilder } from "./ModularCoachBuilder";
import { ServiceCoachBuilder } from "./ServiceCoachBuilder";
import { CameraRig } from "./CameraRig";
import { FirstPersonOverlay } from "./FirstPersonOverlay";
import type { CoachRenderStyle } from "./SeatMesh";
import {
  FullTrainScene,
  TRAIN_COACH_PITCH,
  TRAIN_FIRST_COACH_Z,
  type FullTrainCameraMode,
} from "./FullTrainScene";

interface CoachCanvasProps {
  schema: CoachSchema;
  coachId: string;
  coachCategory?: CoachCategory;
  trainName?: string;
  trainNumber?: string;
  coachType?: CoachBuildType;
  coaches?: CoachCompositionItem[];
  viewScope: CanvasViewScope;
  onChangeViewScope: (scope: CanvasViewScope) => void;
  mode: CoachAvailabilityMode;
  vacantSeats: number[];
  splitVacantSeats?: number[];
  vacantBerthDetails?: VacantBerthSegment[];
  selectedSeats: number[];
  topRecommendedSeats?: number[];
  hoveredSeat?: number | null;
  activeSeat: number | null;
  cameraPreset: CameraPreset;
  onHoverSeat?: (seatNumber: number | null) => void;
  onSelectSeat: (seatNumber: number) => void;
  onChangePreset: (preset: CameraPreset) => void;
  onSelectCoachFromTrain?: (coach: CoachCompositionItem) => void;
}

const EMPTY_SEATS: number[] = [];
const EMPTY_SEGMENTS: VacantBerthSegment[] = [];

export function CoachCanvas({
  schema,
  coachId,
  coachCategory,
  trainName,
  trainNumber = "",
  coachType,
  coaches = [],
  viewScope,
  onChangeViewScope,
  mode,
  vacantSeats,
  splitVacantSeats = EMPTY_SEATS,
  vacantBerthDetails = EMPTY_SEGMENTS,
  selectedSeats,
  topRecommendedSeats = EMPTY_SEATS,
  hoveredSeat: controlledHoveredSeat,
  activeSeat,
  cameraPreset,
  onHoverSeat: controlledOnHoverSeat,
  onSelectSeat,
  onChangePreset,
  onSelectCoachFromTrain,
}: CoachCanvasProps) {
  const [localHoveredSeat, setLocalHoveredSeat] = useState<number | null>(null);
  const hoveredSeat =
    controlledHoveredSeat !== undefined ? controlledHoveredSeat : localHoveredSeat;
  const handleHoverSeat = useCallback(
    (seatNumber: number | null) => {
      if (controlledOnHoverSeat) {
        controlledOnHoverSeat(seatNumber);
      } else {
        setLocalHoveredSeat(seatNumber);
      }
    },
    [controlledOnHoverSeat]
  );

  const [renderStyle, setRenderStyle] = useState<CoachRenderStyle>("REALISTIC");
  const [fullTrainCameraMode, setFullTrainCameraMode] =
    useState<FullTrainCameraMode>("FOLLOW_COACH");
  const [cutawayRoof, setCutawayRoof] = useState(false);

  const initialCamera = useMemo(
    () => ({
      position: [-14.2, 5.8, -12.2] as [number, number, number],
      fov: 45,
      near: 0.25,
      far: 550,
    }),
    []
  );

  const hasFullTrain = coaches.length > 0;
  const activeScope: CanvasViewScope = hasFullTrain ? viewScope : "COACH_INTERIOR";

  const isServiceCoach =
    coachCategory === "BRAKE" ||
    coachCategory === "GEN" ||
    coachCategory === "PANTRY";

  const theme = useMemo(
    () =>
      resolveTrainCoachTheme({
        trainName,
        trainNumber,
        coachType,
        classCode: schema.code,
      }),
    [trainName, trainNumber, coachType, schema.code]
  );

  const activeCoachIndex = useMemo(() => {
    if (!hasFullTrain) return 0;
    const idx = coaches.findIndex(
      (c) => c.coachId.toUpperCase() === coachId.toUpperCase()
    );
    return idx >= 0 ? idx : 0;
  }, [hasFullTrain, coaches, coachId]);

  const activeCoachZ = hasFullTrain
    ? TRAIN_FIRST_COACH_Z + activeCoachIndex * TRAIN_COACH_PITCH
    : 0;
  const trainMidZ = hasFullTrain
    ? TRAIN_FIRST_COACH_Z +
      ((Math.max(1, coaches.length) - 1) * TRAIN_COACH_PITCH) / 2
    : 0;

  const inspectedSeatNumber = hoveredSeat ?? activeSeat ?? selectedSeats[0] ?? null;
  const inspectedBlueprint = useMemo(
    () =>
      inspectedSeatNumber !== null
        ? schema.seats.find((s) => s.seatNumber === inspectedSeatNumber)
        : undefined,
    [inspectedSeatNumber, schema.seats]
  );

  const isInspectedVacant =
    mode === "CURRENT_VACANCY" && inspectedSeatNumber !== null
      ? vacantSeats.includes(inspectedSeatNumber)
      : undefined;

  const inspectedVacantSegments = useMemo(
    () =>
      inspectedSeatNumber !== null
        ? vacantBerthDetails.filter((d) => d.berthNumber === inspectedSeatNumber)
        : [],
    [inspectedSeatNumber, vacantBerthDetails]
  );

  const activeBlueprint = useMemo(() => {
    const targetNum = activeSeat ?? selectedSeats[0];
    if (!targetNum) return undefined;
    return schema.seats.find((s) => s.seatNumber === targetNum);
  }, [activeSeat, selectedSeats, schema.seats]);

  const currentCoachMeta = useMemo(
    () =>
      coaches.find((c) => c.coachId.toUpperCase() === coachId.toUpperCase()),
    [coaches, coachId]
  );

  const selectCoachRef = useRef(onSelectCoachFromTrain);
  const changeScopeRef = useRef(onChangeViewScope);
  useEffect(() => {
    selectCoachRef.current = onSelectCoachFromTrain;
    changeScopeRef.current = onChangeViewScope;
  }, [onSelectCoachFromTrain, onChangeViewScope]);

  const handleSelectCoach = useCallback((coach: CoachCompositionItem) => {
    if (selectCoachRef.current) {
      selectCoachRef.current(coach);
    }
    changeScopeRef.current("COACH_INTERIOR");
  }, []);

  return (
    <div className="relative h-full min-h-[440px] w-full overflow-hidden rounded-[26px] border border-black/[0.08] bg-gradient-to-b from-[#090F1D] to-[#0F172A]">
      <Canvas
        dpr={[1, 1.5]}
        camera={initialCamera}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={["#0B1222"]} />
        <fog
          attach="fog"
          args={[
            "#0B1222",
            activeScope === "FULL_TRAIN" ? 110 : 45,
            activeScope === "FULL_TRAIN" ? 360 : 140,
          ]}
        />

        <hemisphereLight args={["#DBEAFE", "#0F172A", 0.72]} />
        <ambientLight intensity={0.5} />
        <directionalLight
          position={[22, 32, activeCoachZ + 14]}
          intensity={1.3}
        />
        <pointLight position={[0, 2.3, activeCoachZ - 5]} intensity={0.7} color="#E0F2FE" />
        <pointLight position={[0, 2.3, activeCoachZ + 5]} intensity={0.7} color="#E0F2FE" />

        <Suspense fallback={null}>
          {hasFullTrain && (
            <FullTrainScene
              trainNumber={trainNumber}
              trainName={trainName}
              coaches={coaches}
              activeCoachId={coachId}
              theme={theme}
              cutawayRoof={cutawayRoof}
              hideActiveCoachShell={activeScope === "COACH_INTERIOR"}
              onSelectCoach={handleSelectCoach}
            />
          )}

          {activeScope === "COACH_INTERIOR" && (
            <group
              position={[0, isServiceCoach || !hasFullTrain ? 0 : 0.22, activeCoachZ]}
            >
              {isServiceCoach && coachCategory ? (
                <ServiceCoachBuilder
                  coachId={coachId}
                  category={coachCategory}
                  theme={theme}
                />
              ) : (
                <ModularCoachBuilder
                  schema={schema}
                  theme={theme}
                  renderStyle={renderStyle}
                  cameraPreset={cameraPreset}
                  mode={mode}
                  vacantSeats={vacantSeats}
                  splitVacantSeats={splitVacantSeats}
                  selectedSeats={selectedSeats}
                  topRecommendedSeats={topRecommendedSeats}
                  hoveredSeat={hoveredSeat}
                  hideTracks={hasFullTrain}
                  onHoverSeat={handleHoverSeat}
                  onSelectSeat={onSelectSeat}
                />
              )}
            </group>
          )}

          <CameraRig
            viewScope={activeScope}
            hasFullTrain={hasFullTrain}
            fullTrainCameraMode={fullTrainCameraMode}
            preset={cameraPreset}
            schema={schema}
            activeSeatBlueprint={activeBlueprint}
            activeCoachZ={activeCoachZ}
            trainMidZ={trainMidZ}
            interiorYOffset={hasFullTrain && !isServiceCoach ? 0.22 : 0}
            isServiceCoach={isServiceCoach}
          />
        </Suspense>
      </Canvas>

      <FirstPersonOverlay
        viewScope={activeScope}
        onChangeViewScope={(scope) => {
          onChangeViewScope(scope);
          if (scope === "COACH_INTERIOR" && !activeSeat && !selectedSeats.length) {
            onChangePreset("DOLLHOUSE");
          }
          if (scope === "FULL_TRAIN") {
            setFullTrainCameraMode("FOLLOW_COACH");
          }
        }}
        hasFullTrain={hasFullTrain}
        fullTrainCameraMode={fullTrainCameraMode}
        onChangeFullTrainCameraMode={setFullTrainCameraMode}
        cutawayRoof={cutawayRoof}
        onToggleCutawayRoof={() => setCutawayRoof((prev) => !prev)}
        cameraPreset={cameraPreset}
        onChangePreset={onChangePreset}
        renderStyle={renderStyle}
        onToggleRenderStyle={() =>
          setRenderStyle((prev) =>
            prev === "REALISTIC" ? "XRAY" : "REALISTIC"
          )
        }
        isServiceCoach={isServiceCoach}
        isVacancyMode={mode === "CURRENT_VACANCY"}
        vacantCount={vacantSeats.length}
        splitVacantCount={splitVacantSeats.length}
        inspectedBlueprint={inspectedBlueprint}
        isInspectedVacant={isInspectedVacant}
        inspectedVacantSegments={inspectedVacantSegments}
        coachId={coachId}
        coachPosition={currentCoachMeta?.position}
        totalCoaches={coaches.length}
        themeLabel={theme.displayLabel}
      />
    </div>
  );
}
