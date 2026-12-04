"use client";

import React from "react";
import { AlertCircle, KeyRound, Clock, RefreshCw } from "lucide-react";

interface ApiStateBannerProps {
  errorCode?: string;
  message: string;
  tone?: "dark" | "light";
  onRetry?: () => void;
}

export function ApiStateBanner({
  errorCode,
  message,
  tone = "light",
  onRetry,
}: ApiStateBannerProps) {
  const isMissingKey = errorCode === "MISSING_API_KEY";
  const isRateLimited = errorCode === "RATE_LIMITED";
  const isLight = tone === "light";

  return (
    <div
      className={`rounded-[22px] border p-5 ${
        isLight
          ? isMissingKey
            ? "border-amber-200 bg-amber-50/90"
            : isRateLimited
            ? "border-black/[0.08] bg-white shadow-[0_14px_38px_-20px_rgba(0,0,0,0.08)]"
            : "border-rose-200 bg-rose-50/90"
          : isMissingKey
          ? "border-amber-500/40 bg-amber-500/10"
          : isRateLimited
          ? "border-blue-500/40 bg-blue-500/10"
          : "border-rose-500/40 bg-rose-500/10"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 shrink-0">
            {isMissingKey ? (
              <KeyRound className={`h-5 w-5 ${isLight ? "text-amber-600" : "text-amber-400"}`} />
            ) : isRateLimited ? (
              <Clock className={`h-5 w-5 ${isLight ? "text-[#141414]" : "text-blue-400"}`} />
            ) : (
              <AlertCircle className={`h-5 w-5 ${isLight ? "text-rose-600" : "text-rose-400"}`} />
            )}
          </div>
          <div>
            <h3
              className={`font-heading text-sm font-bold ${
                isLight ? "text-[#141414]" : "text-white"
              }`}
            >
              {isMissingKey
                ? "RapidAPI Key Required for Live Data"
                : isRateLimited
                ? "Indian Railways API Rate Limit Reached"
                : "Live Data Unavailable"}
            </h3>
            <p
              className={`mt-1 text-sm ${
                isLight ? "text-[#666666]" : "text-slate-300"
              }`}
            >
              {message}
            </p>
            {isMissingKey && (
              <p
                className={`mt-2 font-mono-rail text-xs ${
                  isLight ? "text-amber-800" : "text-amber-200/90"
                }`}
              >
                Set RAPIDAPI_KEY=&quot;your_key&quot; in .env.local and restart
                the server.
              </p>
            )}
          </div>
        </div>

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
              isLight
                ? "border-black/[0.1] bg-white text-[#141414] hover:bg-[#141414] hover:text-white"
                : "border-slate-600 bg-[#0F172A] text-white hover:bg-slate-800"
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
