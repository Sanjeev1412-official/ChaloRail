"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Route,
  Search,
  ArrowRight,
  ArrowDown,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import type { TrainRouteResponse } from "@/types/railway";
import { formatStandardTime } from "@/lib/timeFormat";

interface TrainRoutePanelProps {
  route: TrainRouteResponse | null;
  loading?: boolean;
  highlightFrom?: string;
  highlightTo?: string;
}

export function TrainRoutePanel({
  route,
  loading,
  highlightFrom,
  highlightTo,
}: TrainRoutePanelProps) {
  const [haltsOnly, setHaltsOnly] = useState(true);
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const visibleStops = useMemo(() => {
    if (!route) return [];
    const q = query.trim().toLowerCase();
    return route.stops.filter((s) => {
      if (haltsOnly && !s.isHalt) return false;
      if (!q) return true;
      return (
        s.stationCode.toLowerCase().includes(q) ||
        s.stationName.toLowerCase().includes(q)
      );
    });
  }, [route, haltsOnly, query]);

  const fromUpper = highlightFrom?.toUpperCase();
  const toUpper = highlightTo?.toUpperCase();
  const fromSeq = useMemo(
    () =>
      fromUpper
        ? visibleStops.find((s) => s.stationCode === fromUpper)?.stopSequence
        : undefined,
    [fromUpper, visibleStops]
  );
  const toSeq = useMemo(
    () =>
      toUpper
        ? visibleStops.find((s) => s.stationCode === toUpper)?.stopSequence
        : undefined,
    [toUpper, visibleStops]
  );

  const scrollStops = (dir: "up" | "down") => {
    listRef.current?.scrollBy({
      top: dir === "up" ? -240 : 240,
      behavior: "smooth",
    });
  };

  if (loading) {
    return (
      <div className="rounded-[32px] card-3d-shell p-1.5">
        <div className="rounded-[26px] card-3d-inner p-5 text-xs text-[#666666]">
          Loading train route &amp; platform schedule...
        </div>
      </div>
    );
  }

  if (!route) return null;

  return (
    <div className="rounded-[32px] card-3d-shell p-1.5">
      <div className="rounded-[26px] card-3d-inner p-4 sm:p-6 space-y-4">
        {/* Sleek Top Control Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F6F5F0] text-[#141414]">
              <Route className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-heading text-base font-bold tracking-tight text-[#141414]">
                Train Route &amp; Boarding Platforms
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono-rail text-[11px] text-[#737373]">
                <span className="inline-flex items-center gap-1 font-semibold text-[#141414]">
                  {route.sourceCode}
                  <ArrowRight className="h-3 w-3 text-[#737373]" />
                  {route.destinationCode}
                </span>
                <span>·</span>
                <span>{route.totalHalts} halts</span>
                <span>·</span>
                <span>{route.totalDistanceKm} km</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Compact Pill Search */}
            <div className="relative flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8D89]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search station..."
                className="w-full sm:w-48 rounded-full card-3d-well py-1.5 pr-3 pl-8 text-xs text-[#141414] placeholder:text-[#8E8D89] focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/10"
              />
            </div>

            {/* Segmented Toggle: Halts vs All */}
            <div className="inline-flex items-center rounded-full bg-[#F3F1EC] p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setHaltsOnly(true)}
                className={`rounded-full px-3 py-1 transition ${
                  haltsOnly
                    ? "bg-[#141414] text-white shadow-xs"
                    : "text-[#666666] hover:text-[#141414]"
                }`}
              >
                Halts ({route.totalHalts})
              </button>
              <button
                type="button"
                onClick={() => setHaltsOnly(false)}
                className={`rounded-full px-3 py-1 transition ${
                  !haltsOnly
                    ? "bg-[#141414] text-white shadow-xs"
                    : "text-[#666666] hover:text-[#141414]"
                }`}
              >
                All ({route.totalStops})
              </button>
            </div>

            {/* Smooth Up/Down Step Controls */}
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => scrollStops("up")}
                aria-label="Scroll route up"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6F5F0] text-[#555555] transition hover:bg-[#141414] hover:text-white"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollStops("down")}
                aria-label="Scroll route down"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6F5F0] text-[#555555] transition hover:bg-[#141414] hover:text-white"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Continuous Directional Transit Timeline */}
        <div
          ref={listRef}
          className="max-h-[360px] overflow-y-auto no-scrollbar scroll-smooth pr-0.5"
        >
          {visibleStops.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF9F6] py-8 text-center text-xs text-[#737373]">
              No matching stations found.
            </div>
          ) : (
            <div className="divide-y divide-black/[0.04]">
              {visibleStops.map((stop, idx) => {
                const isBoarding = Boolean(fromUpper && stop.stationCode === fromUpper);
                const isDest = Boolean(toUpper && stop.stationCode === toUpper);
                const inJourneyLeg =
                  fromSeq !== undefined &&
                  toSeq !== undefined &&
                  stop.stopSequence >= fromSeq &&
                  stop.stopSequence <= toSeq;
                const arrowInLeg =
                  fromSeq !== undefined &&
                  toSeq !== undefined &&
                  stop.stopSequence >= fromSeq &&
                  stop.stopSequence < toSeq;
                const hasNext = idx < visibleStops.length - 1;

                return (
                  <div
                    key={`${stop.stopSequence}-${stop.stationCode}`}
                    className={`group flex items-stretch gap-3.5 rounded-2xl px-3 py-2.5 transition-colors ${
                      isBoarding || isDest
                        ? "bg-[#F6F5F0]"
                        : inJourneyLeg
                        ? "bg-emerald-50/35 hover:bg-emerald-50/60"
                        : "hover:bg-[#FAF9F6]"
                    }`}
                  >
                    {/* Left Directional Spine & Node */}
                    <div className="flex w-5 shrink-0 flex-col items-center pt-1">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ring-4 ${
                          isBoarding
                            ? "bg-emerald-500 ring-emerald-100"
                            : isDest
                            ? "bg-amber-500 ring-amber-100"
                            : inJourneyLeg
                            ? "bg-emerald-500/80 ring-emerald-50"
                            : stop.isHalt
                            ? "bg-[#141414]/70 ring-[#F6F5F0]"
                            : "bg-[#D6D3CB] ring-transparent"
                        }`}
                      />
                      {hasNext && (
                        <div className="mt-1 flex flex-1 flex-col items-center justify-center">
                          <div
                            className={`h-2 w-px ${
                              arrowInLeg ? "bg-emerald-400" : "bg-black/[0.12]"
                            }`}
                          />
                          <ArrowDown
                            className={`h-3 w-3 -my-0.5 ${
                              arrowInLeg ? "text-emerald-600" : "text-[#8E8D89]"
                            }`}
                          />
                        </div>
                      )}
                    </div>

                    {/* Middle Station Code, Full Name & Meta */}
                    <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-lg px-2 py-0.5 font-mono-rail text-[11px] font-bold ${
                              isBoarding
                                ? "bg-emerald-600 text-white"
                                : isDest
                                ? "bg-amber-500 text-white"
                                : "bg-[#F3F1EC] text-[#141414]"
                            }`}
                          >
                            {stop.stationCode}
                          </span>
                          <span className="text-sm font-semibold text-[#141414] truncate">
                            {stop.stationName}
                          </span>
                          {isBoarding && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                              Boarding
                            </span>
                          )}
                          {isDest && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                              Destination
                            </span>
                          )}
                          {!stop.isHalt && (
                            <span className="text-[10px] font-medium text-[#8E8D89]">
                              Pass-through
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 font-mono-rail text-[11px] text-[#737373]">
                          Day {stop.dayCount} · {stop.distanceKm} km
                        </div>
                      </div>

                      {/* Right Clean Timetable + Platform Badge */}
                      <div className="flex items-center gap-2.5 shrink-0 font-mono-rail text-xs">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F5F0] px-3 py-1 text-[11px] font-medium text-[#444444]">
                          <span>{formatStandardTime(stop.arrivalTime, "Origin")}</span>
                          <ArrowRight className="h-3 w-3 text-[#8E8D89]" />
                          <span className="font-semibold text-[#141414]">
                            {formatStandardTime(stop.departureTime, "Terminus")}
                          </span>
                        </div>
                        {stop.platform && (
                          <span className="rounded-full bg-emerald-100/80 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                            PF {stop.platform}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
