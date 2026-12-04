"use client";

import React, { useEffect, useRef, useState } from "react";
import { MapPin, AlertCircle } from "lucide-react";
import { RailSignalSpinner } from "@/components/common/RailLoader";
import type { StationResult } from "@/types/railway";

interface StationAutocompleteProps {
  label: string;
  placeholder: string;
  valueCode: string;
  valueName?: string;
  tone?: "dark" | "light";
  onSelect: (station: StationResult) => void;
}

export function StationAutocomplete({
  label,
  placeholder,
  valueCode,
  valueName,
  tone = "light",
  onSelect,
}: StationAutocompleteProps) {
  const formattedProp = valueCode
    ? valueName && valueName !== valueCode
      ? `${valueName} (${valueCode})`
      : valueCode
    : "";

  const [draftInput, setDraftInput] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [results, setResults] = useState<StationResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const syncDirection = () => {
    if (!containerRef.current || typeof window === "undefined") return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    setOpenUpward(spaceBelow < 270 && spaceAbove > spaceBelow);
  };

  const inputValue = isEditing ? draftInput : formattedProp;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setIsEditing(false);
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

    const timer = setTimeout(async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/stations?q=${encodeURIComponent(query)}`
        );
        const json = await res.json();
        if (!json.ok) {
          setResults([]);
          setErrorMsg(json.message || "Unable to search stations");
        } else {
          setResults(Array.isArray(json.data) ? json.data : []);
          if (Array.isArray(json.data) && json.data.length === 0) {
            setErrorMsg("No matching stations found.");
          }
        }
      } catch {
        setErrorMsg("Network error querying station autocomplete.");
      } finally {
        setLoading(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [draftInput, isEditing, open]);

  const handleManualCodeCommit = () => {
    const cleaned = draftInput.trim().toUpperCase();
    if (isEditing && /^[A-Z]{2,5}$/.test(cleaned)) {
      onSelect({ code: cleaned, name: cleaned });
      setIsEditing(false);
      setOpen(false);
    }
  };

  const isLight = tone === "light";

  return (
    <div
      ref={containerRef}
      className={`relative flex-1 min-w-0 ${open ? "z-50" : ""}`}
    >
      <label
        className={`mb-1.5 block text-[11px] font-semibold uppercase tracking-wider ${
          isLight ? "text-[#737373]" : "text-[#94A3B8]"
        }`}
      >
        {label}
      </label>
      <div className="relative">
        <MapPin
          className={`pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 ${
            isLight ? "text-[#141414]/70" : "text-[#3B82F6]"
          }`}
        />
        <input
          type="text"
          value={inputValue}
          onFocus={() => {
            setDraftInput(formattedProp);
            setIsEditing(true);
            syncDirection();
            setOpen(true);
          }}
          onChange={(e) => {
            const nextVal = e.target.value;
            setDraftInput(nextVal);
            setIsEditing(true);
            syncDirection();
            setOpen(true);
            if (nextVal.trim().length < 2) {
              setResults([]);
              setErrorMsg(null);
            }
          }}
          onBlur={handleManualCodeCommit}
          placeholder={placeholder}
          className={`w-full rounded-xl border py-3 pr-9 pl-10 text-sm focus:outline-none focus:ring-2 ${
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
              <div>
                <div>{errorMsg}</div>
                {/^[A-Za-z]{2,5}$/.test(draftInput.trim()) && (
                  <button
                    type="button"
                    onMouseDown={() => handleManualCodeCommit()}
                    className={`mt-1.5 font-mono-rail text-[11px] font-semibold underline ${
                      isLight ? "text-[#141414]" : "text-[#3B82F6]"
                    }`}
                  >
                    Use station code {draftInput.trim().toUpperCase()}
                  </button>
                )}
              </div>
            </div>
          )}

          {results.map((st) => (
            <button
              key={st.code}
              type="button"
              onMouseDown={() => {
                onSelect(st);
                setIsEditing(false);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                isLight ? "hover:bg-[#F6F5F0]" : "hover:bg-[#0F172A]"
              }`}
            >
              <div className="min-w-0 pr-2">
                <div
                  className={`truncate text-sm font-medium ${
                    isLight ? "text-[#141414]" : "text-white"
                  }`}
                >
                  {st.name}
                </div>
                {(st.city || st.state) && (
                  <div
                    className={`truncate text-xs ${
                      isLight ? "text-[#737373]" : "text-slate-400"
                    }`}
                  >
                    {[st.city, st.state].filter(Boolean).join(", ")}
                  </div>
                )}
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 font-mono-rail text-xs font-bold ${
                  isLight
                    ? "bg-[#F6F5F0] text-[#141414]"
                    : "bg-[#1E1B4B] text-blue-300"
                }`}
              >
                {st.code}
              </span>
            </button>
          ))}
          </div>
        </div>
      )}
    </div>
  );
}
