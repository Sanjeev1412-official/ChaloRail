import React, { Suspense } from "react";
import { TransitionCardFallback } from "@/components/common/RailLoader";
import { PnrViewerClient } from "@/components/pnr/PnrViewerClient";

async function PnrContent({
  params,
}: {
  params: Promise<{ pnr: string }>;
}) {
  const { pnr } = await params;
  return <PnrViewerClient pnr={pnr} />;
}

export default function PnrDetailPage({
  params,
}: {
  params: Promise<{ pnr: string }>;
}) {
  return (
    <Suspense
      fallback={
        <TransitionCardFallback
          title="Opening 3D PNR Walkthrough"
          subtitle="Preparing coach rake & passenger berth preview..."
        />
      }
    >
      <PnrContent params={params} />
    </Suspense>
  );
}
