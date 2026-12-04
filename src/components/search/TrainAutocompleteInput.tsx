"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, TrainFront } from "lucide-react";
import { RailSignalSpinner } from "@/components/common/RailLoader";
import type { TrainSuggestion } from "@/types/railway";

interface TrainAutocompleteInputProps {
  id?: string;
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (trainNumber: string) => void;
  onSelectTrain?: (train: TrainSuggestion) => void;
  tone?: "light" | "dark";
}

export function TrainAutocompleteInput({
  id,
  label,
  placeholder = "e.g. 12951 (Mumbai Rajdhani) or train name",
  value,
  onChange,
  onSelectTrain,
  tone = "light",
}: TrainAutocompleteInputProps) {
  const [draftInput, setDraftInput] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [results, setResults] = useState<TrainSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const inputValue = isEditing ? draftInput : value;

  const syncDirection = () => {
    if (!containerRef.current || typeof window === "undefined") return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    setOpenUpward(spaceBelow < 270 && spaceAbove > spaceBelow);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setIsEditing(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const query = draftInput.trim();
    if (!isEditing || !open || query.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/trains/suggest?q=${encodeURIComponent(query)}`,
          { signal: controller.signal }
        );
        const json = await res.json();
        if (!json.ok) {
          setResults([]);
          setErrorMsg(json.message || "Unable to search trains");
        } else {
          const list = Array.isArray(json.data) ? json.data : [];
          setResults(list);
          setActiveIndex(-1);
          if (list.length === 0) {
            setErrorMsg("No matching trains found.");
          }
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setErrorMsg("Network error querying train suggestions.");
        }
      } finally {
        setLoading(false);
      }
    }, 260);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [draftInput, isEditing, open]);

  const handleSelectSuggestion = (train: TrainSuggestion) => {
    onChange(train.trainNumber);
    onSelectTrain?.(train);
    setDraftInput(train.trainNumber);
    setIsEditing(false);
    setOpen(false);
    setActiveIndex(-1);
    setErrorMsg(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || results.length === 0) {
      if (e.key === "Escape") {
        setOpen(false);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault();
      handleSelectSuggestion(results[activeIndex]);
    } else if (e.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const isLight = tone === "light";

  return (
    <div
      ref={containerRef}
      className={`relative flex-1 min-w-0 ${open ? "z-50" : ""}`}
    >
      {label && (
        <label
          htmlFor={id}
          className={`mb-1.5 block text-[11px] font-semibold uppercase tracking-wider ${
            isLight ? "text-[#737373]" : "text-[#94A3B8]"
          }`}
        >
          {label}
        </label>
      )}
      <div className="relative">
        <TrainFront
          className={`pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 ${
            isLight ? "text-[#141414]/70" : "text-[#3B82F6]"
          }`}
        />
        <input
          id={id}
          type="text"
          autoComplete="off"
          value={inputValue}
          onFocus={() => {
            setDraftInput(value);
            setIsEditing(true);
            syncDirection();
            setOpen(true);
          }}
          onChange={(e) => {
            const raw = e.target.value;
            setDraftInput(raw);
            setIsEditing(true);
            syncDirection();
            setOpen(true);

            const trimmed = raw.trim();
            if (/^\d{0,5}$/.test(trimmed)) {
              onChange(trimmed);
            } else {
              const extracted = trimmed.match(/\b(\d{4,5})\b/)?.[1] ?? "";
              onChange(extracted);
            }

            if (trimmed.length < 2) {
              setResults([]);
              setErrorMsg(null);
              setActiveIndex(-1);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`w-full rounded-xl border py-3 pr-9 pl-10 font-mono-rail text-sm focus:outline-none focus:ring-2 ${
            isLight
              ? "border-black/[0.08] bg-[#F6F5F0] text-[#141414] placeholder:text-[#8E8D89] focus:border-[#141414] focus:bg-white focus:ring-black/5"
              : "border-slate-700 bg-[#0F172A] text-[#F8FAFC] placeholder:text-slate-500 focus:border-[#3B82F6] focus:ring-[#3B82F6]/30"
          }`}
        />
        {loading && (
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2">
            <RailSignalSpinner
              tone={isLight ? "dark" : "light"}
              size="xs"
            />
          </span>
        )}
      </div>

      {open && (results.length > 0 || errorMsg) && (
        <div
          className={`absolute ${
            openUpward ? "bottom-full mb-2" : "top-full mt-2"
          } z-50 w-full rounded-[24px] p-1.5 shadow-[0_24px_60px_-16px_rgba(20,20,20,0.22)] ${
            isLight
              ? "card-3d-shell"
              : "border border-slate-700 bg-[#1E293B]"
          }`}
        >
          <div
            className={`max-h-64 overflow-y-auto no-scrollbar rounded-[19px] p-1.5 ${
              isLight ? "card-3d-inner" : "bg-[#0F172A]"
            }`}
          >
            {errorMsg && results.length === 0 && (
              <div
                className={`flex items-start gap-2 rounded-xl p-3 text-xs ${
                  isLight
                    ? "bg-amber-50 text-amber-800"
                    : "bg-slate-900/70 text-amber-300"
                }`}
              >
                <AlertCircle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    isLight ? "text-amber-600" : "text-amber-400"
                  }`}
                />
                <span>{errorMsg}</span>
              </div>
            )}

            {results.map((train, idx) => (
              <button
                key={train.trainNumber}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelectSuggestion(train);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  idx === activeIndex
                    ? isLight
                      ? "bg-[#ECEAE3]"
                      : "bg-slate-800"
                    : isLight
                      ? "hover:bg-[#F6F5F0]"
                      : "hover:bg-[#0F172A]"
                }`}
              >
                <span
                  className={`min-w-0 truncate text-sm font-medium ${
                    isLight ? "text-[#141414]" : "text-white"
                  }`}
                >
                  {train.trainName}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 font-mono-rail text-xs font-bold ${
                    isLight
                      ? "bg-[#F6F5F0] text-[#141414]"
                      : "bg-[#1E1B4B] text-blue-300"
                  }`}
                >
                  {train.trainNumber}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
