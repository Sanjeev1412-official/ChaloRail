"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Clock,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  TrainFront,
} from "lucide-react";
import { TrainSearchWidget } from "@/components/search/TrainSearchWidget";
import { ApiStateBanner } from "@/components/common/ApiStateBanner";
import {
  RailSignalSpinner,
  TrainResultsSkeleton,
} from "@/components/common/RailLoader";
import { formatStandardTime } from "@/lib/timeFormat";
import { useDestinationTransition } from "@/hooks/useDestinationTransition";
import type { FlightMeta } from "@/lib/searchTransition";
import type {
  AvailabilityChip,
  QuotaCode,
  TrainSearchItem,
} from "@/types/railway";

const CLASS_FILTERS = ["ALL", "1A", "2A", "3A", "3E", "SL", "CC", "EC", "2S"];
const QUOTA_LABELS: Record<QuotaCode, string> = {
  GN: "General",
  TQ: "Tatkal",
  PT: "Premium Tatkal",
  LD: "Ladies",
  SS: "Sr. Citizen",
};

function addDaysIso(isoDate: string, days: number): string {
  const base = new Date(`${isoDate}T00:00:00Z`);
  return new Date(base.getTime() + days * 86400000).toISOString().slice(0, 10);
}

function buildDateStrip(startDateStr: string): Array<{ date: string; label: string; day: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDateStr)) return [];
  const base = new Date(`${startDateStr}T00:00:00Z`);
  const out: Array<{ date: string; label: string; day: string }> = [];
  for (let offset = 0; offset < 7; offset++) {
    const d = new Date(base.getTime() + offset * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      timeZone: "UTC",
    });
    const day = d.toLocaleDateString("en-IN", {
      weekday: "short",
      timeZone: "UTC",
    });
    out.push({ date: iso, label, day });
  }
  return out;
}

function defaultCoachForClass(cls: string): string {
  const c = cls.toUpperCase();
  if (c === "1A") return "H1";
  if (c === "2A") return "A1";
  if (c === "3E") return "M1";
  if (c === "3A") return "B1";
  if (c === "SL") return "S1";
  if (c === "EC") return "E1";
  if (c === "CC") return "C1";
  if (c === "2S") return "D1";
  return "B1";
}

function getTrainQuotaClasses(
  train: TrainSearchItem,
  targetQuota: QuotaCode
): string[] {
  const explicit = train.quotaClasses?.[targetQuota];
  if (explicit) {
    return train.classes.filter((cls) => explicit.includes(cls));
  }
  if (targetQuota === "TQ" || targetQuota === "PT") {
    if (
      train.availableQuotas &&
      !train.availableQuotas.includes("TQ") &&
      !train.availableQuotas.includes(targetQuota)
    ) {
      return [];
    }
    return train.classes.filter((cls) => cls !== "1A" && cls !== "EC");
  }
  if (targetQuota === "LD" || targetQuota === "SS") {
    if (train.availableQuotas && !train.availableQuotas.includes(targetQuota)) {
      return [];
    }
    return train.classes;
  }
  return train.classes;
}

function resolveTrainQuotaState(
  train: TrainSearchItem,
  globalQuota: QuotaCode,
  overrides: { globalQuota: QuotaCode; map: Record<string, QuotaCode> }
) {
  const trainQuotas: QuotaCode[] =
    train.availableQuotas && train.availableQuotas.length > 0
      ? train.availableQuotas
      : ["GN"];
  const supportsPt = trainQuotas.includes("TQ") && !trainQuotas.includes("PT");
  const displayQuotas =
    globalQuota === "PT" && supportsPt
      ? [...trainQuotas, "PT" as QuotaCode]
      : trainQuotas;
  const overrideQuota =
    overrides.globalQuota === globalQuota
      ? overrides.map[train.trainNumber]
      : undefined;
  const requestedUnavailable =
    !overrideQuota && !displayQuotas.includes(globalQuota);
  const activeTrainQuota: QuotaCode =
    overrideQuota ??
    (displayQuotas.includes(globalQuota)
      ? globalQuota
      : displayQuotas[0] ?? "GN");
  return { displayQuotas, activeTrainQuota, requestedUnavailable };
}

