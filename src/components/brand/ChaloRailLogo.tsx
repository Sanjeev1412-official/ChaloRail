import React from "react";

interface ChaloRailLogoProps {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
  tone?: "dark" | "light";
  className?: string;
}

export function ChaloRailLogo({
  size = 36,
  showWordmark = true,
  showTagline = false,
  tone = "dark",
  className = "",
}: ChaloRailLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="ChaloRail Logo"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="chalorail-bg" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={tone === "light" ? "#141414" : "#1E1B4B"} />
            <stop offset="100%" stopColor={tone === "light" ? "#2E2E2E" : "#3B82F6"} />
          </linearGradient>
          <linearGradient id="chalorail-track" x1="10" y1="10" x2="36" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FAF9F6" />
            <stop offset="100%" stopColor="#D6D3CB" />
          </linearGradient>
        </defs>
        {/* Train Window / Rounded Coach Shell */}
        <rect x="2" y="2" width="40" height="40" rx="13" fill="url(#chalorail-bg)" stroke={tone === "light" ? "#141414" : "#3B82F6"} strokeOpacity="0.2" strokeWidth="1.5" />
        {/* Outer Curved Track Loop 'C' */}
        <path
          d="M30.5 14.5C28.2 11.9 24.9 10.5 21.2 10.5C14.7 10.5 10 15.3 10 22C10 28.7 14.7 33.5 21.2 33.5C25 33.5 28.4 32 30.6 29.3"
          stroke="url(#chalorail-track)"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        {/* Inner Window Sill / Berth Accent Line */}
        <path
          d="M27.2 18.2C25.8 16.5 23.7 15.6 21.3 15.6C17.6 15.6 15.2 18.3 15.2 22C15.2 25.7 17.6 28.4 21.3 28.4C23.8 28.4 25.9 27.4 27.3 25.7"
          stroke="#10B981"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Signal Dot */}
        <circle cx="31.5" cy="22" r="2.6" fill="#F59E0B" />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-heading text-[19px] font-bold tracking-tight ${
              tone === "light" ? "text-[#141414]" : "text-[#F8FAFC]"
            }`}
          >
            ChaloRail
            <sup className="ml-0.5 text-[10px] font-medium text-neutral-400">®</sup>
          </span>
          {showTagline && (
            <span
              className={`text-[10px] font-medium tracking-wider uppercase mt-0.5 ${
                tone === "light" ? "text-neutral-500" : "text-[#94A3B8]"
              }`}
            >
              See Your Seat. Own Your Journey.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
