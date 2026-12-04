"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Search, Shield } from "lucide-react";
import { StationAutocomplete } from "./StationAutocomplete";
import { ModernSelect } from "@/components/common/ModernSelect";
import { ModernDatePicker } from "@/components/common/ModernDatePicker";
import type { QuotaCode, StationResult } from "@/types/railway";

const QUOTAS: Array<{ code: QuotaCode; label: string }> = [
  { code: "GN", label: "General (GN)" },
  { code: "TQ", label: "Tatkal (TQ)" },
  { code: "PT", label: "Premium Tatkal (PT)" },
  { code: "LD", label: "Ladies quota (LD)" },
  { code: "SS", label: "Senior citizen quota (SS)" },
];

function getIstDateOffset(days: number): string {
  const now = new Date();
  const target = new Date(now.getTime() + days * 86400000);
  return target.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

export function TrainSearchWidget({
  initialFrom = "",
  initialFromName = "",
  initialTo = "",
  initialToName = "",
  initialDate = "",
  initialQuota = "GN",
  tone = "light",
  layout = "row",
  onSearchNavigate,
}: {
  initialFrom?: string;
  initialFromName?: string;
  initialTo?: string;
  initialToName?: string;
  initialDate?: string;
  initialQuota?: QuotaCode;
  tone?: "dark" | "light";
  layout?: "row" | "compact" | "inline";
  onSearchNavigate?: (
    targetUrl: string,
    meta: {
      fromCode: string;
      fromName: string;
      toCode: string;
      toName: string;
      date: string;
      quota: QuotaCode;
    }
  ) => void;
}) {
  const router = useRouter();
  const [minDate, setMinDate] = useState("");
  const [maxDate, setMaxDate] = useState("");

  const [fromStation, setFromStation] = useState<StationResult>({
    code: initialFrom,
    name: initialFromName || initialFrom,
  });
  const [toStation, setToStation] = useState<StationResult>({
    code: initialTo,
    name: initialToName || initialTo,
  });
  const [date, setDate] = useState(initialDate);
  const [quota, setQuota] = useState<QuotaCode>(initialQuota);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setMinDate(getIstDateOffset(0));
      setMaxDate(getIstDateOffset(60));
      setDate((prev) => prev || getIstDateOffset(1));
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const handleSwap = () => {
    setFromStation(toStation);
    setToStation(fromStation);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromStation.code || !toStation.code) {
      setFormError("Select or enter both Origin and Destination station codes.");
      return;
    }
    if (fromStation.code === toStation.code) {
      setFormError("Origin and Destination stations must be different.");
      return;
    }
    setFormError(null);
    const params = new URLSearchParams({
      from: fromStation.code,
      to: toStation.code,
      date,
      quota,
    });
    if (fromStation.name) params.set("fromName", fromStation.name);
    if (toStation.name) params.set("toName", toStation.name);
    const targetUrl = `/trains?${params.toString()}`;
    if (onSearchNavigate) {
      onSearchNavigate(targetUrl, {
        fromCode: fromStation.code,
        fromName: fromStation.name || fromStation.code,
        toCode: toStation.code,
        toName: toStation.name || toStation.code,
        date,
        quota,
      });
    } else {
      router.push(targetUrl);
    }
  };

  const isLight = tone === "light";
  const isCompact = layout === "compact";
  const isInline = layout === "inline";

  return (
    <form
      onSubmit={handleSubmit}
      className={
        isCompact
          ? "space-y-3 pt-1"
          : isInline
            ? ""
            : `rounded-[30px] p-1.5 ${isLight
              ? "card-3d-shell"
              : "border border-slate-800 bg-[#1E293B]/95 shadow-2xl"
            }`
      }
    >
      <div
        className={
          isCompact || isInline
            ? "contents"
            : `rounded-[24px] p-5 sm:p-6 ${isLight
              ? "card-3d-inner"
              : ""
            }`
        }
      >
        <div
          className={
            isCompact
              ? "space-y-3"
              : "flex flex-col lg:flex-row lg:items-end gap-3"
          }
        >
          <div
            className={
              isCompact
                ? "grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-end gap-2"
                : "contents"
            }
          >
            <StationAutocomplete
              label="From Station"
              placeholder="Origin (e.g. NDLS)"
              valueCode={fromStation.code}
              valueName={fromStation.name}
              tone={tone}
              onSelect={setFromStation}
            />

            <button
              type="button"
              onClick={handleSwap}
              className={`self-center ${isCompact ? "sm:mb-1" : "lg:mb-1"
                } flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition ${isLight
                  ? "border-black/[0.08] bg-[#F6F5F0] text-[#555555] hover:border-[#141414]/30 hover:bg-white hover:text-[#141414]"
                  : "border-slate-700 bg-[#0F172A] text-slate-300 hover:border-[#3B82F6] hover:text-white"
                }`}
              title="Swap stations"
              aria-label="Swap origin and destination stations"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>

            <StationAutocomplete
              label="To Station"
              placeholder="Dest (e.g. MMCT)"
              valueCode={toStation.code}
              valueName={toStation.name}
              tone={tone}
              onSelect={setToStation}
            />
          </div>

          <div
            className={
              isCompact
                ? "grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                : "contents"
            }
          >
            {/* Date Picker */}
            <div className={isCompact ? "w-full" : "w-full lg:w-48"}>
              <label
                className={`mb-1.5 block text-[11px] font-semibold uppercase tracking-wider ${isLight ? "text-[#737373]" : "text-[#94A3B8]"
                  }`}
              >
                Journey Date
              </label>
              <ModernDatePicker
                value={date}
                min={minDate}
                max={maxDate}
                tone={tone}
                onChange={setDate}
              />
            </div>

            {/* Quota Selector */}
            <div className={isCompact ? "w-full" : "w-full lg:w-52"}>
              <label
                className={`mb-1.5 block text-[11px] font-semibold uppercase tracking-wider ${isLight ? "text-[#737373]" : "text-[#94A3B8]"
                  }`}
              >
                Quota
              </label>
              <ModernSelect
                value={quota}
                tone={tone}
                searchable={false}
                onChange={(val) => setQuota(val as QuotaCode)}
                icon={
                  <Shield
                    className={`h-4 w-4 ${
                      isLight ? "text-[#141414]/70" : "text-[#3B82F6]"
                    }`}
                  />
                }
                options={QUOTAS.map((q) => ({
                  value: q.code,
                  code: q.code,
                  label: q.label.replace(/\s*\([^)]*\)$/, ""),
                }))}
              />
            </div>
          </div>

          <button
            type="submit"
            className={`inline-flex ${isCompact ? "w-full py-2.5" : "h-[46px] shrink-0 px-6"
              } items-center justify-center gap-2 rounded-full text-sm font-semibold text-white transition active:scale-[0.98] ${isLight
                ? "bg-[#141414] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.35)] hover:bg-[#2A2A2A]"
                : "bg-[#3B82F6] shadow-lg shadow-blue-500/25 hover:bg-blue-500"
              }`}
          >
            <Search className="h-4 w-4" />
            Search Trains
          </button>
        </div>

        {formError && (
          <p className={`mt-3 text-xs font-medium ${isLight ? "text-rose-600" : "text-rose-400"}`}>
            {formError}
          </p>
        )}
      </div>
    </form>
  );
}
