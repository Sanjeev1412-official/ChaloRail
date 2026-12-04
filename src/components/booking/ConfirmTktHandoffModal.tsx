"use client";

import React, { useMemo } from "react";
import {
  X,
  ExternalLink,
  Info,
  TrainFront,
  ShieldCheck,
} from "lucide-react";
import type { SeatBlueprint } from "@/lib/coachSchemas";
import type {
  CoachAvailabilityResponse,
  QuotaCode,
  TravelerProfile,
} from "@/types/railway";
import {
  BERTH_TYPE_LABELS,
  buildConfirmTktUrl,
  deriveBookingCondition,
  IRCTC_FALLBACK_URL,
} from "@/lib/confirmtkt";

interface ConfirmTktHandoffModalProps {
  open: boolean;
  onClose: () => void;
  trainNumber: string;
  trainName: string;
  fromCode: string;
  toCode: string;
  date: string;
  classCode: string;
  quota: QuotaCode;
  coachId: string;
  selectedBlueprints: SeatBlueprint[];
  profile: TravelerProfile;
  availability: CoachAvailabilityResponse | null;
  vacantSeats: number[];
}

interface SeatStatusInfo {
  label: string;
  detail: string;
  badgeClass: string;
  rowClass: string;
}

function resolveSelectedSeatStatus(params: {
  seatNumber: number;
  coachId: string;
  fromCode: string;
  toCode: string;
  availability: CoachAvailabilityResponse | null;
  vacantSeats: number[];
}): SeatStatusInfo {
  const { seatNumber, coachId, fromCode, toCode, availability, vacantSeats } = params;

  if (!availability) {
    return {
      label: "Not Checked",
      detail: "Click Check Vacant Berths in the workspace to verify chart status.",
      badgeClass: "bg-[#F6F5F0] text-[#555555] ring-1 ring-black/[0.08]",
      rowClass: "border-black/[0.07] bg-white",
    };
  }

  if (!availability.chartPrepared) {
    return {
      label: "Pre-Chart",
      detail: `Chart not prepared yet · Status: ${availability.statusText}`,
      badgeClass: "bg-sky-100 text-sky-800",
      rowClass: "border-sky-200/70 bg-sky-50/40",
    };
  }

  if (vacantSeats.includes(seatNumber)) {
    return {
      label: "Vacant",
      detail: `Coach ${coachId} · Available full journey (${fromCode} → ${toCode})`,
      badgeClass: "bg-emerald-100 text-emerald-800",
      rowClass: "border-emerald-200/80 bg-emerald-50/45",
    };
  }

  const splitSeats = availability.splitVacantSeats ?? [];
  if (splitSeats.includes(seatNumber)) {
    const seg = (availability.vacantBerthDetails ?? []).find(
      (d) =>
        d.berthNumber === seatNumber &&
        (!d.coachId || d.coachId.toUpperCase() === coachId.toUpperCase())
    );
    return {
      label: "Split-Leg Vacant",
      detail: seg
        ? `Coach ${coachId} · Free only for ${seg.from} → ${seg.to}`
        : `Coach ${coachId} · Partially vacant along route`,
      badgeClass: "bg-amber-100 text-amber-800",
      rowClass: "border-amber-200/80 bg-amber-50/45",
    };
  }

  return {
    label: "Occupied",
    detail: `Coach ${coachId} · Booked on prepared chart (${fromCode} → ${toCode})`,
    badgeClass: "bg-rose-100 text-rose-800",
    rowClass: "border-rose-200/80 bg-rose-50/40",
  };
}

export function ConfirmTktHandoffModal({
  open,
  onClose,
  trainNumber,
  trainName,
  fromCode,
  toCode,
  date,
  classCode,
  quota,
  coachId,
  selectedBlueprints,
  profile,
  availability,
  vacantSeats,
}: ConfirmTktHandoffModalProps) {
  const confirmTktUrl = useMemo(
    () => buildConfirmTktUrl(fromCode, toCode, date),
    [fromCode, toCode, date]
  );

  const bookingCondition = useMemo(
    () => deriveBookingCondition(selectedBlueprints, profile),
    [selectedBlueprints, profile]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="handoff-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-[26px] border border-black/[0.08] bg-white p-6 shadow-[0_30px_80px_-24px_rgba(0,0,0,0.28)]">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-1.5 text-[#737373] transition hover:bg-[#F6F5F0] hover:text-[#141414]"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ECFCCB] text-[#3F6212]">
            <TrainFront className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="handoff-modal-title"
              className="font-editorial text-2xl leading-tight text-[#141414]"
            >
              Continue to <span className="italic">booking</span>
            </h2>
            <p className="text-xs text-[#666666]">
              Open a booking provider. Final coach &amp; berth are allotted automatically during booking.
            </p>
          </div>
        </div>

        {/* Summary Card */}
        <div className="mt-5 space-y-3 rounded-2xl border border-black/[0.07] bg-[#FAF9F6] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-3">
            <div>
              <div className="font-mono-rail text-sm font-bold text-[#141414]">
                {trainNumber}{" "}
                <span className="font-sans font-semibold text-[#444444]">
                  {trainName}
                </span>
              </div>
              <div className="mt-0.5 font-mono-rail text-xs text-[#737373]">
                {fromCode} → {toCode} • {date} • Class {classCode} ({quota})
              </div>
            </div>
          </div>

          {selectedBlueprints.length > 0 ? (
            <div className="space-y-2.5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#737373]">
                Inspected Seat Status
              </div>
              <div className="space-y-2">
                {selectedBlueprints.map((seat) => {
                  const statusInfo = resolveSelectedSeatStatus({
                    seatNumber: seat.seatNumber,
                    coachId,
                    fromCode,
                    toCode,
                    availability,
                    vacantSeats,
                  });
                  return (
                    <div
                      key={seat.seatNumber}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${statusInfo.rowClass}`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-rail text-sm font-bold text-[#141414]">
                            #{seat.seatNumber}
                          </span>
                          <span className="text-xs font-medium text-[#555555]">
                            {BERTH_TYPE_LABELS[seat.berthType] ?? seat.berthType}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#666666]">
                          {statusInfo.detail}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 font-mono-rail text-[11px] font-bold ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Booking berth preference tip
                </div>
                <div className="mt-0.5 text-xs font-medium text-emerald-900">
                  {bookingCondition}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-black/[0.07] bg-white px-3.5 py-3 text-xs text-[#666666]">
              {availability ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>Current live status for Class {classCode} ({quota}):</span>
                  <span className="font-mono-rail font-bold text-[#141414]">
                    {availability.statusText}
                  </span>
                </div>
              ) : (
                "No specific berth inspected. Continue to book your preferred class and berth preference."
              )}
            </div>
          )}
        </div>

        {/* Honest IRCTC Berth Assignment Note */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            You cannot choose an exact coach or seat number during booking; IRCTC
            controls live availability and final allotment. Seat status shown
            above is for reference only.
          </p>
        </div>

        {/* Actions */}
        <div className="mt-5 space-y-2.5">
          <a
            href={confirmTktUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#141414] px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(0,0,0,0.35)] transition hover:bg-[#2A2A2A]"
          >
            Continue to ConfirmTkt →
            <ExternalLink className="h-4 w-4" />
          </a>

          <a
            href={IRCTC_FALLBACK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-1.5 rounded-full border border-black/[0.09] bg-[#FAF9F6] px-4 py-2.5 text-xs font-semibold text-[#141414] transition hover:bg-[#141414] hover:text-white"
          >
            Book on IRCTC
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