function coachTypeBadge(type: TrainSearchItem["coachType"]) {
  if (type === "VANDE_BHARAT") {
    return (
      <span className="rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#075985]">
        Vande Bharat
      </span>
    );
  }
  if (type === "LHB") {
    return (
      <span className="rounded-full bg-[#F6F5F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#141414] ring-1 ring-black/[0.08]">
        LHB Rake
      </span>
    );
  }
  if (type === "ICF") {
    return (
      <span className="rounded-full bg-[#F6F5F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#666666] ring-1 ring-black/[0.06]">
        ICF Rake
      </span>
    );
  }
  return null;
}

export function TrainResultsClient() {
  const router = useRouter();
  const sp = useSearchParams();

  const from = (sp.get("from") ?? "").toUpperCase();
  const to = (sp.get("to") ?? "").toUpperCase();
  const fromName = sp.get("fromName") ?? "";
  const toName = sp.get("toName") ?? "";
  const spDate = sp.get("date");
  const [todayIst, setTodayIst] = useState("");
  const [fallbackDate, setFallbackDate] = useState("");
  useEffect(() => {
    const id = setTimeout(() => {
      const nowIst = new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata",
      });
      setTodayIst(nowIst);
      if (!spDate) {
        setFallbackDate(
          new Date(Date.now() + 86400000).toLocaleDateString("en-CA", {
            timeZone: "Asia/Kolkata",
          })
        );
      }
    }, 0);
    return () => clearTimeout(id);
  }, [spDate]);
  const date = spDate ?? fallbackDate;
  const quota = ((sp.get("quota") ?? "GN").toUpperCase() as QuotaCode) || "GN";

  const [stripState, setStripState] = useState<{
    anchorDate: string;
    startDate: string;
  }>({ anchorDate: "", startDate: "" });

  const [classFilter, setClassFilter] = useState("ALL");
  const [trainQuotaOverrides, setTrainQuotaOverrides] = useState<{
    globalQuota: QuotaCode;
    map: Record<string, QuotaCode>;
  }>({ globalQuota: quota, map: {} });
  const [trains, setTrains] = useState<TrainSearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    errorCode?: string;
    message: string;
  } | null>(null);

  // Per train+class live availability fetched on demand
  const [availMap, setAvailMap] = useState<Record<string, AvailabilityChip>>({});
  const [availLoading, setAvailLoading] = useState<Record<string, boolean>>({});
  const [availError, setAvailError] = useState<Record<string, string>>({});

  const routeSearchRef = useRef<HTMLDivElement>(null);
  const searchMeta = useMemo<FlightMeta>(
    () => ({
      kind: "SEARCH",
      fromCode: from,
      fromName: fromName || from,
      toCode: to,
      toName: toName || to,
      date,
      quota,
    }),
    [from, fromName, to, toName, date, quota]
  );
  const { isTargetHidden: isFlightActive, isBodyHidden: isResultsHidden } =
    useDestinationTransition("SEARCH", "/trains", routeSearchRef, searchMeta);

  const defaultStripStart = useMemo(() => {
    if (!date) return "";
    const shifted = addDaysIso(date, -1);
    return todayIst && shifted < todayIst ? todayIst : shifted;
  }, [date, todayIst]);

  const activeStripStart =
    stripState.anchorDate === date && stripState.startDate
      ? stripState.startDate
      : defaultStripStart;

  const dateStrip = useMemo(() => buildDateStrip(activeStripStart), [activeStripStart]);
  const canStepPrev = Boolean(todayIst && activeStripStart && activeStripStart > todayIst);
  const maxStripStart = todayIst ? addDaysIso(todayIst, 53) : "";
  const canStepNext = Boolean(!maxStripStart || (activeStripStart && activeStripStart < maxStripStart));

  const shiftDateWindow = (deltaDays: number) => {
    if (!activeStripStart) return;
    let nextStart = addDaysIso(activeStripStart, deltaDays);
    if (todayIst && nextStart < todayIst) nextStart = todayIst;
    if (maxStripStart && nextStart > maxStripStart) nextStart = maxStripStart;
    setStripState({ anchorDate: date, startDate: nextStart });
  };

  const fetchTrains = useCallback(async () => {
    if (!from || !to || !date) return;
    setLoading(true);
    setErrorState(null);
    try {
      const res = await fetch(
        `/api/trains/search?from=${encodeURIComponent(
          from
        )}&fromName=${encodeURIComponent(fromName)}&to=${encodeURIComponent(to)}&toName=${encodeURIComponent(toName)}&date=${encodeURIComponent(
          date
        )}&quota=${encodeURIComponent(quota)}`
      );
      const json = await res.json();
      if (!json.ok) {
        setTrains([]);
        setErrorState({ errorCode: json.errorCode, message: json.message });
      } else {
        setTrains(Array.isArray(json.data) ? json.data : []);
      }
    } catch {
      setErrorState({ message: "Network error while searching trains." });
    } finally {
      setLoading(false);
    }
  }, [from, fromName, to, toName, date, quota]);

  useEffect(() => {
    const id = setTimeout(() => {
      void fetchTrains();
    }, 0);
    return () => clearTimeout(id);
  }, [fetchTrains]);

  const fetchClassAvailability = async (
    trainNo: string,
    classCode: string,
    targetQuota: QuotaCode,
    trainSource?: string,
    dDay?: number
  ) => {
    const key = `${trainNo}:${classCode}:${date}:${targetQuota}`;
    setAvailLoading((prev) => ({ ...prev, [key]: true }));
    setAvailError((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    try {
      const coach = defaultCoachForClass(classCode);
      const res = await fetch(
        `/api/trains/${encodeURIComponent(
          trainNo
        )}/availability?coach=${encodeURIComponent(
          coach
        )}&class=${encodeURIComponent(classCode)}&date=${encodeURIComponent(
          date
        )}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(
          to
        )}&quota=${encodeURIComponent(targetQuota)}`
        + `&trainSource=${encodeURIComponent(trainSource ?? from)}&dDay=${encodeURIComponent(String(dDay ?? 2))}&summaryOnly=1`
      );
      const json = await res.json();
      if (!json.ok) {
        setAvailError((prev) => ({ ...prev, [key]: json.message }));
      } else {
        const d = json.data;
        setAvailMap((prev) => ({
          ...prev,
          [key]: {
            classCode,
            status: d.statusText,
            statusType: d.statusType,
            availableCount: d.availableCount,
            fare: d.fare,
            prediction: d.prediction,
            predictionPercentage: d.predictionPercentage,
            reportedVacantCount: d.reportedVacantCount,
            vacantSegmentOrigins: d.vacantSegmentOrigins,
            message: d.message,
          },
        }));
      }
    } catch {
      setAvailError((prev) => ({
        ...prev,
        [key]: "Failed to fetch live availability.",
      }));
    } finally {
      setAvailLoading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const updateQueryParam = (updates: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(updates)) {
      next.set(k, v);
    }
    router.push(`/trains?${next.toString()}`);
  };

  const availableClassFilters = useMemo(() => {
    if (trains.length === 0) return CLASS_FILTERS;
    const present = new Set<string>();
    for (const t of trains) {
      const { activeTrainQuota } = resolveTrainQuotaState(
        t,
        quota,
        trainQuotaOverrides
      );
      for (const c of getTrainQuotaClasses(t, activeTrainQuota)) {
        present.add(c);
      }
    }
    const ordered = CLASS_FILTERS.filter((c) => c === "ALL" || present.has(c));
    return ordered.length > 1 ? ordered : CLASS_FILTERS;
  }, [trains, quota, trainQuotaOverrides]);

  const effectiveClassFilter = availableClassFilters.includes(classFilter)
    ? classFilter
    : "ALL";

  const filteredTrains = useMemo(() => {
    if (effectiveClassFilter === "ALL") return trains;
    return trains.filter((t) => {
      const { activeTrainQuota } = resolveTrainQuotaState(
        t,
        quota,
        trainQuotaOverrides
      );
      return getTrainQuotaClasses(t, activeTrainQuota).includes(
        effectiveClassFilter
      );
    });
  }, [trains, effectiveClassFilter, quota, trainQuotaOverrides]);

  return (
    <div className="relative z-10 mx-auto w-full max-w-[1080px] px-4 py-6 sm:px-6 lg:px-8 space-y-4">
      {/* Always-visible Route Search */}
      <div
        ref={routeSearchRef}
        className={`relative z-20 transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${isFlightActive ? "opacity-0" : "opacity-100"
          }`}
      >
        <TrainSearchWidget
          key={`${from}-${to}-${date}-${quota}`}
          initialFrom={from}
          initialFromName={fromName}
          initialTo={to}
          initialToName={toName}
          initialDate={date}
          initialQuota={quota}
          tone="light"
        />
      </div>

      <div
        className={`space-y-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isResultsHidden
          ? "opacity-0 translate-y-6 pointer-events-none"
          : "opacity-100 translate-y-0"
          }`}
      >
        {!from || !to ? (
          <div className="rounded-[28px] card-3d-shell p-1.5">
            <div className="rounded-[23px] card-3d-inner p-8 text-center text-sm text-[#666666]">
              Enter Origin and Destination stations above to search trains.
            </div>
          </div>
        ) : (
          <>
            {/* Balanced 7-Day Date Strip & Class Filter Bar */}
            <div className="rounded-[28px] card-3d-shell p-1.5">
              <div className="space-y-3 rounded-[23px] card-3d-inner p-3 sm:p-4">
                {/* Row 1: Clean 7-Day Bar without horizontal scrollbar */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!canStepPrev}
                    onClick={() => shiftDateWindow(-7)}
                    aria-label="Previous week"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F6F5F0] text-[#555555] transition hover:bg-[#ECEAE3] hover:text-[#141414] disabled:opacity-35 disabled:pointer-events-none"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto sm:grid sm:grid-cols-7 sm:gap-2 sm:overflow-visible">
                    {dateStrip.map((d) => {
                      const active = d.date === date;
                      return (
                        <button
                          key={d.date}
                          type="button"
                          onClick={() => updateQueryParam({ date: d.date })}
                          className={`min-w-[82px] shrink-0 rounded-2xl px-2.5 py-2 text-center transition sm:min-w-0 ${active
                            ? "bg-[#141414] text-white shadow-[0_6px_14px_-4px_rgba(20,20,20,0.35)]"
                            : "bg-[#F6F5F0] text-[#141414] hover:bg-[#ECEAE3]"
                            }`}
                        >
                          <div className="font-mono-rail text-xs font-bold leading-tight">
                            {d.label}
                          </div>
                          <div
                            className={`mt-0.5 text-[10px] font-medium ${active ? "text-white/75" : "text-[#737373]"
                              }`}
                          >
                            {d.day}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={!canStepNext}
                    onClick={() => shiftDateWindow(7)}
                    aria-label="Next week"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F6F5F0] text-[#555555] transition hover:bg-[#ECEAE3] hover:text-[#141414] disabled:opacity-35 disabled:pointer-events-none"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Row 2: Class Filter Pills + Route Count */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.05] pt-2.5">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="mr-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8E8D89]">
                      Class
                    </span>
                    {availableClassFilters.map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setClassFilter(cls)}
                        className={`rounded-full px-2.5 py-1 font-mono-rail text-[11px] font-semibold transition ${effectiveClassFilter === cls
                          ? "bg-[#141414] text-white"
                          : "text-[#666666] hover:bg-[#F6F5F0] hover:text-[#141414]"
                          }`}
                      >
                        {cls}
                      </button>
                    ))}
                  </div>

                  <span className="font-mono-rail text-xs text-[#666666]">
                    {from} → {to}
                    {!loading && ` · ${filteredTrains.length} trains`}
                  </span>
                </div>
              </div>
            </div>

            {/* Results */}
            {loading ? (
              <TrainResultsSkeleton from={from} to={to} />
            ) : errorState ? (
              <ApiStateBanner
                errorCode={errorState.errorCode}
                message={errorState.message}
                tone="light"
                onRetry={fetchTrains}
              />
            ) : filteredTrains.length === 0 ? (
              <div className="rounded-[28px] card-3d-shell p-1.5">
                <div className="rounded-[23px] card-3d-inner p-8 text-center">
                  <TrainFront className="mx-auto h-7 w-7 text-[#8E8D89]" />
                  <h3 className="mt-2.5 font-editorial text-xl text-[#141414]">
                    No trains found
                  </h3>
                  <p className="mt-1 text-xs text-[#666666]">
                    No direct trains between {from} and {to} on {date}
                    {effectiveClassFilter !== "ALL"
                      ? ` for ${effectiveClassFilter}`
                      : ""}
                    .
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTrains.map((train) => {
                  const {
                    displayQuotas,
                    activeTrainQuota,
                    requestedUnavailable,
                  } = resolveTrainQuotaState(train, quota, trainQuotaOverrides);
                  const quotaClassesList = getTrainQuotaClasses(
                    train,
                    activeTrainQuota
                  );
                  const excludedClasses = train.classes.filter(
                    (c) => !quotaClassesList.includes(c)
                  );

                  const defaultCls =
                    effectiveClassFilter !== "ALL" &&
                      quotaClassesList.includes(effectiveClassFilter)
                      ? effectiveClassFilter
                      : quotaClassesList[0] || train.classes[0] || "3A";
                  const defaultCoach = defaultCoachForClass(defaultCls);
                  const bookHref = `/book/${encodeURIComponent(
                    train.trainNumber
                  )}/${encodeURIComponent(defaultCoach)}?class=${encodeURIComponent(
                    defaultCls
                  )}&from=${encodeURIComponent(
                    train.fromCode
                  )}&to=${encodeURIComponent(
                    train.toCode
                  )}&date=${encodeURIComponent(date)}&quota=${encodeURIComponent(
                    activeTrainQuota
                  )}&trainName=${encodeURIComponent(train.trainName)}&coachType=${encodeURIComponent(train.coachType)}&trainSource=${encodeURIComponent(train.trainSource ?? train.fromCode)}&dDay=${encodeURIComponent(String(train.dDay ?? 2))}`;

                  return (
                    <div
                      key={train.trainNumber}
                      className="rounded-[28px] card-3d-shell card-3d-shell-hover p-1.5"
                    >
                      <div className="rounded-[23px] card-3d-inner p-4 sm:p-5">
                        {/* Top Row: Left Name & Meta | Right Time Inset & 3D CTA */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 font-mono-rail text-xs font-bold text-[#141414]">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                {train.trainNumber}
                              </span>
                              {coachTypeBadge(train.coachType)}
                            </div>
                            <h2 className="mt-1 truncate font-heading text-lg font-bold tracking-tight text-[#141414]">
                              {train.trainName}
                            </h2>
                          </div>

                          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 rounded-[18px] card-3d-well px-3.5 py-2.5 shrink-0">
                            <div className="flex items-center gap-3 font-mono-rail text-xs">
                              <div>
                                <span className="text-sm font-bold text-[#141414]">
                                  {formatStandardTime(train.departureTime)}
                                </span>{" "}
                                <span className="text-[#737373]">{train.fromCode}</span>
                              </div>
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#737373]">
                                <Clock className="h-3 w-3" />
                                {train.duration}
                              </span>
                              <div>
                                <span className="text-sm font-bold text-[#141414]">
                                  {formatStandardTime(train.arrivalTime)}
                                </span>{" "}
                                <span className="text-[#737373]">{train.toCode}</span>
                              </div>
                            </div>

                            <Link
                              href={bookHref}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#2A2A2A]"
                            >
                              3D Coach
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>

                        {/* Available Quotas for this train */}
                        <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-black/[0.05] pt-3">
                          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[#8E8D89]">
                            Quotas
                          </span>
                          {displayQuotas.map((q) => {
                            const isSelected = activeTrainQuota === q;
                            const qClasses = getTrainQuotaClasses(train, q);
                            return (
                              <button
                                key={q}
                                type="button"
                                onClick={() =>
                                  setTrainQuotaOverrides((prev) => ({
                                    globalQuota: quota,
                                    map: {
                                      ...(prev.globalQuota === quota ? prev.map : {}),
                                      [train.trainNumber]: q,
                                    },
                                  }))
                                }
                                title={
                                  qClasses.length > 0
                                    ? `${QUOTA_LABELS[q]} (${qClasses.join(", ")})`
                                    : `${QUOTA_LABELS[q]} (${q})`
                                }
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${isSelected
                                  ? "bg-[#141414] text-white"
                                  : "bg-[#F6F5F0] text-[#555555] hover:bg-[#ECEAE3] hover:text-[#141414]"
                                  }`}
                              >
                                <span className="font-mono-rail font-bold">{q}</span>
                                <span className={isSelected ? "text-white/80" : "text-[#737373]"}>
                                  {QUOTA_LABELS[q]}
                                </span>
                              </button>
                            );
                          })}
                          {requestedUnavailable && (
                            <span className="ml-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                              {quota} N/A · showing {activeTrainQuota}
                            </span>
                          )}
                        </div>

                        {/* Bottom Row: Quota-Filtered Interactive Class Pills */}
                        {train.classes.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            {quotaClassesList.length === 0 ? (
                              <span className="rounded-full bg-[#F6F5F0] px-3 py-1.5 text-xs font-medium text-[#737373]">
                                No classes allotted under {QUOTA_LABELS[activeTrainQuota]} ({activeTrainQuota}) quota.
                              </span>
                            ) : (
                              quotaClassesList.map((cls) => {
                                const key = `${train.trainNumber}:${cls}:${date}:${activeTrainQuota}`;
                                const chip = availMap[key];
                                const isFetching = availLoading[key];
                                const err = availError[key];
                                const coachHref = `/book/${encodeURIComponent(
                                  train.trainNumber
                                )}/${encodeURIComponent(
                                  defaultCoachForClass(cls)
                                )}?class=${encodeURIComponent(
                                  cls
                                )}&from=${encodeURIComponent(
                                  train.fromCode
                                )}&to=${encodeURIComponent(
                                  train.toCode
                                )}&date=${encodeURIComponent(
                                  date
                                )}&quota=${encodeURIComponent(
                                  activeTrainQuota
                                )}&trainName=${encodeURIComponent(train.trainName)}&coachType=${encodeURIComponent(train.coachType)}&trainSource=${encodeURIComponent(train.trainSource ?? train.fromCode)}&dDay=${encodeURIComponent(String(train.dDay ?? 2))}`;

                                if (chip) {
                                  return (
                                    <Link
                                      key={cls}
                                      href={coachHref}
                                      title={`Open ${cls} in 3D`}
                                      className="inline-flex items-center gap-2 rounded-full bg-[#F6F5F0] py-1 pr-3 pl-1.5 text-xs shadow-[0_1px_3px_rgba(20,20,20,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] transition hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_6px_14px_-4px_rgba(20,20,20,0.12)]"
                                    >
                                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#141414] font-mono-rail text-[10px] font-bold text-white">
                                        {cls}
                                      </span>
                                      <span
                                        className={`font-mono-rail font-bold ${chip.statusType === "AVL"
                                          ? "text-emerald-700"
                                          : chip.statusType === "RAC" ||
                                            chip.status.includes("SPLIT") ||
                                            chip.status.includes("TRAFFIC") ||
                                            chip.status.includes("TEMP")
                                            ? "text-amber-700"
                                            : "text-rose-600"
                                          }`}
                                      >
                                        {chip.status}
                                      </span>
                                      {chip.fare !== undefined && (
                                        <span className="font-mono-rail text-[#555555]">
                                          · ₹{chip.fare}
                                        </span>
                                      )}
                                      {chip.statusType !== "AVL" &&
                                        (chip.reportedVacantCount ?? 0) > 0 && (
                                          <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                            {chip.reportedVacantCount} split
                                          </span>
                                        )}
                                      <ArrowRight className="h-3 w-3 text-[#737373]" />
                                    </Link>
                                  );
                                }

                                if (err) {
                                  return (
                                    <button
                                      key={cls}
                                      type="button"
                                      onClick={() => {
                                        setAvailError((prev) => {
                                          const next = { ...prev };
                                          delete next[key];
                                          return next;
                                        });
                                        fetchClassAvailability(train.trainNumber, cls, activeTrainQuota, train.trainSource, train.dDay);
                                      }}
                                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 py-1 pr-3 pl-1.5 text-xs text-rose-700 transition hover:bg-rose-100"
                                      title={err}
                                    >
                                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 font-mono-rail text-[10px] font-bold text-white">
                                        {cls}
                                      </span>
                                      <span className="font-semibold">Retry</span>
                                    </button>
                                  );
                                }

                                return (
                                  <button
                                    key={cls}
                                    type="button"
                                    disabled={isFetching}
                                    onClick={() =>
                                      fetchClassAvailability(train.trainNumber, cls, activeTrainQuota, train.trainSource, train.dDay)
                                    }
                                    title={`Check ${cls} availability first`}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F5F0] py-1 pr-3 pl-1.5 text-xs font-medium text-[#141414] shadow-[0_1px_3px_rgba(20,20,20,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] transition hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_6px_14px_-4px_rgba(20,20,20,0.12)] disabled:opacity-60"
                                  >
                                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#141414] font-mono-rail text-[10px] font-bold text-white">
                                      {cls}
                                    </span>
                                    {isFetching ? (
                                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#555555]">
                                        <RailSignalSpinner size="xs" />
                                        Checking
                                      </span>
                                    ) : (
                                      <span className="text-[11px] font-semibold text-[#555555]">
                                        Check
                                      </span>
                                    )}
                                  </button>
                                );
                              })
                            )}
                            {excludedClasses.length > 0 && quotaClassesList.length > 0 && (
                              <span className="text-[11px] text-[#8E8D89]">
                                Not in {activeTrainQuota}: {excludedClasses.join(", ")}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
