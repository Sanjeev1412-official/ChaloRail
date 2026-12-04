"use client";

import React from "react";
import { useSearchFlight } from "@/lib/searchTransition";

/**
 * Compact 3-pulse transit signal indicator for buttons, autocomplete inputs, and inline chips.
 */
export function RailSignalSpinner({
  tone = "dark",
  size = "sm",
}: {
  tone?: "dark" | "light";
  size?: "xs" | "sm" | "md";
}) {
  const dotClass =
    size === "xs"
      ? "h-1 w-1"
      : size === "md"
        ? "h-1.5 w-1.5"
        : "h-1.5 w-1.5";
  const colorClass = tone === "light" ? "bg-white" : "bg-[#141414]";

  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center gap-[3px] shrink-0"
    >
      <span className={`rounded-full ${dotClass} ${colorClass} animate-rail-dot-1`} />
      <span className={`rounded-full ${dotClass} ${colorClass} animate-rail-dot-2`} />
      <span className={`rounded-full ${dotClass} ${colorClass} animate-rail-dot-3`} />
    </span>
  );
}

/**
 * Kinetic locomotive + LHB coach silhouette gliding along a scrolling sleeper track.
 */
export function RailTrackLoader({
  title = "Syncing Live Rail Telemetry",
  subtitle,
  compact = false,
}: {
  title?: string;
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? "py-4" : "py-8"
      }`}
    >
      {/* Masked Track Stage */}
      <div
        style={{
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, #000 16%, #000 84%, transparent 100%)",
          maskImage:
            "linear-gradient(to right, transparent 0%, #000 16%, #000 84%, transparent 100%)",
        }}
        className={`relative overflow-hidden ${
          compact ? "w-56 h-12" : "w-72 sm:w-80 h-14"
        }`}
      >
        {/* Subtle Horizon / Track Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 bottom-3 h-4 rounded-full bg-[#141414]/[0.05] blur-md"
        />

        {/* Moving Express Rake (2 LHB Coaches + WAP-7 Locomotive heading right) */}
        <div className="animate-rail-rake absolute bottom-[10px] left-0 flex items-end gap-[3px]">
          {/* Trailing Coach 2 */}
          <svg
            width="42"
            height="17"
            viewBox="0 0 42 17"
            fill="none"
            className="shrink-0"
          >
            <rect x="0.5" y="2" width="41" height="12" rx="2.5" fill="#2A2A2A" />
            <rect x="3" y="5" width="6" height="3.2" rx="0.8" fill="#FAF9F6" opacity="0.85" />
            <rect x="11" y="5" width="6" height="3.2" rx="0.8" fill="#FAF9F6" opacity="0.85" />
            <rect x="19" y="5" width="6" height="3.2" rx="0.8" fill="#FAF9F6" opacity="0.85" />
            <rect x="27" y="5" width="6" height="3.2" rx="0.8" fill="#FAF9F6" opacity="0.85" />
            <rect x="35" y="5" width="4" height="3.2" rx="0.8" fill="#FAF9F6" opacity="0.7" />
            <rect x="1" y="10.8" width="40" height="1.2" fill="#E11D48" opacity="0.85" />
            <circle cx="8" cy="15.2" r="1.6" fill="#141414" />
            <circle cx="13" cy="15.2" r="1.6" fill="#141414" />
            <circle cx="29" cy="15.2" r="1.6" fill="#141414" />
            <circle cx="34" cy="15.2" r="1.6" fill="#141414" />
          </svg>

          {/* Coach 1 */}
          <svg
            width="42"
            height="17"
            viewBox="0 0 42 17"
            fill="none"
            className="shrink-0"
          >
            <rect x="0.5" y="2" width="41" height="12" rx="2.5" fill="#1F1F1F" />
            <rect x="3" y="5" width="6" height="3.2" rx="0.8" fill="#FAF9F6" opacity="0.9" />
            <rect x="11" y="5" width="6" height="3.2" rx="0.8" fill="#FAF9F6" opacity="0.9" />
            <rect x="19" y="5" width="6" height="3.2" rx="0.8" fill="#FAF9F6" opacity="0.9" />
            <rect x="27" y="5" width="6" height="3.2" rx="0.8" fill="#FAF9F6" opacity="0.9" />
            <rect x="35" y="5" width="4" height="3.2" rx="0.8" fill="#FAF9F6" opacity="0.75" />
            <rect x="1" y="10.8" width="40" height="1.2" fill="#E11D48" opacity="0.9" />
            <circle cx="8" cy="15.2" r="1.6" fill="#141414" />
            <circle cx="13" cy="15.2" r="1.6" fill="#141414" />
            <circle cx="29" cy="15.2" r="1.6" fill="#141414" />
            <circle cx="34" cy="15.2" r="1.6" fill="#141414" />
          </svg>

          {/* Leading Aerodynamic Locomotive + Headlight Beam */}
          <div className="relative flex items-end">
            <svg
              width="48"
              height="20"
              viewBox="0 0 48 20"
              fill="none"
              className="shrink-0"
            >
              {/* Raised Pantograph */}
              <path
                d="M11 4L15 1.2L20 4M13 1.2H17"
                stroke="#555555"
                strokeWidth="1.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Loco Shell */}
              <path
                d="M1 7.5C1 5.8 2.3 4.5 4 4.5H36.5C39.2 4.5 41.6 5.9 43 8.2L46.3 13.5C46.9 14.5 46.2 16.5 44.8 16.5H2.5C1.7 16.5 1 15.8 1 15V7.5Z"
                fill="#141414"
              />
              {/* Cab Windshield */}
              <path
                d="M34 6.5H39.2L42.5 11H34V6.5Z"
                fill="#FAF9F6"
                opacity="0.92"
              />
              {/* Accent Livery Stripe */}
              <rect x="2" y="12.5" width="42" height="1.5" rx="0.75" fill="#F59E0B" />
              {/* Headlight */}
              <circle cx="44.8" cy="14" r="1.3" fill="#FEF3C7" />
              {/* Bogies */}
              <circle cx="8.5" cy="18.2" r="1.7" fill="#141414" />
              <circle cx="14" cy="18.2" r="1.7" fill="#141414" />
              <circle cx="31" cy="18.2" r="1.7" fill="#141414" />
              <circle cx="36.5" cy="18.2" r="1.7" fill="#141414" />
            </svg>
            {/* Subtle Forward Headlight Beam */}
            <div
              aria-hidden="true"
              style={{
                background:
                  "linear-gradient(90deg, rgba(251,191,36,0.34) 0%, rgba(251,191,36,0.06) 65%, transparent 100%)",
                clipPath: "polygon(0 38%, 100% 0%, 100% 100%, 0 62%)",
              }}
              className="mb-[2px] -ml-1 h-4 w-11 shrink-0"
            />
          </div>
        </div>

        {/* Continuous Steel Rail + Scrolling Ties */}
        <div className="absolute inset-x-0 bottom-[7px] h-[1.5px] bg-[#141414]/25" />
        <div className="animate-rail-sleepers absolute inset-x-0 bottom-[3px] h-[3px]" />
      </div>

      {/* Typography */}
      <div className="mt-2.5 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
        <p className="font-heading text-sm font-bold tracking-tight text-[#141414]">
          {title}
        </p>
      </div>
      {subtitle && (
        <p className="mt-1 text-xs text-[#666666]">{subtitle}</p>
      )}
    </div>
  );
}

/**
 * Full-card 3D elevated loader matching ChaloRail's card-3d-shell aesthetic.
 */
export function RailCardLoader({
  title,
  subtitle,
  className = "",
  innerClassName = "py-14",
}: {
  title: string;
  subtitle?: string;
  className?: string;
  innerClassName?: string;
}) {
  return (
    <div className={`rounded-[32px] card-3d-shell p-1.5 ${className}`}>
      <div
        className={`flex flex-col items-center justify-center rounded-[26px] card-3d-inner px-6 ${innerClassName}`}
      >
        <RailTrackLoader title={title} subtitle={subtitle} />
      </div>
    </div>
  );
}

/**
 * Sleek 3D Studio viewport placeholder while WebGL Three.js scene hydrates.
 */
export function Rail3DStageLoader() {
  return (
    <div className="relative flex h-[460px] w-full flex-col items-center justify-center overflow-hidden rounded-[26px] card-3d-inner bg-[radial-gradient(circle_at_50%_40%,#FFFFFF_0%,#F6F4EE_100%)] px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(20,20,20,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,20,20,0.04) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />
      <div className="relative z-10">
        <RailTrackLoader
          title="Preparing 3D Coach Studio"
          subtitle="Loading berth geometry, deck lighting & camera rig..."
        />
      </div>
    </div>
  );
}

/**
 * Train search results skeleton stack with kinetic track header.
 */
export function TrainResultsSkeleton({
  from,
  to,
}: {
  from: string;
  to: string;
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-[28px] card-3d-shell p-1.5">
        <div className="rounded-[23px] card-3d-inner px-4 py-2">
          <RailTrackLoader
            compact
            title={`Searching trains ${from} → ${to}`}
            subtitle="Fetching live Indian Railways schedules & coach layouts..."
          />
        </div>
      </div>

      {[0, 1, 2].map((idx) => (
        <div
          key={idx}
          style={{ opacity: 1 - idx * 0.16 }}
          className="rounded-[28px] card-3d-shell p-1.5"
        >
          <div className="rounded-[23px] card-3d-inner p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2.5 flex-1">
                <div className="flex items-center gap-2">
                  <div className="rail-skeleton h-5 w-16 rounded-full" />
                  <div className="rail-skeleton h-5 w-20 rounded-full" />
                </div>
                <div className="rail-skeleton h-6 w-56 max-w-full rounded-lg" />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-[18px] card-3d-well px-3.5 py-2.5 sm:w-80">
                <div className="rail-skeleton h-5 w-20 rounded-md" />
                <div className="rail-skeleton h-4 w-14 rounded-md" />
                <div className="rail-skeleton h-5 w-20 rounded-md" />
                <div className="rail-skeleton h-8 w-24 rounded-full" />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-black/[0.05] pt-3">
              {[0, 1, 2, 3].map((chip) => (
                <div key={chip} className="rail-skeleton h-8 w-24 rounded-full" />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Suspense fallback wrapper that stays invisible during active shared-element flight
 * so no intermediate loading card flashes behind the gliding card.
 */
export function TransitionCardFallback({
  title,
  subtitle,
  maxWidthClass = "max-w-[1320px]",
}: {
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
}) {
  const flight = useSearchFlight();
  if (flight && flight.phase !== "idle") {
    return null;
  }
  return (
    <div className={`mx-auto w-full ${maxWidthClass} px-4 py-8 sm:px-6 lg:px-8`}>
      <RailCardLoader title={title} subtitle={subtitle} innerClassName="py-20" />
    </div>
  );
}
