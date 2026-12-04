"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Plug,
  AlertTriangle,
  DoorOpen,
  Compass,
  Info,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import type { CoachSchema, SeatBlueprint } from "@/lib/coachSchemas";
import type { CoachAvailabilityMode, VacantBerthSegment } from "@/types/railway";

interface CoachSchematic2DProps {
  schema: CoachSchema;
  mode: CoachAvailabilityMode;
  vacantSeats: number[];
  splitVacantSeats?: number[];
  vacantBerthDetails?: VacantBerthSegment[];
  selectedSeats: number[];
  onSelectSeat: (seatNumber: number) => void;
}

const BERTH_NAMES: Record<string, string> = {
  LB: "Lower Berth",
  MB: "Middle Berth",
  UB: "Upper Berth",
  SL: "Side Lower",
  SU: "Side Upper",
  W: "Window Seat",
  M: "Middle Seat",
  A: "Aisle Seat",
};

export function CoachSchematic2D({
  schema,
  mode,
  vacantSeats,
  splitVacantSeats = [],
  vacantBerthDetails = [],
  selectedSeats,
  onSelectSeat,
}: CoachSchematic2DProps) {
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
    const el = listRef.current;
    if (!el) return;
    el.scrollBy({ top: dir === "up" ? -260 : 260, behavior: "smooth" });
  };
  const vacantSet = useMemo(() => new Set(vacantSeats), [vacantSeats]);
  const splitVacantSet = useMemo(() => new Set(splitVacantSeats), [splitVacantSeats]);
  const selectedSet = useMemo(() => new Set(selectedSeats), [selectedSeats]);

  const segmentsBySeat = useMemo(() => {
    const map = new Map<number, VacantBerthSegment[]>();
    for (const seg of vacantBerthDetails) {
      const list = map.get(seg.berthNumber) ?? [];
      list.push(seg);
      map.set(seg.berthNumber, list);
    }
    return map;
  }, [vacantBerthDetails]);

  const inspectedSeat = useMemo(() => {
    const target = selectedSeats[0];
    if (!target) return undefined;
    return schema.seats.find((s) => s.seatNumber === target);
  }, [selectedSeats, schema.seats]);

  const inspectedSegments = useMemo(
    () => (inspectedSeat ? segmentsBySeat.get(inspectedSeat.seatNumber) ?? [] : []),
    [inspectedSeat, segmentsBySeat]
  );

  const renderSeatPill = (seat: SeatBlueprint) => {
    const isSelected = selectedSet.has(seat.seatNumber);
    const isChartMode = mode === "CURRENT_VACANCY";
    const isVacant = isChartMode && vacantSet.has(seat.seatNumber);
    const isSplitVacant = isChartMode && !isVacant && splitVacantSet.has(seat.seatNumber);
    const isOccupied = isChartMode && !isVacant && !isSplitVacant;
    const seatSegs = segmentsBySeat.get(seat.seatNumber) ?? [];

    let styleClass =
      "bg-[#F6F5F0] border-black/[0.08] text-[#141414] hover:border-black/25 hover:bg-white";

    if (isSelected) {
      styleClass =
        "bg-[#141414] border-[#141414] text-white shadow-sm";
    } else if (isVacant) {
      styleClass =
        "bg-emerald-100 border-emerald-600 text-emerald-950 hover:bg-emerald-200/80";
    } else if (isSplitVacant) {
      styleClass =
        "bg-amber-100 border-amber-500 text-amber-950 hover:bg-amber-200/80";
    } else if (isOccupied) {
      styleClass =
        "bg-[#F4F3EE] border-black/[0.06] text-[#9CA3AF] opacity-80 hover:border-black/20 hover:opacity-100";
    }

    const segmentSummary =
      seatSegs.length > 0
        ? ` (${seatSegs.map((s) => `${s.from}→${s.to}`).join(", ")})`
        : "";

    return (
      <button
        key={seat.seatNumber}
        type="button"
        onClick={() => onSelectSeat(seat.seatNumber)}
        title={`Berth ${seat.seatNumber} (${BERTH_NAMES[seat.berthType] ?? seat.berthType})${isChartMode
          ? isVacant
            ? ` • Chart Vacant${segmentSummary}`
            : isSplitVacant
              ? ` • Split-Leg Vacant${segmentSummary}`
              : " • Occupied"
          : ""
          }`}
        className={`relative flex flex-col items-center justify-center rounded-xl border px-2 py-1.5 transition-colors duration-150 hover:ring-2 hover:ring-[#141414]/20 ${styleClass}`}
      >
        <div className="flex items-center gap-1">
          <span className="font-mono-rail text-xs font-bold leading-none">
            {seat.seatNumber}
          </span>
          {seat.hasChargingPoint && (
            <Plug className="h-2.5 w-2.5 opacity-75" />
          )}
          {schema.layoutType === "CHAIR_CAR" &&
            seat.windowAlignment === "PILLAR_BLOCKED" && (
              <AlertTriangle className="h-2.5 w-2.5 text-amber-400" />
            )}
        </div>
        <span className="mt-0.5 text-[10px] font-medium opacity-85 leading-none">
          {seat.berthType}
        </span>
      </button>
    );
  };

  const bays = useMemo(() => {
    const map = new Map<number, SeatBlueprint[]>();
    for (const seat of schema.seats) {
      const list = map.get(seat.bayNumber) ?? [];
      list.push(seat);
      map.set(seat.bayNumber, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [schema.seats]);

  const rows = useMemo(() => {
    if (schema.layoutType !== "CHAIR_CAR") return [];
    const map = new Map<string, SeatBlueprint[]>();
    for (const seat of schema.seats) {
      const key = seat.rowLabel ?? `R${seat.bayNumber}`;
      const list = map.get(key) ?? [];
      list.push(seat);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [schema]);

  return (
    <div className="h-full rounded-[32px] card-3d-shell p-1.5">
      <div className="flex h-full flex-col rounded-[26px] card-3d-inner p-4 sm:p-5">
        {/* Legend */}
        <div className="mb-3 shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#444444]">
            {mode === "CURRENT_VACANCY" ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-[#10B981]" />
                  Chart Vacant ({vacantSet.size})
                </span>
                {splitVacantSet.size > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-[#F59E0B]" />
                    Split-Leg Vacant ({splitVacantSet.size})
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-black/[0.1] bg-[#F6F5F0]" />
                  Occupied ({Math.max(0, schema.totalSeats - vacantSet.size - splitVacantSet.size)})
                </span>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-black/15 bg-[#F6F5F0]" />
                Berth Layout Preview
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-[#141414]" />
              Inspecting in 3D
            </span>
          </div>
          <span className="text-[11px] font-mono-rail text-[#737373]">
            {schema.name} ({schema.totalSeats} seats)
          </span>
        </div>

        {/* Fixed-height Seat / Berth Inspector Banner (never shifts bays vertically) */}
        <div className="mb-3 shrink-0 flex h-[44px] items-center justify-between gap-2 overflow-hidden rounded-2xl border border-black/[0.07] bg-[#F6F5F0] px-3 text-xs">
          {inspectedSeat ? (
            <>
              <div className="flex min-w-0 items-center gap-2 truncate">
                <span className="shrink-0 font-mono-rail font-bold text-[#141414]">
                  Berth #{inspectedSeat.seatNumber}
                </span>
                <span className="truncate font-medium text-[#555555]">
                  {BERTH_NAMES[inspectedSeat.berthType] ?? inspectedSeat.berthType} •
                  Bay {inspectedSeat.bayNumber}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-[11px] text-[#444444]">
                <span className="hidden sm:inline-flex items-center gap-1">
                  <Compass className="h-3 w-3 text-[#141414]" />
                  {inspectedSeat.windowAlignment.replace("_", " ")}
                </span>
                {inspectedSeat.hasChargingPoint && (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <Plug className="h-3 w-3" />
                    Socket
                  </span>
                )}
                {inspectedSegments[0] && (
                  <span
                    className={`rounded-full border px-2 py-0.5 font-mono-rail text-[10px] font-semibold ${inspectedSegments[0].coversJourney
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                  >
                    {inspectedSegments[0].from} → {inspectedSegments[0].to}
                  </span>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 text-[11px] text-[#666666]">
              <Info className="h-3.5 w-3.5 text-[#141414] shrink-0" />
              <span className="truncate">
                Tap any berth below to fly the 3D camera directly to it.
              </span>
            </div>
          )}
        </div>

        {/* Vestibule Front Banner */}
        <div className="mb-2.5 shrink-0 flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#F6F5F0] px-3 py-1.5 text-[11px] font-medium text-[#555555]">
          <span className="inline-flex items-center gap-1.5">
            <DoorOpen className="h-3.5 w-3.5 text-[#141414]" />
            Front Entry &amp; Washrooms
          </span>
          <button
            type="button"
            disabled={scrollEdge.top}
            onClick={() => scrollBays("up")}
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#141414] shadow-2xs transition hover:bg-[#141414] hover:text-white disabled:opacity-40 disabled:pointer-events-none"
          >
            <ChevronUp className="h-3 w-3" />
            Prev
          </button>
        </div>

        {schema.layoutType === "CHAIR_CAR" ? (
          <div
            ref={listRef}
            onScroll={handleScrollSync}
            className="space-y-2 h-[420px] lg:h-auto lg:min-h-0 lg:flex-1 overflow-y-auto no-scrollbar scroll-smooth"
          >
            {rows.map(([rowLabel, rowSeats]) => {
              const left = rowSeats.filter((s) => s.section === "LEFT_3");
              const right = rowSeats.filter((s) => s.section === "RIGHT_2");
              return (
                <div
                  key={rowLabel}
                  className="grid grid-cols-[1fr_28px_1fr] items-center gap-2 rounded-2xl border border-black/[0.06] bg-[#FAF9F6] p-2"
                >
                  <div
                    className={`grid gap-1.5 ${left.length === 2 ? "grid-cols-2" : "grid-cols-3"
                      }`}
                  >
                    {left.map(renderSeatPill)}
                  </div>
                  <div className="text-center font-mono-rail text-[10px] text-slate-500">
                    {rowLabel}
                  </div>
                  <div
                    className={`grid gap-1.5 ${right.length === 3 ? "grid-cols-3" : "grid-cols-2"
                      }`}
                  >
                    {right.map(renderSeatPill)}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            ref={listRef}
            onScroll={handleScrollSync}
            className="space-y-2.5 h-[420px] lg:h-auto lg:min-h-0 lg:flex-1 overflow-y-auto no-scrollbar scroll-smooth"
          >
            {bays.map(([bayNum, baySeats]) => {
              const mainSeats = baySeats.filter((s) => s.section === "MAIN");
              const sideSeats = baySeats.filter((s) => s.section === "SIDE");
              const half = Math.ceil(mainSeats.length / 2);
              const leftCol = mainSeats.slice(0, half);
              const rightCol = mainSeats.slice(half);
              const isDoorBay = bayNum === 1 || bayNum === schema.totalBays;

              return (
                <div
                  key={bayNum}
                  className="rounded-2xl border border-black/[0.06] bg-[#FAF9F6] p-2.5"
                >
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-mono-rail font-semibold text-[#141414]">
                      {schema.code === "1A" ? `Cabin ${bayNum}` : `Bay ${bayNum}`}
                    </span>
                    {isDoorBay && (
                      <span className="rounded-full border border-black/[0.07] bg-white px-2 py-0.5 text-[10px] text-[#666666]">
                        Near Door / Washroom
                      </span>
                    )}
                  </div>

                  <div
                    className={`grid items-stretch gap-1.5 ${sideSeats.length > 0
                      ? "grid-cols-[1fr_14px_76px]"
                      : "grid-cols-[1fr_24px]"
                      }`}
                  >
                    <div className="space-y-1.5">
                      <div
                        className={`grid gap-1.5 ${leftCol.length === 3 ? "grid-cols-3" : "grid-cols-2"
                          }`}
                      >
                        {leftCol.map(renderSeatPill)}
                      </div>
                      {rightCol.length > 0 && (
                        <div
                          className={`grid gap-1.5 ${rightCol.length === 3 ? "grid-cols-3" : "grid-cols-2"
                            }`}
                        >
                          {rightCol.map(renderSeatPill)}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-center">
                      <div className="h-full w-px bg-black/[0.08]" />
                    </div>

                    {sideSeats.length > 0 && (
                      <div className="flex flex-col justify-between gap-1.5">
                        {sideSeats.map(renderSeatPill)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Vestibule Rear Banner */}
        <div className="mt-2.5 shrink-0 flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#F6F5F0] px-3 py-1.5 text-[11px] font-medium text-[#555555]">
          <span className="inline-flex items-center gap-1.5">
            <DoorOpen className="h-3.5 w-3.5 text-[#141414]" />
            Rear Entry &amp; Washrooms
            {schema.hasCurtains && (
              <span className="ml-1.5 font-semibold text-[#141414]">· Privacy Curtains</span>
            )}
          </span>
          <button
            type="button"
            disabled={scrollEdge.bottom}
            onClick={() => scrollBays("down")}
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#141414] shadow-2xs transition hover:bg-[#141414] hover:text-white disabled:opacity-40 disabled:pointer-events-none"
          >
            Next
            <ChevronDown className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
