"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, TicketCheck } from "lucide-react";

export default function PnrSearchPage() {
  const router = useRouter();
  const [pnr, setPnr] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pnr.trim();
    if (!/^\d{10}$/.test(cleaned)) {
      setError("Enter a valid 10-digit Indian Railways PNR number.");
      return;
    }
    setError(null);
    router.push(`/pnr/${cleaned}`);
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-12 sm:px-6">
      <div className="rounded-[34px] card-3d-shell p-1.5">
        <div className="rounded-[28px] card-3d-inner p-6 sm:p-8">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDE9FE] text-[#5B21B6]">
              <TicketCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono-rail text-[10px] font-semibold uppercase tracking-[0.16em] text-[#737373]">
                3D Berth Verification
              </div>
              <h1 className="font-editorial text-3xl leading-tight tracking-tight text-[#141414]">
                Live PNR <span className="italic">3D Inspection</span>
              </h1>
              <p className="mt-0.5 text-xs text-[#666666]">
                Check real PNR status and drop directly into First-Person 3D POV of
                your allotted berth
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-3">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
              10-Digit PNR Number
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={pnr}
                onChange={(e) => setPnr(e.target.value.replace(/\D/g, ""))}
                placeholder="e.g. 2415689012"
                className="flex-1 rounded-xl border border-black/[0.08] bg-[#F6F5F0] px-4 py-3 font-mono-rail text-base tracking-widest text-[#141414] placeholder:text-[#8E8D89] focus:border-[#141414] focus:bg-white focus:outline-none focus:ring-2 focus:ring-black/5"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#141414] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(0,0,0,0.35)] transition hover:bg-[#2A2A2A]"
              >
                Inspect in 3D
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}
