"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import {
  Check,
  Info,
  RefreshCw,
  Share2,
  Ticket,
  Box,
  LayoutGrid,
} from "lucide-react";
import {
  Rail3DStageLoader,
  RailSignalSpinner,
} from "@/components/common/RailLoader";
import { getCoachSchema } from "@/lib/coachSchemas";
import { classifyCoachCode } from "@/lib/coachUtils";
import { formatStandardTime } from "@/lib/timeFormat";
import { useSeatStore } from "@/store/useSeatStore";
import { CoachSchematic2D } from "@/components/seat/CoachSchematic2D";
import { ServiceCoachSchematic2D } from "@/components/seat/ServiceCoachSchematic2D";
import { RakePosition2D } from "@/components/seat/RakePosition2D";
import { TrainRoutePanel } from "@/components/seat/TrainRoutePanel";
import { ConfirmTktHandoffModal } from "@/components/booking/ConfirmTktHandoffModal";
import { ApiStateBanner } from "@/components/common/ApiStateBanner";
import { ModernSelect } from "@/components/common/ModernSelect";
import { ModernDatePicker } from "@/components/common/ModernDatePicker";
import { TrainPhotoBanner } from "@/components/common/TrainPhotoBanner";
import { useDestinationTransition } from "@/hooks/useDestinationTransition";
import type { FlightMeta } from "@/lib/searchTransition";
import type {
  CoachAvailabilityResponse,
  CoachBuildType,
  CoachCompositionItem,
  CoachVacancyBreakdown,
  QuotaCode,
  TrainCompositionResponse,
  TrainRouteResponse,
} from "@/types/railway";

const CoachCanvas = dynamic(
  () => import("@/components/3d/CoachCanvas").then((m) => m.CoachCanvas),
  {
    ssr: false,
    loading: () => <Rail3DStageLoader />,
  }
);

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate) || !Number.isFinite(deltaDays) || deltaDays === 0) {
    return isoDate;
  }
  const ts = Date.parse(`${isoDate}T00:00:00Z`);
  if (!Number.isFinite(ts)) return isoDate;
  return new Date(ts + deltaDays * 86400000).toISOString().slice(0, 10);
}

