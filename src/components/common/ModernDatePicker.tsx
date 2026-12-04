"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

interface ModernDatePickerProps {
  id?: string;
  value: string; // YYYY-MM-DD
  min?: string; // YYYY-MM-DD
  max?: string; // YYYY-MM-DD
  onChange: (nextDate: string) => void;
  placeholder?: string;
  tone?: "light" | "dark";
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function parseIsoDate(iso?: string): { year: number; month: number; day: number } | null {
  if (!iso) return null;
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10) - 1;
  const day = Number.parseInt(match[3], 10);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getIstIsoOffset(days: number): string {
  const target = new Date(Date.now() + days * 86400000);
  return target.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function formatDisplayDate(iso: string, fallback: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return fallback;
  return `${String(parsed.day).padStart(2, "0")} ${SHORT_MONTHS[parsed.month]} ${parsed.year}`;
}

export function ModernDatePicker({
  id,
  value,
  min,
  max,
  onChange,
  placeholder = "Select date",
  tone = "light",
}: ModernDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [todayIso, setTodayIso] = useState("");
  const [tomorrowIso, setTomorrowIso] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedParsed = useMemo(() => parseIsoDate(value), [value]);
  const [viewMonth, setViewMonth] = useState<{ year: number; month: number }>({
    year: 2026,
    month: 0,
  });

  const resolvedViewMonth = useMemo(() => {
    if (selectedParsed) {
      return { year: selectedParsed.year, month: selectedParsed.month };
    }
    const todayParsed = parseIsoDate(todayIso);
    if (todayParsed) {
      return { year: todayParsed.year, month: todayParsed.month };
    }
    return { year: 2026, month: 0 };
  }, [selectedParsed, todayIso]);

  useEffect(() => {
    const idTimer = setTimeout(() => {
      setTodayIso(getIstIsoOffset(0));
      setTomorrowIso(getIstIsoOffset(1));
    }, 0);
    return () => clearTimeout(idTimer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleToggle = () => {
    const next = !open;
    if (next) {
      setViewMonth(resolvedViewMonth);
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        setAlignRight(rect.left + 308 > window.innerWidth - 12);
        setOpenUpward(spaceBelow < 340 && spaceAbove > spaceBelow);
      }
    }
    setOpen(next);
  };

  const isDateDisabled = (iso: string) => {
    if (min && iso < min) return true;
    if (max && iso > max) return true;
    return false;
  };

  const shiftMonth = (delta: number) => {
    setViewMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const canGoPrev = useMemo(() => {
    if (!min) return true;
    const prevMonthEnd = new Date(viewMonth.year, viewMonth.month, 0);
    const prevEndIso = toIsoDate(
      prevMonthEnd.getFullYear(),
      prevMonthEnd.getMonth(),
      prevMonthEnd.getDate()
    );
    return prevEndIso >= min;
  }, [min, viewMonth]);

  const canGoNext = useMemo(() => {
    if (!max) return true;
    const nextMonthStart = new Date(viewMonth.year, viewMonth.month + 1, 1);
    const nextStartIso = toIsoDate(
      nextMonthStart.getFullYear(),
      nextMonthStart.getMonth(),
      1
    );
    return nextStartIso <= max;
  }, [max, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewMonth.year, viewMonth.month, 1).getDay();
    const daysInMonth = new Date(
      viewMonth.year,
      viewMonth.month + 1,
      0
    ).getDate();

    const cells: Array<{ day: number; iso: string } | null> = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({
        day: d,
        iso: toIsoDate(viewMonth.year, viewMonth.month, d),
      });
    }
    return cells;
  }, [viewMonth]);

  const handleSelectDate = (iso: string) => {
    if (isDateDisabled(iso)) return;
    onChange(iso);
    setOpen(false);
  };

  const isLight = tone === "light";

  return (
    <div ref={containerRef} className={`relative w-full ${open ? "z-50" : ""}`}>
      <button
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={handleToggle}
        className={`flex h-[42px] w-full items-center justify-between gap-2 rounded-2xl px-3.5 text-left text-xs transition focus:outline-none focus:ring-2 ${
          isLight
            ? "card-3d-well text-[#141414] hover:brightness-[0.98] focus:ring-black/10"
            : "border border-slate-700 bg-[#0F172A] text-[#F8FAFC] hover:border-slate-500 focus:ring-[#3B82F6]/30"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Calendar
            className={`h-4 w-4 shrink-0 ${
              isLight ? "text-[#141414]/70" : "text-[#3B82F6]"
            }`}
          />
          <span
            className={`truncate font-mono-rail font-semibold ${
              value
                ? isLight
                  ? "text-[#141414]"
                  : "text-white"
                : isLight
                  ? "text-[#8E8D89]"
                  : "text-slate-400"
            }`}
          >
            {formatDisplayDate(value, placeholder)}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          } ${isLight ? "text-[#555555]" : "text-slate-400"}`}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose date"
          className={`absolute ${
            alignRight ? "right-0" : "left-0"
          } ${
            openUpward ? "bottom-full mb-2" : "top-full mt-2"
          } z-50 w-[300px] rounded-[24px] p-1.5 shadow-[0_24px_60px_-16px_rgba(20,20,20,0.22)] ${
            isLight
              ? "card-3d-shell"
              : "border border-slate-700 bg-[#1E293B]"
          }`}
        >
          <div
            className={`rounded-[19px] p-3 ${
              isLight ? "card-3d-inner" : "bg-[#0F172A]"
            }`}
          >
            {/* Month Header */}
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={!canGoPrev}
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className={`flex h-7 w-7 items-center justify-center rounded-full transition disabled:opacity-30 disabled:cursor-not-allowed ${
                  isLight
                    ? "bg-[#F6F5F0] text-[#141414] hover:bg-[#EAE7DF]"
                    : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>

              <span
                className={`font-heading text-xs font-bold tracking-tight ${
                  isLight ? "text-[#141414]" : "text-white"
                }`}
              >
                {MONTH_NAMES[viewMonth.month]} {viewMonth.year}
              </span>

              <button
                type="button"
                disabled={!canGoNext}
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className={`flex h-7 w-7 items-center justify-center rounded-full transition disabled:opacity-30 disabled:cursor-not-allowed ${
                  isLight
                    ? "bg-[#F6F5F0] text-[#141414] hover:bg-[#EAE7DF]"
                    : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                }`}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Weekday Headers */}
            <div className="mb-1 grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className={`py-1 font-mono-rail text-[10px] font-semibold uppercase tracking-wider ${
                    isLight ? "text-[#8E8D89]" : "text-slate-400"
                  }`}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell, idx) => {
                if (!cell) {
                  return <div key={`empty-${idx}`} className="h-8" />;
                }
                const disabled = isDateDisabled(cell.iso);
                const isSelected = value === cell.iso;
                const isToday = todayIso === cell.iso;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleSelectDate(cell.iso)}
                    className={`relative flex h-8 w-full items-center justify-center rounded-xl font-mono-rail text-xs transition ${
                      isSelected
                        ? isLight
                          ? "bg-[#141414] font-bold text-white shadow-xs"
                          : "bg-[#3B82F6] font-bold text-white"
                        : disabled
                          ? "cursor-not-allowed opacity-25 text-[#8E8D89]"
                          : isToday
                            ? isLight
                              ? "bg-[#F6F5F0] font-semibold text-[#141414] ring-1 ring-[#141414]/25 hover:bg-[#EAE7DF]"
                              : "bg-slate-800 font-semibold text-white ring-1 ring-blue-400/50 hover:bg-slate-700"
                            : isLight
                              ? "text-[#141414] hover:bg-[#F6F5F0]"
                              : "text-slate-200 hover:bg-slate-800"
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            {/* Quick Select Footer */}
            {(todayIso || tomorrowIso) && (
              <div
                className={`mt-2.5 flex items-center justify-between gap-2 border-t pt-2.5 ${
                  isLight ? "border-black/[0.06]" : "border-slate-700/70"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {todayIso && !isDateDisabled(todayIso) && (
                    <button
                      type="button"
                      onClick={() => handleSelectDate(todayIso)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        value === todayIso
                          ? isLight
                            ? "bg-[#141414] text-white"
                            : "bg-[#3B82F6] text-white"
                          : isLight
                            ? "bg-[#F6F5F0] text-[#444444] hover:bg-[#EAE7DF]"
                            : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      Today
                    </button>
                  )}
                  {tomorrowIso && !isDateDisabled(tomorrowIso) && (
                    <button
                      type="button"
                      onClick={() => handleSelectDate(tomorrowIso)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        value === tomorrowIso
                          ? isLight
                            ? "bg-[#141414] text-white"
                            : "bg-[#3B82F6] text-white"
                          : isLight
                            ? "bg-[#F6F5F0] text-[#444444] hover:bg-[#EAE7DF]"
                            : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      Tomorrow
                    </button>
                  )}
                </div>

                {value && (
                  <span
                    className={`font-mono-rail text-[10px] font-medium ${
                      isLight ? "text-[#737373]" : "text-slate-400"
                    }`}
                  >
                    {formatDisplayDate(value, "")}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
