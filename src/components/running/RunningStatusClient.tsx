"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  Clock,
  MapPin,
  Search,
  TrainFront,
} from "lucide-react";
import { ApiStateBanner } from "@/components/common/ApiStateBanner";
import { ModernDatePicker } from "@/components/common/ModernDatePicker";
import { RailCardLoader } from "@/components/common/RailLoader";
import { TrainAutocompleteInput } from "@/components/search/TrainAutocompleteInput";
import { TrainPhotoBanner } from "@/components/common/TrainPhotoBanner";
import { formatStandardTime } from "@/lib/timeFormat";
import { useDestinationTransition } from "@/hooks/useDestinationTransition";
import type { FlightMeta } from "@/lib/searchTransition";
import type { RunningStatusResponse } from "@/types/railway";

export function RunningStatusClient() {
  const router = useRouter();
  const sp = useSearchParams();

  const initialTrain = sp.get("trainNo") ?? "";
  const initialDateParam = sp.get("date") ?? "";

  const [trainInput, setTrainInput] = useState(initialTrain);
  const [dateInput, setDateInput] = useState(initialDateParam);

  useEffect(() => {
    if (!initialDateParam) {
      const id = setTimeout(() => {
        setDateInput(
          new Date().toLocaleDateString("en-CA", {
            timeZone: "Asia/Kolkata",
          })
        );
      }, 0);
      return () => clearTimeout(id);
    }
  }, [initialDateParam]);
  const [data, setData] = useState<RunningStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    errorCode?: string;
    message: string;
  } | null>(null);

  const fetchStatus = useCallback(async (trainNo: string, date: string) => {
    if (!trainNo) return;
    setLoading(true);
    setErrorState(null);
    try {
      const res = await fetch(
        `/api/trains/${encodeURIComponent(
          trainNo
        )}/running-status?date=${encodeURIComponent(date)}`
      );
      const json = await res.json();
      if (!json.ok) {
        setData(null);
        setErrorState({ errorCode: json.errorCode, message: json.message });
      } else {
        setData(json.data);
      }
    } catch {
      setErrorState({ message: "Network error fetching live running status." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialTrain && (initialDateParam || dateInput)) {
      const id = setTimeout(() => {
        void fetchStatus(initialTrain, initialDateParam || dateInput);
      }, 0);
      return () => clearTimeout(id);
    }
  }, [initialTrain, initialDateParam, dateInput, fetchStatus]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trainInput.trim();
    if (!/^\d{4,5}$/.test(cleaned)) {
      setErrorState({ message: "Enter a valid 4 or 5-digit train number." });
      return;
    }
    router.push(
      `/running-status?trainNo=${encodeURIComponent(
        cleaned
      )}&date=${encodeURIComponent(dateInput)}`
    );
  };

  const searchFormRef = useRef<HTMLFormElement>(null);
  const runningFlightMeta = useMemo<FlightMeta>(
    () => ({
      kind: "RUNNING",
      trainNumber: trainInput || initialTrain,
      date: dateInput,
    }),
    [trainInput, initialTrain, dateInput]
  );
  const { isTargetHidden: isFormHidden, isBodyHidden } =
    useDestinationTransition(
      "RUNNING",
      "/running-status",
      searchFormRef,
      runningFlightMeta
    );

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-7 sm:px-6 lg:px-8 space-y-6">
      {/* Search Bar */}
      <form
        ref={searchFormRef}
        onSubmit={handleSubmit}
        className={`relative z-20 rounded-[32px] card-3d-shell p-1.5 transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isFormHidden ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="rounded-[26px] card-3d-inner p-5 sm:p-6">
          <div className="flex items-center gap-3.5 mb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0F2FE] text-[#075985]">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono-rail text-[10px] font-semibold uppercase tracking-[0.16em] text-[#737373]">
                Live Train Telemetry
              </div>
              <h1 className="font-editorial text-3xl leading-tight tracking-tight text-[#141414]">
                Live Train <span className="italic">Running Status</span>
              </h1>
              <p className="text-xs text-[#666666]">
                Real-time current station, delay in minutes, and expected platform
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <TrainAutocompleteInput
              id="running-status-train-input"
              value={trainInput}
              onChange={setTrainInput}
              onSelectTrain={() => setErrorState(null)}
              placeholder="Train Number or Name (e.g. 12952)"
            />
            <div className="w-full sm:w-48">
              <ModernDatePicker value={dateInput} onChange={setDateInput} />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#141414] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(0,0,0,0.35)] transition hover:bg-[#2A2A2A]"
            >
              <Search className="h-4 w-4" />
              Track Train
            </button>
          </div>
        </div>
      </form>

      <div
        className={`space-y-5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isBodyHidden
            ? "opacity-0 translate-y-6 pointer-events-none"
            : "opacity-100 translate-y-0"
        }`}
      >
      {loading ? (
        <RailCardLoader
          title="Locating Live Train Position"
          subtitle="Syncing current station, delay telemetry & expected platforms..."
          innerClassName="py-16"
        />
      ) : errorState ? (
        <ApiStateBanner
          errorCode={errorState.errorCode}
          message={errorState.message}
          tone="light"
          onRetry={() => fetchStatus(trainInput || initialTrain, dateInput)}
        />
      ) : data ? (
        <div className="space-y-5">
          {/* Status Summary Card (Reference Split Widget: Left Controls/Telemetry + Right Photo Inset) */}
          <div className="rounded-[32px] card-3d-shell p-1.5">
            <div className="flex flex-col sm:flex-row items-stretch justify-between gap-5 rounded-[26px] card-3d-inner p-5 sm:p-6">
              <div className="flex-1 flex flex-col justify-between gap-4 min-w-0">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono-rail text-xs font-bold text-[#141414]">
                      <span
                        className={`h-2 w-2 rounded-full ${data.delayMinutes <= 5
                          ? "bg-emerald-500"
                          : data.delayMinutes <= 30
                            ? "bg-amber-500"
                            : "bg-rose-500"
                          }`}
                      />
                      {data.trainNumber}
                    </span>
                    {data.trainSource && data.trainDestination && (
                      <span className="font-mono-rail text-xs font-medium text-[#737373]">
                        · {data.trainSource} → {data.trainDestination}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 font-heading text-xl font-extrabold tracking-tight text-[#141414] sm:text-2xl">
                    {data.trainName || `Train ${data.trainNumber}`}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#555555]">
                    {data.statusMessage}
                  </p>
                </div>

                {/* Circular / Pill Telemetry Row */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-black/[0.07] bg-[#F6F5F0] px-3.5 py-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737373]">
                      Delay
                    </span>
                    <span
                      className={`font-mono-rail text-xs font-bold ${data.delayMinutes <= 5
                        ? "text-emerald-700"
                        : data.delayMinutes <= 30
                          ? "text-amber-700"
                          : "text-rose-700"
                        }`}
                    >
                      {data.delayMinutes === 0
                        ? "On Time"
                        : `${data.delayMinutes}m late`}
                    </span>
                  </div>

                  {data.expectedPlatform && (
                    <div className="inline-flex items-center gap-2 rounded-full border border-black/[0.07] bg-[#F6F5F0] px-3.5 py-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737373]">
                        Platform
                      </span>
                      <span className="font-mono-rail text-xs font-bold text-[#141414]">
                        PF {data.expectedPlatform}
                      </span>
                    </div>
                  )}

                  {data.locoNo && (
                    <span className="rounded-full bg-[#EDE9FE] px-3 py-2 font-mono-rail text-xs font-semibold text-[#5B21B6]">
                      Loco {data.locoNo} {data.locoKind ? `(${data.locoKind})` : ""}
                    </span>
                  )}

                  {data.locoSpeed !== undefined && data.locoSpeed > 0 && (
                    <span className="rounded-full bg-[#ECFCCB] px-3 py-2 font-mono-rail text-xs font-semibold text-[#3F6212]">
                      {data.locoSpeed} km/h
                    </span>
                  )}

                  {data.locationSource && (
                    <span className="rounded-full border border-black/[0.07] bg-[#F6F5F0] px-3 py-2 text-[11px] font-medium text-[#666666]">
                      {data.locationSource}
                    </span>
                  )}
                </div>
              </div>

              {/* Right Inset Photo Panel */}
              <div className="shrink-0 sm:w-52 rounded-[22px] border border-black/[0.06] bg-[#F6F5F0] p-1">
                <TrainPhotoBanner
                  trainNumber={data.trainNumber}
                  trainName={data.trainName}
                  className="h-36 sm:h-full w-full rounded-[18px] border-0"
                />
              </div>
            </div>
          </div>

          {/* Station Timeline */}
          {data.stations.length > 0 && (
            <div className="rounded-[32px] card-3d-shell p-1.5">
              <div className="rounded-[26px] card-3d-inner p-5 sm:p-6">
                <h3 className="mb-4 font-heading text-sm font-bold text-[#141414]">
                  Station-by-Station Progress
                </h3>
                <div className="space-y-2.5">
                  {data.stations.map((st, idx) => (
                    <div
                      key={`${st.stationCode}-${idx}`}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${st.isCurrent
                        ? "border-[#141414] bg-[#F6F5F0] shadow-xs"
                        : st.hasArrived
                          ? "border-black/[0.05] bg-[#FAF9F6] opacity-75"
                          : "border-black/[0.07] bg-[#FAF9F6]"
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-full ${st.isCurrent
                            ? "bg-[#141414] text-white"
                            : st.hasArrived
                              ? "bg-[#ECFCCB] text-[#3F6212]"
                              : "bg-black/[0.05] text-[#666666]"
                            }`}
                        >
                          {st.isCurrent ? (
                            <TrainFront className="h-4 w-4" />
                          ) : (
                            <MapPin className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-rail text-xs font-bold text-[#141414]">
                              {st.stationCode}
                            </span>
                            <span className="text-sm font-semibold text-[#141414]">
                              {st.stationName}
                            </span>
                          </div>
                          {st.distanceKm !== undefined && (
                            <div className="font-mono-rail text-[11px] text-[#737373]">
                              {st.distanceKm} km
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-xs">
                        <div className="text-right font-mono-rail">
                          <div className="text-[#737373]">
                            Sch: {formatStandardTime(st.scheduledArrival || st.scheduledDeparture, "--")}
                          </div>
                          <div className="font-semibold text-[#141414]">
                            Act: {formatStandardTime(st.actualArrival || st.actualDeparture, "--")}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {st.platform && (
                            <span className="rounded-full border border-black/[0.08] bg-white px-2.5 py-0.5 font-mono-rail text-[11px] font-semibold text-[#141414]">
                              PF {st.platform}
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono-rail text-[11px] font-bold ${st.delayMinutes <= 5
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-amber-200 bg-amber-50 text-amber-700"
                              }`}
                          >
                            <Clock className="h-3 w-3" />
                            {st.delayMinutes === 0 ? "0m" : `+${st.delayMinutes}m`}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : null}
      </div>
    </div>
  );
}
