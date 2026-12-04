"use client";

import React from "react";
import {
  Box,
  Eye,
  Focus,
  Footprints,
  Plug,
  Compass,
  Layers,
  TrainFront,
  Maximize2,
  EyeOff,
} from "lucide-react";
import type { CameraPreset, VacantBerthSegment } from "@/types/railway";
import type { SeatBlueprint } from "@/lib/coachSchemas";
import type { CanvasViewScope } from "@/store/useSeatStore";
import type { CoachRenderStyle } from "./SeatMesh";
import type { FullTrainCameraMode } from "./FullTrainScene";

interface FirstPersonOverlayProps {
  viewScope: CanvasViewScope;
  onChangeViewScope: (scope: CanvasViewScope) => void;
  hasFullTrain: boolean;
  fullTrainCameraMode: FullTrainCameraMode;
  onChangeFullTrainCameraMode: (mode: FullTrainCameraMode) => void;
  cutawayRoof: boolean;
  onToggleCutawayRoof: () => void;
  cameraPreset: CameraPreset;
  onChangePreset: (preset: CameraPreset) => void;
  renderStyle: CoachRenderStyle;
  onToggleRenderStyle: () => void;
  isServiceCoach: boolean;
  isVacancyMode?: boolean;
  vacantCount?: number;
  splitVacantCount?: number;
  inspectedBlueprint?: SeatBlueprint;
  isInspectedVacant?: boolean;
  inspectedVacantSegments?: VacantBerthSegment[];
  coachId: string;
  coachPosition?: number;
  totalCoaches?: number;
  themeLabel: string;
}

const INTERIOR_PRESETS: Array<{
  id: CameraPreset;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "DOLLHOUSE", label: "Dollhouse", icon: Box },
  { id: "FOCUS_SEAT", label: "Focus Bay", icon: Focus },
  { id: "FIRST_PERSON_POV", label: "1st-Person POV", icon: Eye },
  { id: "AISLE_WALK", label: "Aisle Walk", icon: Footprints },
];

