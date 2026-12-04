"use client";

import React from "react";
import { TrainFront } from "lucide-react";
import type { CoachCompositionItem } from "@/types/railway";
import { classifyCoachCode } from "@/lib/coachUtils";

interface RakePosition2DProps {
  coaches: CoachCompositionItem[];
  activeCoachId: string;
  onSelectCoach: (coach: CoachCompositionItem) => void;
}

export function RakePosition2D({
  coaches,
  activeCoachId,
  onSelectCoach,
}: RakePosition2DProps) {
  if (coaches.length === 0) return null;

  return (
    <div className="rounded-[32px] card-3d-shell p-1.5">
      <div className="rounded-[26px] card-3d-inner p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-sm font-bold text-[#141414]">
              2D Train Coach Position ({coaches.length} Coaches)
            </h2>
            <p className="text-xs text-[#666666]">
              Exact coach order from Engine — tap any coach to view it in 2D &amp; 3D
            </p>
          </div>
          <span className="font-mono-rail text-[11px] font-medium text-[#737373]">
            Engine → Tail
          </span>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(62px,1fr))] gap-2">
          {/* Locomotive Pill */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-2 py-2 text-center">
            <TrainFront className="h-4 w-4 text-rose-600" />
            <span className="mt-1 font-mono-rail text-[11px] font-bold text-rose-700">
              ENG
            </span>
            <span className="text-[9px] font-medium text-rose-600/80">Front</span>
          </div>

          {/* All Coaches in Exact Rake Sequence */}
          {coaches.map((c) => {
            const active = c.coachId.toUpperCase() === activeCoachId.toUpperCase();
            const info = classifyCoachCode(c.coachId, c.classCode);
            return (
              <button
                key={`${c.position}-${c.coachId}`}
                type="button"
                onClick={() => onSelectCoach(c)}
                className={`relative flex flex-col items-center justify-between rounded-xl border px-2 py-2 transition ${active
                  ? "border-[#141414] bg-[#141414] text-white shadow-sm ring-2 ring-black/10"
                  : `${info.badgeColor} hover:brightness-95`
                  }`}
                title={`Position #${c.position} • ${info.label}`}
              >
                <span className="font-mono-rail text-[10px] opacity-75">
                  #{c.position}
                </span>
                <span
                  className={`font-mono-rail text-xs font-extrabold ${active ? "text-white" : "text-[#141414]"
                    }`}
                >
                  {c.coachId}
                </span>
                <span className="text-[10px] font-medium opacity-85">
                  {info.category === "BRAKE" || info.category === "GEN" || info.category === "PANTRY"
                    ? info.category
                    : c.classCode}
                </span>
                {c.vacantBerths !== undefined && c.vacantBerths > 0 ? (
                  <span
                    className={`mt-1 rounded-full px-1.5 py-0.5 font-mono-rail text-[9px] font-bold ${active
                      ? "bg-white/20 text-white"
                      : "bg-emerald-100 text-emerald-700"
                      }`}
                  >
                    {c.vacantBerths} AVL
                  </span>
                ) : c.splitVacantBerths !== undefined && c.splitVacantBerths > 0 ? (
                  <span
                    className={`mt-1 rounded-full px-1.5 py-0.5 font-mono-rail text-[9px] font-bold ${active
                      ? "bg-white/20 text-amber-100"
                      : "bg-amber-100 text-amber-800"
                      }`}
                  >
                    {c.splitVacantBerths} SPLIT
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
