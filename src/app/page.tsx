"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  TrainFront,
  TicketCheck,
  Activity,
  ArrowRight,
  Layers,
} from "lucide-react";
import { ChaloRailLogo } from "@/components/brand/ChaloRailLogo";
import { RailSignalSpinner } from "@/components/common/RailLoader";
import { TrainAutocompleteInput } from "@/components/search/TrainAutocompleteInput";
import { TrainSearchWidget } from "@/components/search/TrainSearchWidget";
import {
  markFlightTargetMounted,
  startSectionFlight,
  useSearchFlight,
  type FlightKind,
  type FlightMeta,
} from "@/lib/searchTransition";
import type { CoachCompositionItem, QuotaCode } from "@/types/railway";

type QuickTab = FlightKind;

export default function HomePage() {
  const router = useRouter();
  const flight = useSearchFlight();
  const [activeTab, setActiveTab] = useState<QuickTab>(() =>
    flight?.direction === "reverse" ? flight.meta.kind : "SEARCH"
  );

  const [coachTrainInput, setCoachTrainInput] = useState("");
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);

  const [pnrInput, setPnrInput] = useState("");
  const [pnrError, setPnrError] = useState<string | null>(null);

  const [trainInput, setTrainInput] = useState("");
  const [trainError, setTrainError] = useState<string | null>(null);
  const [isTransitioningSearch, setIsTransitioningSearch] = useState(false);
  const [suppressDockIntro, setSuppressDockIntro] = useState(
    () => flight?.direction === "reverse"
  );

  const dockRef = useRef<HTMLDivElement>(null);
  const searchRowRef = useRef<HTMLDivElement>(null);
  const brandParallaxRef = useRef<HTMLDivElement>(null);
  const trainParallaxRef = useRef<HTMLDivElement>(null);
  const navTimerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (
      flight?.direction === "reverse" &&
      flight.phase === "flying" &&
      !flight.targetMounted
    ) {
      markFlightTargetMounted(
        "reverse",
        flight.meta.kind,
        searchRowRef.current ?? dockRef.current,
        searchRowRef.current ? 24 : 0
      );
    }
  }, [flight?.direction, flight?.meta.kind, flight?.phase, flight?.targetMounted]);

  useEffect(() => {
    const prefetchTimer = window.setTimeout(() => {
      router.prefetch("/trains");
      router.prefetch("/running-status");
    }, 400);
    return () => window.clearTimeout(prefetchTimer);
  }, [router]);

  useEffect(() => {
    const handlePopReset = () => {
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
        navTimerRef.current = null;
      }
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
      setIsTransitioningSearch(false);
      setCoachLoading(false);
    };
    window.addEventListener("popstate", handlePopReset);
    return () => window.removeEventListener("popstate", handlePopReset);
  }, []);

  useEffect(() => {
    if (flight?.direction === "reverse") {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
      const reverseKind = flight.meta.kind;
      const id = window.setTimeout(() => {
        setActiveTab(reverseKind);
        setIsTransitioningSearch(false);
        setSuppressDockIntro(true);
        setCoachLoading(false);
      }, 0);
      return () => window.clearTimeout(id);
    }
  }, [flight?.direction, flight?.meta.kind]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let targetScroll = window.scrollY;
    let curX = 0;
    let curY = 0;
    let curScroll = targetScroll;
    let rafId: number | null = null;

    const tick = () => {
      curX += (targetX - curX) * 0.085;
      curY += (targetY - curY) * 0.085;
      curScroll += (targetScroll - curScroll) * 0.1;

      if (brandParallaxRef.current) {
        brandParallaxRef.current.style.transform = `translate3d(${(curX * -12).toFixed(2)}px, ${(
          curY * -6 -
          curScroll * 0.09
        ).toFixed(2)}px, 0)`;
      }
      if (trainParallaxRef.current) {
        trainParallaxRef.current.style.transform = `translate3d(${(curX * 16).toFixed(2)}px, ${(
          curY * 8 +
          curScroll * 0.04
        ).toFixed(2)}px, 0)`;
      }

      if (
        Math.abs(targetX - curX) > 0.002 ||
        Math.abs(targetY - curY) > 0.002 ||
        Math.abs(targetScroll - curScroll) > 0.2
      ) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const scheduleTick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
      scheduleTick();
    };

    const handlePointerLeave = () => {
      targetX = 0;
      targetY = 0;
      scheduleTick();
    };

    const handleScroll = () => {
      targetScroll = window.scrollY;
      scheduleTick();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (navTimerRef.current !== null) window.clearTimeout(navTimerRef.current);
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  const launchSectionTransition = (targetUrl: string, meta: FlightMeta) => {
    router.prefetch(targetUrl);
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      router.push(targetUrl);
      return;
    }

    setIsTransitioningSearch(true);
    setSuppressDockIntro(true);
    if (navTimerRef.current !== null) {
      window.clearTimeout(navTimerRef.current);
    }
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    navTimerRef.current = window.setTimeout(() => {
      navTimerRef.current = null;
      startSectionFlight({
        el: searchRowRef.current ?? dockRef.current,
        insetPadding: searchRowRef.current ? 24 : 0,
        meta,
      });
      router.push(targetUrl);
      // Long safety reset only in case navigation is aborted without leaving `/`.
      resetTimerRef.current = window.setTimeout(() => {
        resetTimerRef.current = null;
        setIsTransitioningSearch(false);
        setCoachLoading(false);
      }, 5000);
    }, 200);
  };

  const handleSearchNavigate = (
    targetUrl: string,
    meta: {
      fromCode: string;
      fromName: string;
      toCode: string;
      toName: string;
      date: string;
      quota: QuotaCode;
    }
  ) => {
    launchSectionTransition(targetUrl, {
      kind: "SEARCH",
      ...meta,
    });
  };

  const openCoach3D = async (rawTrainNo: string) => {
    const cleaned = rawTrainNo.trim();
    if (!/^\d{4,5}$/.test(cleaned)) {
      setCoachError("Enter a valid 4 or 5-digit Indian Railways train number.");
      return;
    }

    setCoachError(null);
    setCoachLoading(true);
    try {
      const res = await fetch(
        `/api/trains/${encodeURIComponent(cleaned)}/composition`
      );
      const json = await res.json();
      if (!json.ok) {
        setCoachError(json.message || "Could not load coach position.");
        setCoachLoading(false);
        return;
      }
      const coaches: CoachCompositionItem[] = json.data?.coaches ?? [];
      const firstReservable =
        coaches.find((c) => c.isReservable) ?? coaches[0];
      const coachId = firstReservable?.coachId || "B1";
      const cls = firstReservable?.classCode || "3A";
      const targetUrl = `/book/${encodeURIComponent(
        cleaned
      )}/${encodeURIComponent(coachId)}?class=${encodeURIComponent(cls)}`;
      launchSectionTransition(targetUrl, {
        kind: "COACH_3D",
        trainNumber: cleaned,
        trainName: json.data?.trainName,
        coachId,
      });
    } catch {
      setCoachError("Network error fetching train coach position.");
      setCoachLoading(false);
    }
  };

  const handleCoachPositionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await openCoach3D(coachTrainInput);
  };

  const handlePnrSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pnrInput.trim();
    if (!/^\d{10}$/.test(cleaned)) {
      setPnrError("Enter a valid 10-digit Indian Railways PNR number.");
      return;
    }
    setPnrError(null);
    launchSectionTransition(`/pnr/${cleaned}`, {
      kind: "PNR",
      pnr: cleaned,
    });
  };

  const handleRunningSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trainInput.trim();
    if (!/^\d{4,5}$/.test(cleaned)) {
      setTrainError("Enter a valid 4 or 5-digit train number.");
      return;
    }
    setTrainError(null);
    launchSectionTransition(
      `/running-status?trainNo=${encodeURIComponent(cleaned)}`,
      {
        kind: "RUNNING",
        trainNumber: cleaned,
      }
    );
  };

  return (
    <div className="relative flex-1 flex flex-col justify-between overflow-x-clip text-[#141414]">
      {/* Editorial Hero Section: Headline + Train in One Row */}
      <section className="relative z-20 overflow-x-clip pt-2 pb-3 sm:pt-3 sm:pb-4">
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-8 space-y-2 lg:space-y-2">
          {/* Row 1: Editorial Copy (Left) + Rajdhani Train (Right) */}
          <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12 lg:gap-6">
            {/* Left Column: Editorial Headline */}
            <div
              className={`lg:col-span-5 space-y-3.5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isTransitioningSearch
                  ? "opacity-0 -translate-y-5"
                  : "opacity-100 translate-y-0"
              }`}
            >
              <div
                style={{ animationDelay: "40ms" }}
                className="animate-hero-up inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/90 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#555555] shadow-2xs"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                3D Rail Studio · Live IRCTC Telemetry
              </div>

              <h1
                style={{ animationDelay: "100ms" }}
                className="animate-hero-up font-editorial text-[44px] leading-[1.01] tracking-[-0.025em] text-[#141414] sm:text-[54px] xl:text-[62px]"
              >
                See every coach
                <br />
                <span className="italic">before you board.</span>
              </h1>

              <p
                style={{ animationDelay: "170ms" }}
                className="animate-hero-up max-w-md text-sm leading-relaxed text-[#666666] sm:text-[15px]"
              >
                ChaloRail helps you inspect real train formations, explore 3D
                berth interiors, and verify live IRCTC vacancies — all in one
                calm space.
              </p>
            </div>

            {/* Right Column: Large Full-Bleed Rajdhani WAP-7 Touching Right Edge */}
            <div
              className={`lg:col-span-7 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isTransitioningSearch
                  ? "opacity-0 translate-x-10 -translate-y-2"
                  : "opacity-100 translate-x-0 translate-y-0"
              }`}
            >
              <div className="relative w-[calc(100%+1rem)] sm:w-[calc(100%+1.5rem)] lg:w-[calc(100%+(100vw-min(100vw,1320px))/2+2rem)] pt-1 pb-0">
                {/* Subtle Hairline Orbit Arc */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 920 360"
                  fill="none"
                  className="pointer-events-none hidden lg:block absolute inset-0 h-full w-full opacity-55"
                >
                  <path
                    d="M20 275 C 240 165, 640 165, 890 250"
                    stroke="rgba(20,20,20,0.08)"
                    strokeWidth="1"
                  />
                  <path
                    d="M90 75 C 330 205, 560 205, 820 65"
                    stroke="rgba(20,20,20,0.05)"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                </svg>

                {/* Background Subtle Depth Wordmark */}
                <div
                  ref={brandParallaxRef}
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute inset-x-0 top-[14%] z-0 flex justify-end pr-6 sm:pr-10 lg:pr-16 will-change-transform"
                >
                  <div
                    style={{ animationDelay: "90ms" }}
                    className="animate-hero-brand font-display font-black uppercase tracking-tighter leading-[0.84] text-[clamp(4rem,8.4vw,8rem)] whitespace-nowrap text-[#141414]/[0.05]"
                  >
                    CHALORAIL
                  </div>
                </div>

                {/* Train Cutout Centerpiece — Expanded to Touch Right Edge & Smoothly Blended */}
                <div
                  ref={trainParallaxRef}
                  className="relative z-10 w-full will-change-transform"
                >
                  <div
                    style={{
                      WebkitMaskImage:
                        "linear-gradient(to right, #000 0%, #000 72%, rgba(0,0,0,0.92) 77%, rgba(0,0,0,0.74) 82%, rgba(0,0,0,0.48) 87%, rgba(0,0,0,0.22) 92%, rgba(0,0,0,0.06) 96%, transparent 99%)",
                      maskImage:
                        "linear-gradient(to right, #000 0%, #000 72%, rgba(0,0,0,0.92) 77%, rgba(0,0,0,0.74) 82%, rgba(0,0,0,0.48) 87%, rgba(0,0,0,0.22) 92%, rgba(0,0,0,0.06) 96%, transparent 99%)",
                    }}
                    className="animate-hero-train"
                  >
                    <Image
                      src="/images/rajdhani-wap7-cutout.png"
                      alt="3D Indian Railways Rajdhani Express train hauled by WAP-7 locomotive"
                      width={1312}
                      height={614}
                      priority
                      unoptimized
                      decoding="sync"
                      className="h-auto w-full object-contain object-right"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Search & 3D Workspace Dock */}
          <div
            className={`relative z-20 lg:mt-6 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
              flight?.phase === "flying"
                ? "opacity-0"
                : "opacity-100"
            } ${
              isTransitioningSearch
                ? "-translate-y-7"
                : "translate-y-0"
            }`}
          >
            <div
              ref={dockRef}
              style={{ animationDelay: suppressDockIntro ? undefined : "300ms" }}
              className={`${
                suppressDockIntro ? "" : "animate-hero-up"
              } rounded-[32px] card-3d-shell p-1.5`}
            >
            <div className="rounded-[26px] card-3d-inner p-4 sm:p-5 space-y-3.5">
              <div
                className={`flex flex-wrap items-center justify-between gap-2.5 border-b border-black/[0.06] pb-3 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isTransitioningSearch ? "opacity-0 -translate-y-2" : "opacity-100 translate-y-0"
                }`}
              >
                <div
                  role="tablist"
                  aria-label="ChaloRail tools"
                  className="flex flex-wrap gap-1.5 rounded-full bg-[#F6F5F0] p-1"
                >
                  {(
                    [
                    { id: "SEARCH", label: "Search Trains", icon: TrainFront },
                    { id: "COACH_3D", label: "3D Coach Position", icon: Layers },
                    { id: "PNR", label: "PNR 3D Walkthrough", icon: TicketCheck },
                    { id: "RUNNING", label: "Live Running Status", icon: Activity },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${active
                          ? "bg-[#141414] text-white shadow-xs"
                          : "text-[#666666] hover:text-[#141414]"
                          }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>


              </div>

              <div key={activeTab} ref={searchRowRef} className="animate-hero-tab">
                {activeTab === "SEARCH" && (
                  <TrainSearchWidget
                    tone="light"
                    layout="inline"
                    onSearchNavigate={handleSearchNavigate}
                  />
                )}
                {activeTab === "COACH_3D" && (
                  <form onSubmit={handleCoachPositionSubmit} className="space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                      <TrainAutocompleteInput
                        id="coach-train-input"
                        label="Enter Train Number or Name for 2D & Full Train 3D Coach Position"
                        value={coachTrainInput}
                        onChange={setCoachTrainInput}
                        onSelectTrain={() => setCoachError(null)}
                        placeholder="e.g. 12951 (Mumbai Rajdhani) or 16526 (Kanniyakumari Express)"
                      />
                      <button
                        type="submit"
                        disabled={coachLoading}
                        className="inline-flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#141414] px-6 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(0,0,0,0.35)] transition hover:bg-[#2A2A2A] active:scale-[0.98] disabled:opacity-70"
                      >
                        {coachLoading ? (
                          <>
                            <RailSignalSpinner tone="light" size="sm" />
                            Loading Rake...
                          </>
                        ) : (
                          <>
                            Open Full Train 3D
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </div>
                    {coachError && (
                      <p className="text-xs font-medium text-rose-600">
                        {coachError}
                      </p>
                    )}
                  </form>
                )}



                {activeTab === "PNR" && (
                  <form onSubmit={handlePnrSubmit} className="space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                      <div className="flex-1">
                        <label
                          htmlFor="pnr-input"
                          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#737373]"
                        >
                          Enter 10-Digit PNR Number for First-Person 3D Berth Inspection
                        </label>
                        <input
                          id="pnr-input"
                          type="text"
                          inputMode="numeric"
                          maxLength={10}
                          value={pnrInput}
                          onChange={(e) =>
                            setPnrInput(e.target.value.replace(/\D/g, ""))
                          }
                          placeholder="e.g. 2415689012"
                          className="w-full rounded-xl border border-black/[0.08] bg-[#F6F5F0] px-4 py-3 font-mono-rail text-sm tracking-widest text-[#141414] placeholder:text-[#8E8D89] focus:border-[#141414] focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/5"
                        />
                      </div>
                      <button
                        type="submit"
                        className="inline-flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#141414] px-6 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(0,0,0,0.35)] transition hover:bg-[#2A2A2A] active:scale-[0.98]"
                      >
                        Inspect Berth in 3D
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                    {pnrError && (
                      <p className="text-xs font-medium text-rose-600">{pnrError}</p>
                    )}
                  </form>
                )}

                {activeTab === "RUNNING" && (
                  <form onSubmit={handleRunningSubmit} className="space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                      <TrainAutocompleteInput
                        id="running-train-input"
                        label="Enter Train Number or Name for Live Running Status & Expected Platforms"
                        value={trainInput}
                        onChange={setTrainInput}
                        onSelectTrain={() => setTrainError(null)}
                        placeholder="e.g. 16526 or train name"
                      />
                      <button
                        type="submit"
                        className="inline-flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#141414] px-6 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(0,0,0,0.35)] transition hover:bg-[#2A2A2A] active:scale-[0.98]"
                      >
                        Track Live Status
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                    {trainError && (
                      <p className="text-xs font-medium text-rose-600">
                        {trainError}
                      </p>
                    )}
                  </form>
                )}
              </div>
            </div>
          </div>
          </div>
        </div>
      </section>

      {/* Editorial Footer */}
      <div
        className={`relative z-10 mt-6 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isTransitioningSearch
            ? "pointer-events-none opacity-0 translate-y-4"
            : "opacity-100 translate-y-0"
        }`}
      >
        <footer
          style={{ animationDelay: "400ms" }}
          className="animate-hero-up border-t border-black/[0.06] bg-[#FAF9F6]/90 backdrop-blur-md"
        >
        <div className="mx-auto w-full max-w-[1320px] px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <ChaloRailLogo size={26} showWordmark tone="light" />
              <p className="text-xs text-[#666666]">
                Indian Railways 2D &amp; 3D Coach Position, Berth Walkthrough &amp; Chart Vacancy Explorer
              </p>
            </div>

            <div className="inline-flex items-center gap-2 self-start md:self-auto rounded-full border border-black/[0.08] bg-white px-3.5 py-1.5 font-mono-rail text-[11px] font-medium text-[#666666] shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              RAILWISE · IRCTC CHART · RAILJOURNAL
            </div>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}