export function FirstPersonOverlay({
  viewScope,
  onChangeViewScope,
  hasFullTrain,
  fullTrainCameraMode,
  onChangeFullTrainCameraMode,
  cutawayRoof,
  onToggleCutawayRoof,
  cameraPreset,
  onChangePreset,
  renderStyle,
  onToggleRenderStyle,
  isServiceCoach,
  isVacancyMode = false,
  vacantCount = 0,
  splitVacantCount = 0,
  inspectedBlueprint,
  isInspectedVacant,
  inspectedVacantSegments = [],
  coachId,
  coachPosition,
  totalCoaches,
  themeLabel,
}: FirstPersonOverlayProps) {
  return (
    <>
      {/* Top Bar: Exterior <-> Inside Coach Switcher + Camera Presets */}
      <div className="pointer-events-auto absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {hasFullTrain && (
            <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-700/80 bg-[#0F172A]/90 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => onChangeViewScope("FULL_TRAIN")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                  viewScope === "FULL_TRAIN"
                    ? "bg-[#3B82F6] text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <TrainFront className="h-3.5 w-3.5" />
                Exterior ({totalCoaches})
              </button>
              <button
                type="button"
                onClick={() => onChangeViewScope("COACH_INTERIOR")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                  viewScope === "COACH_INTERIOR"
                    ? "bg-[#3B82F6] text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                Inside {coachId}
              </button>
            </div>
          )}

          {viewScope === "FULL_TRAIN" ? (
            <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-700/70 bg-[#0F172A]/85 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => onChangeFullTrainCameraMode("FOLLOW_COACH")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                  fullTrainCameraMode === "FOLLOW_COACH"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Focus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">My Coach</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeFullTrainCameraMode("TRAIN_OVERVIEW")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                  fullTrainCameraMode === "TRAIN_OVERVIEW"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Whole Train</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeFullTrainCameraMode("LOCO_FRONT")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                  fullTrainCameraMode === "LOCO_FRONT"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <TrainFront className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Engine</span>
              </button>
            </div>
          ) : (
            !isServiceCoach && (
              <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-700/70 bg-[#0F172A]/85 p-1 backdrop-blur-md">
                {INTERIOR_PRESETS.map((p) => {
                  const Icon = p.icon;
                  const active = cameraPreset === p.id;
                  const disabled =
                    (p.id === "FOCUS_SEAT" || p.id === "FIRST_PERSON_POV") &&
                    !inspectedBlueprint;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => onChangePreset(p.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all ${
                        active
                          ? "bg-[#3B82F6] text-white shadow-sm"
                          : disabled
                          ? "text-slate-600 cursor-not-allowed"
                          : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      }`}
                      title={disabled ? "Tap a berth or seat first" : p.label}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{p.label}</span>
                    </button>
                  );
                })}
              </div>
            )
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {viewScope === "FULL_TRAIN" ? (
            <button
              type="button"
              onClick={onToggleCutawayRoof}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 bg-[#0F172A]/85 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md hover:border-[#3B82F6]"
            >
              {cutawayRoof ? (
                <>
                  <Eye className="h-3.5 w-3.5 text-emerald-400" />
                  Roof Cutaway
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-sky-400" />
                  Exterior Shell
                </>
              )}
            </button>
          ) : (
            !isServiceCoach && (
              <button
                type="button"
                onClick={onToggleRenderStyle}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 bg-[#0F172A]/85 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md hover:border-[#3B82F6]"
                title="Switch between Realistic and Status X-Ray"
              >
                <Layers className="h-3.5 w-3.5 text-[#3B82F6]" />
                {renderStyle === "REALISTIC" ? "Realistic" : "Status X-Ray"}
              </button>
            )
          )}

          <div className="rounded-xl border border-slate-700/70 bg-[#0F172A]/85 px-3 py-1.5 text-xs text-slate-300 backdrop-blur-md flex items-center gap-2">
            <div>
              <span className="hidden md:inline text-slate-400 mr-1.5">
                {themeLabel} •
              </span>
              <span className="font-mono-rail text-white font-semibold">
                {coachPosition ? `Pos #${coachPosition} (${coachId})` : `Coach ${coachId}`}
              </span>
            </div>
            {isVacancyMode && !isServiceCoach && (
              <span className="inline-flex items-center gap-2 rounded-full bg-slate-900/90 px-2.5 py-0.5 font-mono-rail text-[11px] font-bold">
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  {vacantCount} Vacant
                </span>
                {splitVacantCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    {splitVacantCount} Split
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <span className="h-2 w-2 rounded-full bg-slate-600" />
                  Occupied
                </span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Inspector HUD */}
      {viewScope === "FULL_TRAIN" ? (
        <div className="pointer-events-auto absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-md rounded-2xl border border-slate-700/80 bg-[#0F172A]/90 px-4 py-3 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-white">
                {coachPosition
                  ? `Coach ${coachId} is at Position #${coachPosition} from Engine`
                  : `Coach ${coachId}`}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                Click any coach or seat to smoothly zoom straight inside.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChangeViewScope("COACH_INTERIOR")}
              className="shrink-0 rounded-xl bg-[#3B82F6] px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500"
            >
              Enter {coachId}
            </button>
          </div>
        </div>
      ) : inspectedBlueprint && !isServiceCoach ? (
        <div className="pointer-events-auto absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm rounded-2xl border border-slate-700/80 bg-[#0F172A]/90 p-3.5 shadow-xl backdrop-blur-md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono-rail text-sm font-bold text-white">
                  Berth #{inspectedBlueprint.seatNumber}
                </span>
                <span className="rounded-md bg-[#1E1B4B] px-2 py-0.5 text-[11px] font-semibold text-blue-300 ring-1 ring-blue-500/40">
                  {inspectedBlueprint.berthType} • Bay{" "}
                  {inspectedBlueprint.bayNumber}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Compass className="h-3 w-3 text-sky-400" />
                  {inspectedBlueprint.windowAlignment.replace("_", " ")}
                </span>
                {inspectedBlueprint.hasChargingPoint && (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <Plug className="h-3 w-3" />
                    Socket
                  </span>
                )}
              </div>
              {inspectedVacantSegments.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {inspectedVacantSegments.slice(0, 3).map((seg) => (
                    <span
                      key={`${seg.berthNumber}-${seg.from}-${seg.to}`}
                      className={`rounded px-1.5 py-0.5 font-mono-rail text-[10px] font-semibold ${
                        seg.coversJourney
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {seg.from} → {seg.to}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {isInspectedVacant !== undefined && (
              <span
                className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                  isInspectedVacant
                    ? "bg-emerald-500/20 text-emerald-300"
                    : inspectedVacantSegments.length > 0
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-slate-700/70 text-slate-300"
                }`}
              >
                {isInspectedVacant
                  ? "Chart Vacant"
                  : inspectedVacantSegments.length > 0
                  ? "Split Vacant"
                  : "Occupied"}
              </span>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
