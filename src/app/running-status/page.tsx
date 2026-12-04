import React, { Suspense } from "react";
import { TransitionCardFallback } from "@/components/common/RailLoader";
import { RunningStatusClient } from "@/components/running/RunningStatusClient";

export default function RunningStatusPage() {
  return (
    <Suspense
      fallback={
        <TransitionCardFallback
          title="Opening Live Train Tracker"
          subtitle="Initializing telemetry feed..."
        />
      }
    >
      <RunningStatusClient />
    </Suspense>
  );
}
