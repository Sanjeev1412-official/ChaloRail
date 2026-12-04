"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export interface ModernSelectOption {
  value: string;
  label: string;
  code?: string;
  meta?: string;
}

interface ModernSelectProps {
  id?: string;
  value: string;
  options: ModernSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  searchable?: boolean;
  tone?: "light" | "dark";
}

export function ModernSelect({
  id,
  value,
  options,
  onChange,
  placeholder = "Select...",
  icon,
  searchable,
  tone = "light",
}: ModernSelectProps) {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const isLight = tone === "light";
  const showSearch = searchable ?? options.length > 7;

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q) ||
        (opt.code && opt.code.toLowerCase().includes(q))
    );
  }, [options, query]);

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

  return (
    <div ref={containerRef} className={`relative w-full ${open ? "z-50" : ""}`}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          const next = !open;
          if (next && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            setOpenUpward(spaceBelow < 260 && spaceAbove > spaceBelow);
          }
          setOpen(next);
          setQuery("");
        }}
        className={`flex h-[42px] w-full items-center justify-between gap-2 rounded-2xl px-3.5 text-left text-xs transition focus:outline-none focus:ring-2 ${
          isLight
            ? "card-3d-well text-[#141414] hover:brightness-[0.98] focus:ring-black/10"
            : "border border-slate-700 bg-[#0F172A] text-[#F8FAFC] hover:border-slate-500 focus:ring-[#3B82F6]/30"
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {icon && <span className="shrink-0">{icon}</span>}
          {selectedOption ? (
            <>
              {selectedOption.code && (
                <span
                  className={`shrink-0 rounded-lg px-2 py-0.5 font-mono-rail text-[11px] font-bold ${
                    isLight
                      ? "bg-[#141414] text-white"
                      : "bg-[#1E293B] text-blue-300"
                  }`}
                >
                  {selectedOption.code}
                </span>
              )}
              <span className="truncate font-semibold">
                {selectedOption.label}
              </span>
              {selectedOption.meta && (
                <span
                  className={`hidden sm:inline shrink-0 font-mono-rail text-[11px] ${
                    isLight ? "text-[#737373]" : "text-slate-400"
                  }`}
                >
                  · {selectedOption.meta}
                </span>
              )}
            </>
          ) : (
            <span className={isLight ? "text-[#8E8D89]" : "text-slate-400"}>
              {placeholder}
            </span>
          )}
        </div>

        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          } ${isLight ? "text-[#555555]" : "text-slate-400"}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute left-0 right-0 ${
            openUpward ? "bottom-full mb-2" : "top-full mt-2"
          } z-50 min-w-[240px] rounded-[24px] p-1.5 shadow-[0_24px_60px_-16px_rgba(20,20,20,0.22)] ${
            isLight
              ? "card-3d-shell"
              : "border border-slate-700 bg-[#1E293B]"
          }`}
        >
          <div
            className={`rounded-[19px] p-1.5 ${
              isLight ? "card-3d-inner" : "bg-[#0F172A]"
            }`}
          >
            {showSearch && (
              <div className="relative mb-1.5">
                <Search
                  className={`pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 ${
                    isLight ? "text-[#8E8D89]" : "text-slate-400"
                  }`}
                />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter options..."
                  className={`w-full rounded-xl py-1.5 pr-3 pl-8 text-xs focus:outline-none ${
                    isLight
                      ? "bg-[#F6F5F0] text-[#141414] placeholder:text-[#8E8D89]"
                      : "bg-[#1E293B] text-white placeholder:text-slate-500"
                  }`}
                />
              </div>
            )}

            <div className="max-h-60 space-y-0.5 overflow-y-auto no-scrollbar scroll-smooth">
              {filteredOptions.length === 0 ? (
                <div
                  className={`py-4 text-center text-xs ${
                    isLight ? "text-[#8E8D89]" : "text-slate-400"
                  }`}
                >
                  No matches found.
                </div>
              ) : (
                filteredOptions.map((opt) => {
                  const active = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${
                        active
                          ? isLight
                            ? "bg-[#141414] text-white"
                            : "bg-[#3B82F6] text-white"
                          : isLight
                          ? "text-[#141414] hover:bg-[#F6F5F0]"
                          : "text-slate-200 hover:bg-[#1E293B]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {opt.code && (
                          <span
                            className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono-rail text-[10px] font-bold ${
                              active
                                ? "bg-white/20 text-white"
                                : isLight
                                ? "bg-[#F3F1EC] text-[#141414]"
                                : "bg-[#1E293B] text-blue-300"
                            }`}
                          >
                            {opt.code}
                          </span>
                        )}
                        <span className="truncate font-medium">{opt.label}</span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {opt.meta && (
                          <span
                            className={`font-mono-rail text-[10px] ${
                              active
                                ? "text-white/80"
                                : isLight
                                ? "text-[#737373]"
                                : "text-slate-400"
                            }`}
                          >
                            {opt.meta}
                          </span>
                        )}
                        {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
