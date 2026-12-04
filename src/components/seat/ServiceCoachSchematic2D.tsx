"use client";

import React, { useRef, useState } from "react";
import {
  TrainFront,
  DoorOpen,
  ChevronUp,
  ChevronDown,
  Info,
  ArrowRight,
  Utensils,
  Zap,
  Package,
  ShieldCheck,
} from "lucide-react";
import type { CoachCategory } from "@/types/railway";

interface ServiceCoachSchematic2DProps {
  coachId: string;
  category: CoachCategory;
  label: string;
  onInspectInterior: () => void;
}

const PANTRY_ZONES = [
  {
    title: "Service Counter & Issuing Window",
    meta: "Meal tray staging & hot-case distribution",
    icon: Utensils,
    tag: "Front End",
  },
  {
    title: "Main Cooking & Heating Galley",
    meta: "Commercial ovens, boilers & fume hood",
    icon: Utensils,
    tag: "Mid Galley",
  },
  {
    title: "Chiller & Beverage Storage",
    meta: "Cold racks & insulated milk/water crates",
    icon: Package,
    tag: "Cold Zone",
  },
  {
    title: "Pantry Crew Station",
    meta: "Supervisor desk & staff washroom access",
    icon: ShieldCheck,
    tag: "Rear End",
  },
];

const BRAKE_ZONES = [
  {
    title: "Power & Alternator Bay",
    meta: "End-on-generation power unit & exhaust ducting",
    icon: Zap,
    tag: "Power Bay",
  },
  {
    title: "Switchgear & Breaker Panel",
    meta: "750V coach feeder instrumentation",
    icon: Zap,
    tag: "Control",
  },
  {
    title: "Luggage & Parcel Hold",
    meta: "Mesh security enclosure for booked parcels",
    icon: Package,
    tag: "Cargo",
  },
  {
    title: "Guard Cabin & Brake Wheel",
    meta: "Observation desk, emergency hand brake & rear door",
    icon: ShieldCheck,
    tag: "Guard",
  },
];

