import React, { Suspense } from "react";
import { TransitionCardFallback } from "@/components/common/RailLoader";
import { BookWorkspaceClient } from "@/components/book/BookWorkspaceClient";

async function BookContent({
  params,
}: {
  params: Promise<{ trainNo: string; coachId: string }>;
}) {
  const { trainNo, coachId } = await params;
  return <BookWorkspaceClient trainNo={trainNo} coachId={coachId} />;
}

export default function BookCoachPage({
  params,
}: {
  params: Promise<{ trainNo: string; coachId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <TransitionCardFallback
          title="Loading 3D Coach Workspace"
          subtitle="Syncing train composition, route halts & seat studio..."
        />
      }
    >
      <BookContent params={params} />
    </Suspense>
  );
}
