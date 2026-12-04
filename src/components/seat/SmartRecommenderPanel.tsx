"use client";

import React from "react";
import {
  Sparkles,
  Moon,
  Accessibility,
  Laptop,
  Mountain,
  Users,
  Wand2,
} from "lucide-react";
import type { ScoredSeat } from "@/lib/scoringEngine";
import type { TravelerProfile } from "@/types/railway";

interface SmartRecommenderPanelProps {
  profile: TravelerProfile;
  passengerCount: number;
  topSeats: ScoredSeat[];
  onChangeProfile: (profile: TravelerProfile) => void;
  onChangePassengerCount: (count: number) => void;
  onPickBestSeat: () => void;
  onInspectSeat: (seatNumber: number) => void;
}

const PROFILES: Array<{
  id: TravelerProfile;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "SOLO_OVERNIGHT", label: "Solo Overnight", icon: Moon },
  { id: "SENIOR_CITIZEN", label: "Senior Citizen", icon: Accessibility },
  { id: "WORK_LAPTOP", label: "Work / Laptop", icon: Laptop },
  { id: "SCENIC_WINDOW", label: "Scenic Window", icon: Mountain },
  { id: "FAMILY_GROUP", label: "Family Group", icon: Users },
];

export function SmartRecommenderPanel({
  profile,
  passengerCount,
  topSeats,
  onChangeProfile,
  onChangePassengerCount,
  onPickBestSeat,
  onInspectSeat,
}: SmartRecommenderPanelProps) {
  return (
    <div className="rounded-[32px] card-3d-shell p-1.5">
      <div className="rounded-[26px] card-3d-inner p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFEDD5] text-[#9A3412]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-heading text-sm font-bold text-[#141414]">
              Smart Seat Recommender
            </h2>
            <p className="text-xs text-[#666666]">
              Ranks chart-listed vacancies by layout fit. IRCTC assigns the berth.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={topSeats.length === 0}
          onClick={onPickBestSeat}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#2A2A2A] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
        >
          <Wand2 className="h-3.5 w-3.5" />
          Pick Best Listed Berth
        </button>
      </div>

      {/* Traveler Profile Chips */}
      <div className="flex flex-wrap gap-1.5">
        {PROFILES.map((item) => {
          const Icon = item.icon;
          const active = profile === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeProfile(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                active
                  ? "bg-[#141414] text-white shadow-xs"
                  : "border border-black/[0.08] bg-[#F6F5F0] text-[#444444] hover:border-black/25 hover:text-[#141414]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Passenger Count */}
      <div className="flex items-center justify-between rounded-2xl border border-black/[0.06] bg-[#F6F5F0] px-3 py-2">
        <span className="text-xs font-medium text-[#555555]">
          Passengers (clusters in same bay)
        </span>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onChangePassengerCount(n)}
              className={`h-7 w-7 rounded-full font-mono-rail text-xs font-bold transition ${
                passengerCount === n
                  ? "bg-[#141414] text-white"
                  : "border border-black/[0.08] bg-white text-[#555555] hover:border-black/25 hover:text-[#141414]"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Top 3 Recommendations */}
      {topSeats.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Top Matching Berths
          </div>
          <div className="grid gap-2">
            {topSeats.slice(0, 3).map((s) => (
              <button
                key={s.seatNumber}
                type="button"
                onClick={() => onInspectSeat(s.seatNumber)}
                className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-left transition hover:border-amber-400"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-rail text-xs font-bold text-amber-800">
                      #{s.seatNumber} ({s.blueprint.berthType})
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Bay {s.blueprint.bayNumber}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {s.reasons.map((r) => (
                      <span
                        key={r}
                        className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-700"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="font-mono-rail text-sm font-bold text-amber-700">
                  {s.score}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