export function BookWorkspaceClient({
  trainNo,
  coachId,
}: {
  trainNo: string;
  coachId: string;
}) {
  const sp = useSearchParams();

  // Keep active coach & class in client state so switching coaches never unmounts the 3D Canvas
  const [activeCoachId, setActiveCoachId] = useState(() => coachId.toUpperCase());
  const [activeClassOverride, setActiveClassOverride] = useState(
    () => sp.get("class") ?? ""
  );

  const upperCoach = activeCoachId;
  const classifiedCoach = useMemo(
    () => classifyCoachCode(upperCoach, activeClassOverride),
    [upperCoach, activeClassOverride]
  );
  const classCode = classifiedCoach.classCode;

  const [fromCode, setFromCode] = useState(() => (sp.get("from") ?? "").toUpperCase());
  const [toCode, setToCode] = useState(() => (sp.get("to") ?? "").toUpperCase());
  const [date, setDate] = useState(() => sp.get("date") ?? "");
  useEffect(() => {
    if (!date) {
      const id = setTimeout(() => {
        setDate(
          new Date().toLocaleDateString("en-CA", {
            timeZone: "Asia/Kolkata",
          })
        );
      }, 0);
      return () => clearTimeout(id);
    }
  }, [date]);
  const quota = ((sp.get("quota") ?? "GN").toUpperCase() as QuotaCode) || "GN";
  const initialTrainName = sp.get("trainName") ?? "";
  const initialCoachType = (sp.get("coachType") ?? "UNKNOWN").toUpperCase() as CoachBuildType;
  const trainSource = (sp.get("trainSource") ?? fromCode).toUpperCase();
  const dDay = sp.get("dDay") ?? "";
  const sharedSeatParam = Number(sp.get("seat") ?? "0");

  const [composition, setComposition] = useState<TrainCompositionResponse | null>(
    null
  );
  const effectiveCoachType = composition?.coachType || initialCoachType;
  const schema = useMemo(
    () => getCoachSchema(classCode, effectiveCoachType),
    [classCode, effectiveCoachType]
  );

  const {
    mode,
    vacantSeats,
    selectedSeats,
    activeSeat,
    profile,
    viewScope,
    cameraPreset,
    handoffOpen,
    setTripContext,
    setModeAndVacancy,
    setSelectedSeats,
    setActiveSeat,
    setViewScope,
    setCameraPreset,
    setHandoffOpen,
  } = useSeatStore();

  const [mobileView, setMobileView] = useState<"2D" | "3D">("3D");
  const [routeData, setRouteData] = useState<TrainRouteResponse | null>(null);
  const [availability, setAvailability] =
    useState<CoachAvailabilityResponse | null>(null);
  const [apiError, setApiError] = useState<{
    errorCode?: string;
    message: string;
  } | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [loadingVacancy, setLoadingVacancy] = useState(false);
  const [vacanciesTripKey, setVacanciesTripKey] = useState("");
  const [availByCoach, setAvailByCoach] = useState<
    Record<string, CoachAvailabilityResponse>
  >({});
  const [coachVacancyMap, setCoachVacancyMap] = useState<
    Record<string, CoachVacancyBreakdown>
  >({});
  const [copiedLink, setCopiedLink] = useState(false);

  const currentTripKey = `${trainNo}:${fromCode}:${toCode}:${date}:${quota}`;
  const vacanciesActiveForTrip =
    Boolean(fromCode && toCode && date) && vacanciesTripKey === currentTripKey;

  useEffect(() => {
    setTripContext({
      trainNumber: trainNo,
      trainName: initialTrainName,
      coachId: upperCoach,
      classCode,
      fromCode,
      toCode,
      date,
      quota,
    });
  }, [
    trainNo,
    initialTrainName,
    upperCoach,
    classCode,
    fromCode,
    toCode,
    date,
    quota,
    setTripContext,
  ]);

  useEffect(() => {
    if (
      sharedSeatParam > 0 &&
      schema.seats.some((s) => s.seatNumber === sharedSeatParam)
    ) {
      setSelectedSeats([sharedSeatParam]);
      setActiveSeat(sharedSeatParam);
      setViewScope("COACH_INTERIOR");
      setCameraPreset("FOCUS_SEAT");
    }
  }, [
    sharedSeatParam,
    schema.seats,
    setSelectedSeats,
    setActiveSeat,
    setViewScope,
    setCameraPreset,
  ]);

  const loadedTrainKeyRef = useRef<string>("");

  const syncJourneyUrl = useCallback(
    (nextFrom: string, nextTo: string, nextDate: string) => {
      const params = new URLSearchParams(window.location.search);
      if (nextFrom) params.set("from", nextFrom);
      if (nextTo) params.set("to", nextTo);
      if (nextDate) params.set("date", nextDate);
      const nextUrl = `/book/${encodeURIComponent(trainNo)}/${encodeURIComponent(
        upperCoach
      )}?${params.toString()}`;
      window.history.replaceState(null, "", nextUrl);
    },
    [trainNo, upperCoach]
  );

  // Load only structural coach positions & route stops automatically on mount
  const fetchTrainMeta = useCallback(async () => {
    if (loadedTrainKeyRef.current === trainNo) return;
    setLoadingData(true);
    setApiError(null);
    setAvailability(null);
    setModeAndVacancy("ADVANCE_PREFERENCE", []);

    try {
      const [compRes, routeRes] = await Promise.all([
        fetch(`/api/trains/${encodeURIComponent(trainNo)}/composition?skipVacancies=1`),
        fetch(`/api/trains/${encodeURIComponent(trainNo)}/route`),
      ]);

      const compJson = await compRes.json();
      if (compJson.ok) {
        setComposition(compJson.data);
        loadedTrainKeyRef.current = trainNo;
      } else {
        setComposition(null);
        setApiError({
          errorCode: compJson.errorCode,
          message: compJson.message,
        });
      }

      const routeJson = await routeRes.json();
      if (routeJson.ok) {
        const loadedRoute = routeJson.data as TrainRouteResponse;
        setRouteData(loadedRoute);
        if (loadedRoute.sourceCode) {
          setFromCode((prev) => prev || loadedRoute.sourceCode);
        }
        if (loadedRoute.destinationCode) {
          setToCode((prev) => prev || loadedRoute.destinationCode);
        }
      }
    } catch {
      setApiError({
        message: "Unable to reach ChaloRail live API.",
      });
    } finally {
      setLoadingData(false);
    }
  }, [trainNo, setModeAndVacancy]);

  useEffect(() => {
    const id = setTimeout(() => {
      void fetchTrainMeta();
    }, 0);
    return () => clearTimeout(id);
  }, [fetchTrainMeta]);

  // Shared helper to fetch vacant berths + live availability for a given coach & class
  const loadVacancyForCoach = useCallback(
    async (
      targetCoachId: string,
      targetClassCode: string,
      options?: { focusInterior?: boolean; includeBatchCounts?: boolean }
    ) => {
      if (!fromCode || !toCode || !date) return;
      const upperTargetCoach = targetCoachId.toUpperCase();
      setLoadingVacancy(true);
      setApiError(null);
      setVacanciesTripKey(currentTripKey);

      try {
        const availUrl = `/api/trains/${encodeURIComponent(
          trainNo
        )}/availability?coach=${encodeURIComponent(
          upperTargetCoach
        )}&class=${encodeURIComponent(targetClassCode)}&date=${encodeURIComponent(
          date
        )}&from=${encodeURIComponent(fromCode)}&to=${encodeURIComponent(
          toCode
        )}&quota=${encodeURIComponent(quota)}&trainSource=${encodeURIComponent(
          trainSource || fromCode
        )}&dDay=${encodeURIComponent(dDay)}`;

        const compUrl = `/api/trains/${encodeURIComponent(
          trainNo
        )}/composition?date=${encodeURIComponent(date)}&from=${encodeURIComponent(
          fromCode
        )}&to=${encodeURIComponent(toCode)}`;

        const availPromise = fetch(availUrl).then((r) => r.json());
        const compPromise = options?.includeBatchCounts
          ? fetch(compUrl).then((r) => r.json()).catch(() => null)
          : Promise.resolve(null);

        const availJson = await availPromise;
        if (!availJson.ok) {
          setAvailability(null);
          setModeAndVacancy("ADVANCE_PREFERENCE", []);
          setApiError({
            errorCode: availJson.errorCode,
            message: availJson.message,
          });
        } else {
          const data: CoachAvailabilityResponse = availJson.data;
          const cacheKey = `${currentTripKey}:${upperTargetCoach}`;
          setAvailByCoach((prev) => ({ ...prev, [cacheKey]: data }));
          if (data.coachVacancies) {
            setCoachVacancyMap((prev) => ({ ...prev, ...data.coachVacancies }));
          }
          setAvailability(data);
          setModeAndVacancy(data.mode, data.vacantSeats);

          if (
            options?.focusInterior &&
            data.mode === "CURRENT_VACANCY"
          ) {
            setViewScope("COACH_INTERIOR");
          }

          if (data.coachVacantCounts) {
            setComposition((prev) => {
              if (!prev) return prev;
              const counts = data.coachVacantCounts!;
              return {
                ...prev,
                chartPrepared: data.chartPrepared || prev.chartPrepared,
                vacantBoardedFrom: data.fromCode,
                vacantToStation: data.toCode,
                coaches: prev.coaches.map((c) => {
                  const cCount = counts[c.coachId.toUpperCase()];
                  if (!cCount) return c;
                  return {
                    ...c,
                    vacantBerths: cCount.full,
                    splitVacantBerths: cCount.split,
                  };
                }),
              };
            });
          }
        }

        const compJson = await compPromise;
        if (compJson?.ok && compJson.data) {
          const nextComp = compJson.data as TrainCompositionResponse;
          if (nextComp.coachVacancies) {
            setCoachVacancyMap((prev) => ({ ...prev, ...nextComp.coachVacancies }));
          }
          const availCounts = availJson?.ok
            ? (availJson.data as CoachAvailabilityResponse).coachVacantCounts
            : undefined;
          setComposition({
            ...nextComp,
            coaches: nextComp.coaches.map((c) => {
              const fallback = availCounts?.[c.coachId.toUpperCase()];
              return {
                ...c,
                vacantBerths: c.vacantBerths ?? fallback?.full,
                splitVacantBerths: c.splitVacantBerths ?? fallback?.split,
              };
            }),
          });
        }
      } catch {
        setApiError({
          message: "Unable to load live vacant berths.",
        });
      } finally {
        setLoadingVacancy(false);
      }
    },
    [
      currentTripKey,
      trainNo,
      fromCode,
      toCode,
      date,
      quota,
      trainSource,
      dDay,
      setModeAndVacancy,
      setViewScope,
    ]
  );

  // Load vacant berths & live availability strictly when the user clicks
  const fetchVacantBerths = useCallback(async () => {
    if (!classifiedCoach.isReservable) return;
    await loadVacancyForCoach(upperCoach, classCode, {
      focusInterior: true,
      includeBatchCounts: true,
    });
  }, [classifiedCoach.isReservable, loadVacancyForCoach, upperCoach, classCode]);

  const handleInspectSeat = useCallback(
    (seatNumber: number) => {
      setSelectedSeats([seatNumber]);
      setActiveSeat(seatNumber);
      setViewScope("COACH_INTERIOR");
      if (cameraPreset !== "FIRST_PERSON_POV") {
        setCameraPreset("FOCUS_SEAT");
      }
    },
    [cameraPreset, setActiveSeat, setCameraPreset, setSelectedSeats, setViewScope]
  );

  const selectedBlueprints = useMemo(
    () =>
      selectedSeats
        .map((num) => schema.seats.find((s) => s.seatNumber === num))
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [selectedSeats, schema.seats]
  );

  const handleShareLink = async () => {
    const url = new URL(window.location.href);
    if (selectedSeats[0]) {
      url.searchParams.set("seat", String(selectedSeats[0]));
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const clearCoachVacancyCounts = () => {
    setCoachVacancyMap({});
    setComposition((prev) =>
      prev
        ? {
          ...prev,
          chartPrepared: undefined,
          coaches: prev.coaches.map((c) => ({
            ...c,
            vacantBerths: undefined,
            splitVacantBerths: undefined,
          })),
        }
        : prev
    );
  };

  const switchCoach = (coach: CoachCompositionItem) => {
    const nextCoach = coach.coachId.toUpperCase();
    const coachMeta = classifyCoachCode(nextCoach, coach.classCode);
    setActiveCoachId(nextCoach);
    setActiveClassOverride(coach.classCode);
    setApiError(null);

    const params = new URLSearchParams(sp.toString());
    params.set("class", coach.classCode);
    params.delete("seat");
    const nextUrl = `/book/${encodeURIComponent(trainNo)}/${encodeURIComponent(
      nextCoach
    )}?${params.toString()}`;
    window.history.replaceState(null, "", nextUrl);

    if (vacanciesActiveForTrip && coachMeta.isReservable) {
      const cached = availByCoach[`${currentTripKey}:${nextCoach}`];
      if (cached) {
        setAvailability(cached);
        setModeAndVacancy(cached.mode, cached.vacantSeats);
        return;
      }

      const breakdown = coachVacancyMap[nextCoach];
      if (breakdown) {
        const instant: CoachAvailabilityResponse = {
          trainNumber: trainNo,
          coachId: nextCoach,
          classCode: coach.classCode,
          date,
          fromCode,
          toCode,
          quota,
          mode: "CURRENT_VACANCY",
          chartPrepared: true,
          chartType: availability?.chartType ?? composition?.chartType,
          statusText:
            breakdown.fullSeats.length > 0
              ? `CURR_AVBL ${breakdown.fullSeats.length}`
              : breakdown.splitSeats.length > 0
                ? "SPLIT CHART VACANCY"
                : "CHART_PREPARED",
          statusType: breakdown.fullSeats.length > 0 ? "AVL" : "NOT_AVAILABLE",
          availableCount: breakdown.fullSeats.length,
          fare:
            availability?.classCode === coach.classCode
              ? availability.fare
              : undefined,
          vacantSeats: breakdown.fullSeats,
          splitVacantSeats: breakdown.splitSeats,
          vacantBerthDetails: breakdown.vacantBerthDetails,
          reportedVacantCount: new Set([
            ...breakdown.fullSeats,
            ...breakdown.splitSeats,
          ]).size,
          vacantSegmentOrigins: breakdown.splitOrigins,
          occupiedSeats: [],
          message:
            breakdown.fullSeats.length > 0
              ? `${breakdown.fullSeats.length} chart-listed berth(s) cover ${fromCode} to ${toCode} in Coach ${nextCoach}.`
              : breakdown.splitSeats.length > 0
                ? `IRCTC lists ${breakdown.splitSeats.length} split-leg berth(s) in Coach ${nextCoach} towards ${toCode}; none cover full ${fromCode} to ${toCode}.`
                : `No chart-listed vacant berths for Coach ${nextCoach} from ${fromCode} to ${toCode}.`,
        };
        setAvailability(instant);
        setModeAndVacancy("CURRENT_VACANCY", breakdown.fullSeats);
        return;
      }

      void loadVacancyForCoach(nextCoach, coach.classCode, {
        focusInterior: false,
        includeBatchCounts: false,
      });
      return;
    }

    setAvailability(null);
    setModeAndVacancy("ADVANCE_PREFERENCE", []);
  };

  const haltStops = useMemo(
    () => (routeData?.stops ?? []).filter((s) => s.isHalt),
    [routeData]
  );

  const destinationHalts = useMemo(() => {
    if (haltStops.length === 0) return [];
    const fromIdx = haltStops.findIndex((s) => s.stationCode === fromCode);
    return fromIdx >= 0 ? haltStops.slice(fromIdx + 1) : haltStops;
  }, [haltStops, fromCode]);

  const handleChangeBoardingStation = (nextFromRaw: string) => {
    const nextFrom = nextFromRaw.toUpperCase();
    if (!nextFrom) return;
    const prevIdx = haltStops.findIndex((s) => s.stationCode === fromCode);
    const nextIdx = haltStops.findIndex((s) => s.stationCode === nextFrom);
    let nextDate = date;
    if (nextIdx >= 0) {
      const nextStop = haltStops[nextIdx];
      const prevStop = prevIdx >= 0 ? haltStops[prevIdx] : undefined;
      if (prevStop) {
        nextDate = shiftIsoDate(date, nextStop.dayCount - prevStop.dayCount);
      } else if (composition?.trainStartDate) {
        nextDate = shiftIsoDate(composition.trainStartDate, nextStop.dayCount - 1);
      }
    }
    const toIdx = haltStops.findIndex((s) => s.stationCode === toCode);
    const nextTo =
      nextIdx >= 0 && toIdx <= nextIdx
        ? haltStops[haltStops.length - 1]?.stationCode ?? toCode
        : toCode;

    setFromCode(nextFrom);
    setToCode(nextTo);
    setDate(nextDate);
    setVacanciesTripKey("");
    setAvailability(null);
    setApiError(null);
    setModeAndVacancy("ADVANCE_PREFERENCE", []);
    clearCoachVacancyCounts();
    syncJourneyUrl(nextFrom, nextTo, nextDate);
  };

  const handleChangeDestinationStation = (nextToRaw: string) => {
    const nextTo = nextToRaw.toUpperCase();
    if (!nextTo) return;
    setToCode(nextTo);
    setVacanciesTripKey("");
    setAvailability(null);
    setApiError(null);
    setModeAndVacancy("ADVANCE_PREFERENCE", []);
    clearCoachVacancyCounts();
    syncJourneyUrl(fromCode, nextTo, date);
  };

  const handleChangeDate = (nextDate: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) return;
    setDate(nextDate);
    setVacanciesTripKey("");
    setAvailability(null);
    setApiError(null);
    setModeAndVacancy("ADVANCE_PREFERENCE", []);
    clearCoachVacancyCounts();
    syncJourneyUrl(fromCode, toCode, nextDate);
  };

  const canContinueToBooking = Boolean(trainNo && fromCode && toCode && date);
  const displayTrainName =
    routeData?.trainName ||
    composition?.trainName ||
    initialTrainName ||
    `Train ${trainNo}`;

  const currentPosition = composition?.coaches.find(
    (c) => c.coachId.toUpperCase() === upperCoach
  )?.position;

  const headerCardRef = useRef<HTMLDivElement>(null);
  const coachSubtitle =
    fromCode && toCode
      ? `${fromCode} → ${toCode} • ${date} • Quota ${quota}`
      : routeData
        ? `${routeData.sourceCode} → ${routeData.destinationCode} • ${routeData.totalHalts} halts • ${routeData.totalDistanceKm} km`
        : "2D & 3D Train Coach Position Explorer";
  const coachFlightMeta = useMemo<FlightMeta>(
    () => ({
      kind: "COACH_3D",
      trainNumber: trainNo,
      trainName: displayTrainName,
      coachId: upperCoach,
      subtitle: coachSubtitle,
    }),
    [trainNo, displayTrainName, upperCoach, coachSubtitle]
  );
  const { isTargetHidden: isHeaderHidden, isBodyHidden } =
    useDestinationTransition("COACH_3D", "/book", headerCardRef, coachFlightMeta);

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 pb-28 lg:pb-8 space-y-5">
      {/* Header Bar */}
      <div
        ref={headerCardRef}
        className={`rounded-[32px] card-3d-shell p-1.5 transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isHeaderHidden ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-[26px] card-3d-inner p-4 sm:p-5">
          <div className="flex items-start gap-3">

            <TrainPhotoBanner
              trainNumber={trainNo}
              trainName={displayTrainName}
              className="hidden sm:block h-20 w-30 shrink-0 rounded-[16px]"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono-rail text-xs font-bold text-[#141414]">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {trainNo}
                </span>
                <span className="rounded-full border border-black/[0.08] bg-[#F6F5F0] px-2.5 py-0.5 font-mono-rail text-xs font-semibold text-[#141414]">
                  Coach {upperCoach}
                  {currentPosition ? ` • Pos #${currentPosition}` : ""}
                </span>
              </div>
              <h1 className="mt-0.5 font-heading text-lg font-extrabold tracking-tight text-[#141414]">
                {displayTrainName}
              </h1>
              <p className="mt-0.5 font-mono-rail text-xs text-[#737373]">
                {fromCode && toCode
                  ? `${fromCode} → ${toCode} • ${date} • Quota ${quota}`
                  : routeData
                    ? `${routeData.sourceCode} → ${routeData.destinationCode} • ${routeData.totalHalts} halts • ${routeData.totalDistanceKm} km`
                    : "2D & 3D Train Coach Position Explorer"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-[#F6F5F0] px-4 py-2 text-xs font-semibold text-[#141414] transition hover:bg-white hover:border-black/25"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Link Copied
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  Share 3D View
                </>
              )}
            </button>

            {canContinueToBooking && (
              <button
                type="button"
                onClick={() => setHandoffOpen(true)}
                className="hidden lg:inline-flex items-center gap-2 rounded-full bg-[#141414] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(0,0,0,0.35)] transition hover:bg-[#2A2A2A]"
              >
                <Ticket className="h-4 w-4" />
                Book on ConfirmTkt
              </button>
            )}
          </div>
        </div>
      </div>

      <div
        className={`space-y-5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isBodyHidden
            ? "opacity-0 translate-y-6 pointer-events-none"
            : "opacity-100 translate-y-0"
        }`}
      >
      {/* Boarding Station / Destination / Date Selector for Chart & Berth Lookup */}
      {haltStops.length > 0 && (
        <div className="relative z-20 rounded-[30px] card-3d-shell p-1.5">
          <div className="flex flex-wrap items-end gap-3 rounded-[24px] card-3d-inner p-4 text-xs">
            <div className="min-w-[210px] flex-1">
              <label
                htmlFor="boarding-station-select"
                className="mb-1.5 block font-mono-rail text-[11px] font-semibold uppercase tracking-wide text-[#737373]"
              >
                Boarding Station
              </label>
              <ModernSelect
                id="boarding-station-select"
                value={fromCode}
                onChange={handleChangeBoardingStation}
                options={haltStops.slice(0, -1).map((stop) => ({
                  value: stop.stationCode,
                  code: stop.stationCode,
                  label: stop.stationName,
                  meta: `${formatStandardTime(stop.departureTime ?? stop.arrivalTime, "—")}${stop.dayCount > 1 ? ` · Day ${stop.dayCount}` : ""
                    }`,
                }))}
              />
            </div>

            <div className="min-w-[210px] flex-1">
              <label
                htmlFor="destination-station-select"
                className="mb-1.5 block font-mono-rail text-[11px] font-semibold uppercase tracking-wide text-[#737373]"
              >
                Destination Station
              </label>
              <ModernSelect
                id="destination-station-select"
                value={toCode}
                onChange={handleChangeDestinationStation}
                options={destinationHalts.map((stop) => ({
                  value: stop.stationCode,
                  code: stop.stationCode,
                  label: stop.stationName,
                  meta: `${formatStandardTime(stop.arrivalTime ?? stop.departureTime, "—")}${stop.dayCount > 1 ? ` · Day ${stop.dayCount}` : ""
                    }`,
                }))}
              />
            </div>

            <div className="w-full sm:w-48">
              <label
                htmlFor="boarding-date-input"
                className="mb-1.5 block font-mono-rail text-[11px] font-semibold uppercase tracking-wide text-[#737373]"
              >
                Boarding Date
              </label>
              <ModernDatePicker
                id="boarding-date-input"
                value={date}
                onChange={handleChangeDate}
              />
            </div>

            {fromCode && toCode && date && classifiedCoach.isReservable && (
              <button
                type="button"
                disabled={loadingVacancy}
                onClick={fetchVacantBerths}
                className="inline-flex h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#141414] px-5 text-xs font-semibold text-white shadow-[0_6px_16px_-6px_rgba(20,20,20,0.4)] transition hover:bg-[#2A2A2A] disabled:opacity-60"
              >
                {loadingVacancy ? (
                  <>
                    <RailSignalSpinner tone="light" size="xs" />
                    Checking...
                  </>
                ) : availability ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh Vacant Berths
                  </>
                ) : (
                  "Check Vacant Berths"
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {haltStops.length === 0 && fromCode && toCode && date && classifiedCoach.isReservable && !availability && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={loadingVacancy}
            onClick={fetchVacantBerths}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-4 py-2 text-xs font-semibold text-white shadow-[0_6px_16px_-6px_rgba(20,20,20,0.4)] transition hover:bg-[#2A2A2A] disabled:opacity-60"
          >
            {loadingVacancy ? (
              <>
                <RailSignalSpinner tone="light" size="xs" />
                Checking...
              </>
            ) : (
              "Check Vacant Berths"
            )}
          </button>
        </div>
      )}

      {/* 2D Full Train Coach Position Strip (from RailWise + IRCTC Chart) */}
      {composition && composition.coaches.length > 0 && (
        <RakePosition2D
          coaches={composition.coaches}
          activeCoachId={upperCoach}
          onSelectCoach={switchCoach}
        />
      )}

      {/* Live Chart Vacancy / Error Status (shown only while loading, on error, or after clicking Check Vacant Berths) */}
      {loadingData ? (
        <div className="flex items-center gap-3 rounded-2xl card-3d-well px-4 py-3 text-xs font-medium text-[#444444]">
          <RailSignalSpinner size="sm" />
          <span>Syncing coaches, rake order &amp; route schedule...</span>
        </div>
      ) : apiError ? (
        <ApiStateBanner
          errorCode={apiError.errorCode}
          message={apiError.message}
          tone="light"
          onRetry={composition ? fetchVacantBerths : fetchTrainMeta}
        />
      ) : availability ? (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs shadow-2xs ${availability.mode === "CURRENT_VACANCY"
            ? "bg-emerald-50/95 text-emerald-900"
            : "bg-white text-[#141414]"
            }`}
        >
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#141414]" />
            <div>
              {availability.mode === "CURRENT_VACANCY" ? (
                <div className="space-y-1.5">
                  <span>
                    <strong>
                      Chart{availability.chartType ? ` ${availability.chartType}` : ""} ({fromCode} → {toCode}):
                    </strong>{" "}
                    {availability.message}
                  </span>
                  {availability.vacantSeats.length === 0 &&
                    (availability.vacantSegmentOrigins?.length ?? 0) > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[11px] font-medium text-amber-800">
                          Board at:
                        </span>
                        {availability.vacantSegmentOrigins!.map((origin) => (
                          <button
                            key={origin}
                            type="button"
                            onClick={() => handleChangeBoardingStation(origin)}
                            className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono-rail text-[11px] font-bold text-amber-900 hover:bg-amber-200"
                          >
                            {origin}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              ) : (
                <span className="font-mono-rail">
                  <strong className="text-[#141414]">
                    {upperCoach} ({classCode})
                  </strong>{" "}
                  · <span className="font-bold">{availability.statusText}</span>
                  {availability.fare !== undefined
                    ? ` · ₹${availability.fare}`
                    : ""}
                </span>
              )}
            </div>
          </div>
          {availability.predictionPercentage !== undefined && (
            <span className="rounded-full bg-emerald-100 px-3 py-1 font-mono-rail font-bold text-emerald-800">
              {availability.predictionPercentage}% Confirmation Chance
            </span>
          )}
        </div>
      ) : null}

      {/* Mobile 2D / 3D Switcher */}
      <div className="flex lg:hidden rounded-full border border-black/[0.07] bg-white p-1 shadow-2xs">
        <button
          type="button"
          onClick={() => setMobileView("3D")}
          className={`flex-1 inline-flex items-center justify-center gap-2 rounded-full py-2 text-xs font-bold transition ${mobileView === "3D"
            ? "bg-[#141414] text-white"
            : "text-[#666666] hover:text-[#141414]"
            }`}
        >
          <Box className="h-4 w-4" />
          3D Train &amp; Coach
        </button>
        <button
          type="button"
          onClick={() => setMobileView("2D")}
          className={`flex-1 inline-flex items-center justify-center gap-2 rounded-full py-2 text-xs font-bold transition ${mobileView === "2D"
            ? "bg-[#141414] text-white"
            : "text-[#666666] hover:text-[#141414]"
            }`}
        >
          <LayoutGrid className="h-4 w-4" />
          2D Map &amp; Route
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: 2D Seat Map */}
        <div
          className={`lg:col-span-5 lg:h-[676px] ${mobileView === "2D" ? "block" : "hidden lg:block"
            }`}
        >
          {classifiedCoach.isReservable ? (
            <CoachSchematic2D
              schema={schema}
              mode={mode}
              vacantSeats={vacantSeats}
              splitVacantSeats={availability?.splitVacantSeats}
              vacantBerthDetails={availability?.vacantBerthDetails}
              selectedSeats={selectedSeats}
              onSelectSeat={handleInspectSeat}
            />
          ) : (
            <ServiceCoachSchematic2D
              coachId={upperCoach}
              category={classifiedCoach.category}
              label={classifiedCoach.label}
              onInspectInterior={() => setViewScope("COACH_INTERIOR")}
            />
          )}
        </div>

        {/* Right Column: Full Train 3D + Inside Coach 3D Canvas */}
        <div
          className={`lg:col-span-7 lg:sticky lg:top-20 h-[540px] lg:h-[676px] rounded-[32px] card-3d-shell p-1.5 ${mobileView === "3D" ? "block" : "hidden lg:block"
            }`}
        >
          <CoachCanvas
            schema={schema}
            coachId={upperCoach}
            coachCategory={classifiedCoach.category}
            trainName={displayTrainName}
            trainNumber={trainNo}
            coachType={composition?.coachType || initialCoachType}
            coaches={composition?.coaches ?? []}
            viewScope={viewScope}
            onChangeViewScope={setViewScope}
            mode={mode}
            vacantSeats={vacantSeats}
            splitVacantSeats={availability?.splitVacantSeats}
            vacantBerthDetails={availability?.vacantBerthDetails}
            selectedSeats={selectedSeats}
            activeSeat={activeSeat}
            cameraPreset={cameraPreset}
            onSelectSeat={handleInspectSeat}
            onChangePreset={setCameraPreset}
            onSelectCoachFromTrain={switchCoach}
          />
        </div>
      </div>

      {/* Full-Width Bottom Section: Train Route & Boarding Platforms */}
      <div className={mobileView === "2D" ? "block" : "hidden lg:block"}>
        <TrainRoutePanel
          route={routeData}
          loading={loadingData && !routeData}
          highlightFrom={fromCode}
          highlightTo={toCode}
        />
      </div>

      {/* Sticky Mobile Bottom Bar */}
      {canContinueToBooking && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.08] bg-white/95 p-3 backdrop-blur-md shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.12)] lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] text-[#737373]">
                {currentPosition ? `Pos #${currentPosition}` : "Coach"} •{" "}
                {classCode}
              </div>
              <div className="truncate font-mono-rail text-sm font-bold text-[#141414]">
                {selectedBlueprints.length > 0
                  ? `Inspecting #${selectedBlueprints[0].seatNumber} (${selectedBlueprints[0].berthType})`
                  : `${upperCoach} • ${fromCode} → ${toCode}`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHandoffOpen(true)}
              className="shrink-0 rounded-full bg-[#141414] px-5 py-2.5 text-xs font-semibold text-white shadow-sm"
            >
              Book on ConfirmTkt
            </button>
          </div>
        </div>
      )}
      </div>

      {/* ConfirmTkt Deep-Link Handoff Modal */}
      <ConfirmTktHandoffModal
        open={handoffOpen}
        onClose={() => setHandoffOpen(false)}
        trainNumber={trainNo}
        trainName={displayTrainName}
        fromCode={fromCode || "SRC"}
        toCode={toCode || "DST"}
        date={date}
        classCode={classCode}
        quota={quota}
        coachId={upperCoach}
        selectedBlueprints={selectedBlueprints}
        profile={profile}
        availability={availability}
        vacantSeats={vacantSeats}
      />
    </div>
  );
}
