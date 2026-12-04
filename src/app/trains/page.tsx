import React, { Suspense } from "react";
import { TrainResultsClient } from "@/components/trains/TrainResultsClient";

export default function TrainsPage() {
  return (
    <Suspense
      fallback={
        <div className="relative z-10 mx-auto w-full max-w-[1080px] px-4 py-6 sm:px-6 lg:px-8 space-y-4">
          <div className="h-[114px] rounded-[30px] card-3d-shell p-1.5 opacity-0">
            <div className="h-full rounded-[24px] card-3d-inner" />
          </div>
        </div>
      }
    >
      <TrainResultsClient />
    </Suspense>
  );
}
