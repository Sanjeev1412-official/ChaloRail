"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Eye,
  Share2,
  TrainFront,
} from "lucide-react";
import { getCoachSchema } from "@/lib/coachSchemas";
import { ApiStateBanner } from "@/components/common/ApiStateBanner";
import {
  Rail3DStageLoader,
  RailCardLoader,
} from "@/components/common/RailLoader";
import { RakePosition2D } from "@/components/seat/RakePosition2D";
import { useDestinationTransition } from "@/hooks/useDestinationTransition";
import type { FlightMeta } from "@/lib/searchTransition";
import type { CanvasViewScope } from "@/store/useSeatStore";
import type {
  CameraPreset,
  CoachCompositionItem,
  PnrStatusResponse,
  TrainCompositionResponse,
} from "@/types/railway";

const CoachCanvas = dynamic(
  () => import("@/components/3d/CoachCanvas").then((m) => m.CoachCanvas),
  {
    ssr: false,
    loading: () => <Rail3DStageLoader />,
  }
);

export function PnrViewerClient({ pnr }: { pnr: string }) {
  const router = useRouter();
  const [data, setData] = useState<PnrStatusResponse | null>(null);
  const [composition, setComposition] =
    useState<TrainCompositionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState<{
    errorCode?: string;
    message: string;
  } | null>(null);

  const [activePassengerIdx, setActivePassengerIdx] = useState(0);
  const [hoveredSeat, setHoveredSeat] = useState<number | null>(null);
  const [viewScope, setViewScope] =
    useState<CanvasViewScope>("COACH_INTERIOR");
  const [cameraPreset, setCameraPreset] =
    useState<CameraPreset>("FIRST_PERSON_POV");
  const [copied, setCopied] = useState(false);

  const fetchPnr = useCallback(async () => {
    setLoading(true);
    setErrorState(null);
    try {
      const res = await fetch(`/api/pnr/${encodeURIComponent(pnr)}`);
      const json = await res.json();
      if (!json.ok) {
        setData(null);
        setErrorState({ errorCode: json.errorCode, message: json.message });
      } else {
        const pnrData: PnrStatusResponse = json.data;
        setData(pnrData);
        setCameraPreset("FIRST_PERSON_POV");

        if (pnrData.trainNumber) {
          try {
            const compRes = await fetch(
              `/api/trains/${encodeURIComponent(pnrData.trainNumber)}/composition`
            );
            const compJson = await compRes.json();
            if (compJson.ok) setComposition(compJson.data);
          } catch {
            // Optional coach position enrichment
          }
        }
      }
    } catch {
      setErrorState({ message: "Network error fetching live PNR status." });
    } finally {
      setLoading(false);
    }
  }, [pnr]);

  useEffect(() => {
    const id = setTimeout(() => {
      void fetchPnr();
    }, 0);
    return () => clearTimeout(id);
  }, [fetchPnr]);

  const activePassenger = data?.passengers[activePassengerIdx];
  const allottedBerth = activePassenger?.berthNumber ?? null;
  const allottedCoach = activePassenger?.coachId || data?.classCode || "B1";

  const schema = useMemo(
    () => getCoachSchema(data?.classCode ?? "3A"),
    [data?.classCode]
  );

  const allottedSeats = useMemo(
    () =>
      (data?.passengers ?? [])
        .map((p) => p.berthNumber)
        .filter((n): n is number => typeof n === "number" && n > 0),
    [data]
  );

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSelectCoachFromRake = (coach: CoachCompositionItem) => {
    if (!data) return;
    router.push(
      `/book/${encodeURIComponent(data.trainNumber)}/${encodeURIComponent(
        coach.coachId
      )}?class=${encodeURIComponent(coach.classCode)}`
    );
  };

  const headerCardRef = useRef<HTMLDivElement>(null);
  const pnrFlightMeta = useMemo<FlightMeta>(
    () => ({ kind: "PNR", pnr }),
    [pnr]
  );
  const { isTargetHidden: isHeaderHidden, isBodyHidden } =
    useDestinationTransition("PNR", "/pnr/", headerCardRef, pnrFlightMeta);

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-7 sm:px-6 lg:px-8 space-y-5">
      <div
        ref={headerCardRef}
        className={`flex flex-wrap items-center justify-between gap-3 transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isHeaderHidden ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="flex items-center gap-3">
          <Link
            href="/pnr"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#555555] shadow-2xs transition hover:border-black/25 hover:text-[#141414]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-editorial text-3xl leading-none tracking-tight text-[#141414]">
              PNR{" "}
              <span className="font-mono-rail text-xl font-bold not-italic text-[#141414]">
                {pnr}
              </span>
            </h1>
            <p className="mt-1 text-xs text-[#666666]">
              Live PNR Status, Coach Position &amp; 3D Berth Walkthrough
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-4 py-2 text-xs font-semibold text-[#141414] shadow-2xs transition hover:bg-[#F6F5F0]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              3D PNR Link Copied
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" />
              Share 3D Seat Link
            </>
          )}
        </button>
      </div>

      <div
        className={`space-y-5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isBodyHidden
            ? "opacity-0 translate-y-6 pointer-events-none"
            : "opacity-100 translate-y-0"
        }`}
      >
      {loading ? (
        <RailCardLoader
          title="Fetching Live PNR Status"
          subtitle="Querying Indian Railways reservation & coach berth position..."
          innerClassName="py-16"
        />
      ) : errorState ? (
        <ApiStateBanner
          errorCode={errorState.errorCode}
          message={errorState.message}
          tone="light"
          onRetry={fetchPnr}
        />
      ) : data ? (
        <>
          {composition && composition.coaches.length > 0 && (
            <RakePosition2D
              coaches={composition.coaches}
              activeCoachId={allottedCoach}
              onSelectCoach={handleSelectCoachFromRake}
            />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: PNR Summary & Passengers */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-[32px] card-3d-shell p-1.5">
                <div className="rounded-[26px] card-3d-inner p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono-rail text-xs font-bold text-[#141414]">
                          <span
                            className={`h-2 w-2 rounded-full ${data.chartPrepared ? "bg-emerald-500" : "bg-amber-500"
                              }`}
                          />
                          {data.trainNumber}
                        </span>
                        <span className="font-mono-rail text-xs font-semibold text-[#737373]">
                          · Class {data.classCode}
                        </span>
                      </div>
                      <h2 className="mt-1.5 font-heading text-xl font-extrabold tracking-tight text-[#141414]">
                        {data.trainName}
                      </h2>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-1 text-[11px] font-bold ${data.chartPrepared
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-amber-200 bg-amber-50 text-amber-700"
                        }`}
                    >
                      {data.chartPrepared ? "Chart Prepared" : "Chart Not Prepared"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-[22px] border border-black/[0.06] bg-[#F6F5F0] p-4 text-xs">
                    <div>
                      <div className="text-[#737373]">Route</div>
                      <div className="mt-0.5 font-mono-rail font-bold text-[#141414]">
                        {data.fromCode} → {data.toCode}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#737373]">Journey Date</div>
                      <div className="mt-0.5 font-mono-rail font-bold text-[#141414]">
                        {data.dateOfJourney}
                      </div>
                    </div>
                  </div>

                  {/* Passenger List */}
                  <div className="space-y-2">
                    <div className="font-mono-rail text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
                      Passengers (Click to inspect berth in 1st-Person 3D)
                    </div>
                    {data.passengers.map((p, idx) => {
                      const active = idx === activePassengerIdx;
                      return (
                        <button
                          key={p.number}
                          type="button"
                          onClick={() => {
                            setActivePassengerIdx(idx);
                            if (p.berthNumber) {
                              setViewScope("COACH_INTERIOR");
                              setCameraPreset("FIRST_PERSON_POV");
                            }
                          }}
                          className={`flex w-full items-center justify-between rounded-[20px] border p-3 text-left transition ${active
                            ? "border-[#141414] bg-[#F6F5F0]"
                            : "border-black/[0.07] bg-[#FAF9F6] hover:border-black/25 hover:bg-white"
                            }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono-rail text-xs font-bold ${active
                                ? "bg-[#141414] text-white"
                                : "bg-white text-[#141414] border border-black/[0.08]"
                                }`}
                            >
                              {p.number}
                            </span>
                            <div>
                              <div className="text-xs font-bold text-[#141414]">
                                Passenger {p.number}
                              </div>
                              <div className="mt-0.5 font-mono-rail text-[11px] text-[#737373]">
                                Booking: {p.bookingStatus}
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="font-mono-rail text-xs font-bold text-emerald-700">
                              {p.currentStatus}
                            </div>
                            {p.coachId && p.berthNumber && (
                              <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#141414]">
                                <Eye className="h-3 w-3" />
                                {p.coachId} / #{p.berthNumber} {p.berthCode ?? ""}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-1">
                    <Link
                      href={`/running-status?trainNo=${encodeURIComponent(
                        data.trainNumber
                      )}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-black/[0.09] bg-[#FAF9F6] py-2.5 text-xs font-semibold text-[#141414] transition hover:bg-[#141414] hover:text-white"
                    >
                      <TrainFront className="h-4 w-4" />
                      Track Live Running Status for {data.trainNumber}
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: First-Person 3D Berth & Full Train Walkthrough */}
            <div className="lg:col-span-7 h-[520px] lg:h-[640px] rounded-[32px] card-3d-shell p-1.5">
              <CoachCanvas
                schema={schema}
                coachId={allottedCoach}
                trainName={data.trainName}
                trainNumber={data.trainNumber}
                coachType={composition?.coachType}
                coaches={composition?.coaches ?? []}
                viewScope={viewScope}
                onChangeViewScope={setViewScope}
                mode={
                  allottedSeats.length > 0
                    ? "CURRENT_VACANCY"
                    : "ADVANCE_PREFERENCE"
                }
                vacantSeats={allottedSeats}
                selectedSeats={allottedBerth ? [allottedBerth] : []}
                topRecommendedSeats={allottedSeats}
                hoveredSeat={hoveredSeat}
                activeSeat={allottedBerth}
                cameraPreset={allottedBerth ? cameraPreset : "DOLLHOUSE"}
                onHoverSeat={setHoveredSeat}
                onSelectSeat={() => setCameraPreset("FIRST_PERSON_POV")}
                onChangePreset={setCameraPreset}
              />
            </div>
          </div>
        </>
      ) : null}
      </div>
    </div>
  );
}