export function ServiceCoachSchematic2D({
  coachId,
  category,
  label,
  onInspectInterior,
}: ServiceCoachSchematic2DProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [scrollEdge, setScrollEdge] = useState<{ top: boolean; bottom: boolean }>({
    top: true,
    bottom: false,
  });

  const handleScrollSync = () => {
    const el = listRef.current;
    if (!el) return;
    setScrollEdge({
      top: el.scrollTop <= 4,
      bottom: el.scrollTop + el.clientHeight >= el.scrollHeight - 4,
    });
  };

  const scrollBays = (dir: "up" | "down") => {
    listRef.current?.scrollBy({
      top: dir === "up" ? -260 : 260,
      behavior: "smooth",
    });
  };

  const isGen = category === "GEN";
  const zones = category === "PANTRY" ? PANTRY_ZONES : BRAKE_ZONES;

  return (
    <div className="h-full rounded-[32px] card-3d-shell p-1.5">
      <div className="flex h-full flex-col rounded-[26px] card-3d-inner p-4 sm:p-5">
        {/* Legend */}
        <div className="mb-3 shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#444444]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#141414]">
              <TrainFront className="h-3.5 w-3.5" />
              Coach {coachId}
            </span>
            <span className="rounded-full bg-[#F6F5F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#555555]">
              {isGen ? "Unreserved Sitting" : label}
            </span>
          </div>
          <span className="text-[11px] font-mono-rail text-[#737373]">
            {isGen ? "9 Open Bays · ~90 Seats" : "Non-Berth Service Car"}
          </span>
        </div>

        {/* Fixed-height Info Banner */}
        <div className="mb-3 shrink-0 flex h-[44px] items-center justify-between gap-2 rounded-2xl border border-black/[0.07] bg-[#F6F5F0] px-3 text-xs">
          <div className="flex min-w-0 items-center gap-2 text-[11px] text-[#555555]">
            <Info className="h-3.5 w-3.5 shrink-0 text-[#141414]" />
            <span className="truncate">
              {isGen
                ? "Unreserved open benches — board near engine/tail per 3D position."
                : category === "PANTRY"
                ? "Service kitchen & meal staging — no passenger berths allotted."
                : "Guard, luggage & generator equipment car — no passenger berths."}
            </span>
          </div>
          <button
            type="button"
            onClick={onInspectInterior}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#141414] px-3 py-1 text-[10px] font-semibold text-white transition hover:bg-[#2A2A2A]"
          >
            3D Interior
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        {/* Vestibule Front Banner */}
        <div className="mb-2.5 shrink-0 flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#F6F5F0] px-3 py-1.5 text-[11px] font-medium text-[#555555]">
          <span className="inline-flex items-center gap-1.5">
            <DoorOpen className="h-3.5 w-3.5 text-[#141414]" />
            {isGen ? "Front Entry & Wide Doors" : "Front Vestibule Bulkhead"}
          </span>
          {isGen && (
            <button
              type="button"
              disabled={scrollEdge.top}
              onClick={() => scrollBays("up")}
              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#141414] shadow-2xs transition hover:bg-[#141414] hover:text-white disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronUp className="h-3 w-3" />
              Prev
            </button>
          )}
        </div>

        {/* Body Schematic */}
        {isGen ? (
          <div
            ref={listRef}
            onScroll={handleScrollSync}
            className="space-y-2.5 h-[420px] lg:h-auto lg:min-h-0 lg:flex-1 overflow-y-auto no-scrollbar scroll-smooth"
          >
            {Array.from({ length: 9 }, (_, i) => i + 1).map((bayNum) => {
              const isDoorBay = bayNum === 1 || bayNum === 9;
              return (
                <div
                  key={bayNum}
                  className="rounded-2xl border border-black/[0.06] bg-[#FAF9F6] p-2.5"
                >
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-mono-rail font-semibold text-[#141414]">
                      Bay {bayNum}
                    </span>
                    <span className="rounded-full border border-black/[0.07] bg-white px-2 py-0.5 text-[10px] text-[#666666]">
                      {isDoorBay ? "Near Wide Entry" : "Overhead Luggage Rack"}
                    </span>
                  </div>

                  <div className="grid grid-cols-[1fr_14px_78px] items-stretch gap-1.5">
                    <div className="space-y-1.5">
                      <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 px-3 py-2 text-center font-mono-rail text-[11px] font-semibold text-sky-900">
                        3-Seat Facing Bench
                      </div>
                      <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 px-3 py-2 text-center font-mono-rail text-[11px] font-semibold text-sky-900">
                        3-Seat Facing Bench
                      </div>
                    </div>

                    <div className="flex items-center justify-center">
                      <div className="h-full w-px bg-black/[0.08]" />
                    </div>

                    <div className="flex items-center justify-center rounded-xl border border-sky-200/80 bg-sky-50/70 px-1.5 py-2 text-center font-mono-rail text-[10px] font-semibold text-sky-900">
                      Side 2-Seat Bench
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-1 min-h-0 flex-col justify-between gap-2.5 overflow-y-auto no-scrollbar">
            {zones.map((zone, idx) => {
              const Icon = zone.icon;
              return (
                <div
                  key={zone.title}
                  className="flex flex-1 items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#141414] shadow-2xs">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-heading text-xs font-bold text-[#141414]">
                        {idx + 1}. {zone.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#666666]">
                        {zone.meta}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#F3F1EC] px-2.5 py-0.5 font-mono-rail text-[10px] font-semibold text-[#555555]">
                    {zone.tag}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Vestibule Rear Banner */}
        <div className="mt-2.5 shrink-0 flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#F6F5F0] px-3 py-1.5 text-[11px] font-medium text-[#555555]">
          <span className="inline-flex items-center gap-1.5">
            <DoorOpen className="h-3.5 w-3.5 text-[#141414]" />
            {isGen ? "Rear Entry & Wide Doors" : "Rear Vestibule Bulkhead"}
          </span>
          {isGen && (
            <button
              type="button"
              disabled={scrollEdge.bottom}
              onClick={() => scrollBays("down")}
              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#141414] shadow-2xs transition hover:bg-[#141414] hover:text-white disabled:opacity-40 disabled:pointer-events-none"
            >
              Next
              <ChevronDown className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
