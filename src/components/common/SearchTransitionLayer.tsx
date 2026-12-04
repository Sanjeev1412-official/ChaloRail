"use client";

import React, { useEffect, useLayoutEffect, useRef } from "react";
import { Activity, ArrowRight, Search, Share2, TicketCheck } from "lucide-react";
import { TrainSearchWidget } from "@/components/search/TrainSearchWidget";
import {
  endFlight,
  hasActiveDestinationSnapshot,
  markFlightArrived,
  triggerReverseFlightFromDestination,
  useSearchFlight,
  type FlightMeta,
  type SearchFlightState,
} from "@/lib/searchTransition";

function FlightCardContent({ meta }: { meta: FlightMeta }) {
  if (meta.kind === "SEARCH") {
    return (
      <TrainSearchWidget
        initialFrom={meta.fromCode}
        initialFromName={meta.fromName}
        initialTo={meta.toCode}
        initialToName={meta.toName}
        initialDate={meta.date}
        initialQuota={meta.quota}
        tone="light"
        layout="row"
      />
    );
  }

  if (meta.kind === "COACH_3D") {
    return (
      <div className="rounded-[32px] card-3d-shell p-1.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-[26px] card-3d-inner p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono-rail text-xs font-bold text-[#141414]">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {meta.trainNumber}
              </span>
              <span className="rounded-full border border-black/[0.08] bg-[#F6F5F0] px-2.5 py-0.5 font-mono-rail text-xs font-semibold text-[#141414]">
                Coach {meta.coachId}
              </span>
            </div>
            <h2 className="mt-0.5 font-heading text-lg font-extrabold tracking-tight text-[#141414]">
              {meta.trainName || `Train ${meta.trainNumber}`}
            </h2>
            <p className="mt-0.5 font-mono-rail text-xs text-[#737373]">
              {meta.subtitle || "2D & 3D Train Coach Position Explorer"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-[#F6F5F0] px-4 py-2 text-xs font-semibold text-[#141414]">
              <Share2 className="h-3.5 w-3.5" />
              Share 3D View
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (meta.kind === "PNR") {
    return (
      <div className="rounded-[28px] card-3d-shell p-1.5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[23px] card-3d-inner px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EDE9FE] text-[#5B21B6]">
              <TicketCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="font-editorial text-2xl leading-none tracking-tight text-[#141414]">
                PNR{" "}
                <span className="font-mono-rail text-xl font-bold not-italic text-[#141414]">
                  {meta.pnr}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#666666]">
                Live PNR Status, Coach Position &amp; 3D Berth Walkthrough
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-4 py-2 text-xs font-semibold text-white">
            Inspect Berth in 3D
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[32px] card-3d-shell p-1.5">
      <div className="rounded-[26px] card-3d-inner p-5 sm:p-6">
        <div className="flex items-center gap-3.5 mb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E0F2FE] text-[#075985]">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono-rail text-[10px] font-semibold uppercase tracking-[0.16em] text-[#737373]">
              Live Train Telemetry
            </div>
            <div className="font-editorial text-3xl leading-tight tracking-tight text-[#141414]">
              Live Train <span className="italic">Running Status</span>
            </div>
            <p className="text-xs text-[#666666]">
              Real-time current station, delay in minutes, and expected platform
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 rounded-xl border border-black/[0.08] bg-[#F6F5F0] px-4 py-3 font-mono-rail text-sm text-[#141414]">
            {meta.trainNumber || "Train Number"}
          </div>
          <div className="inline-flex items-center justify-center gap-2 rounded-full bg-[#141414] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(0,0,0,0.35)]">
            <Search className="h-4 w-4" />
            Track Train
          </div>
        </div>
      </div>
    </div>
  );
}

function ActiveSearchFlight({ flight }: { flight: SearchFlightState }) {
  const cardRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const { fromRect, targetRect, id } = flight;
    const dx =
      fromRect.left +
      fromRect.width / 2 -
      (targetRect.left + targetRect.width / 2);
    const dy = fromRect.top - targetRect.top;
    const sx = Math.max(
      0.8,
      Math.min(1.25, fromRect.width / Math.max(targetRect.width, 1))
    );
    const sy = Math.max(
      0.88,
      Math.min(1.15, fromRect.height / Math.max(targetRect.height, 1))
    );

    const anim = el.animate(
      [
        {
          transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
        },
        {
          transform: "translate3d(0, 0, 0) scale(1, 1)",
        },
      ],
      {
        duration: 540,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
      }
    );

    const arriveTimer = window.setTimeout(() => {
      markFlightArrived(id);
    }, 555);

    const failSafeTimer = window.setTimeout(() => {
      endFlight(id);
    }, 5000);

    return () => {
      anim.cancel();
      window.clearTimeout(arriveTimer);
      window.clearTimeout(failSafeTimer);
    };
    // Intentionally locked to flight.id so target updates don't restart mid-glide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flight.id]);

  useEffect(() => {
    if (flight.phase !== "landing") return;
    const id = flight.id;
    const finishTimer = window.setTimeout(() => {
      endFlight(id);
    }, 190);
    return () => window.clearTimeout(finishTimer);
  }, [flight.phase, flight.id]);

  const isLanding = flight.phase === "landing";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      <div
        ref={cardRef}
        style={{
          position: "fixed",
          left: `${flight.targetRect.left}px`,
          top: `${flight.targetRect.top}px`,
          width: `${flight.targetRect.width}px`,
          transformOrigin: "center top",
          opacity: isLanding ? 0 : 1,
          transition: "opacity 180ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="will-change-transform"
      >
        <FlightCardContent meta={flight.meta} />
      </div>
    </div>
  );
}

export function SearchTransitionLayer() {
  const flight = useSearchFlight();

  useEffect(() => {
    const handlePopState = () => {
      if (window.location.pathname !== "/") return;
      if (!hasActiveDestinationSnapshot()) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      triggerReverseFlightFromDestination();
    };

    window.addEventListener("popstate", handlePopState, true);
    return () => {
      window.removeEventListener("popstate", handlePopState, true);
    };
  }, []);

  if (!flight || flight.phase === "idle") {
    return null;
  }

  return <ActiveSearchFlight key={flight.id} flight={flight} />;
}
