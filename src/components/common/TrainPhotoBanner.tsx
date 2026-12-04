"use client";

import React, { useState } from "react";

interface TrainPhotoBannerProps {
  trainNumber: string;
  trainName?: string;
  className?: string;
}

export function TrainPhotoBanner({
  trainNumber,
  trainName,
  className = "",
}: TrainPhotoBannerProps) {
  const [hidden, setHidden] = useState(false);

  if (!trainNumber || hidden) return null;

  return (
    <div
      className={`overflow-hidden rounded-xl border border-black/[0.08] bg-[#F6F5F0] ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/trains/${encodeURIComponent(trainNumber)}/image?raw=1`}
        alt={`${trainNumber} ${trainName ?? "Indian Railways train"}`}
        loading="lazy"
        onError={() => setHidden(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
