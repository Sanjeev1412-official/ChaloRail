"use client";

import { useEffect, useLayoutEffect, type RefObject } from "react";
import {
  markFlightTargetMounted,
  registerDestinationSnapshot,
  updateDestinationSnapshotRect,
  useRouteReverseExiting,
  useSearchFlight,
  type FlightKind,
  type FlightMeta,
} from "@/lib/searchTransition";

/**
 * Coordinates shared-element arrival on destination pages and tracks header
 * coordinates for smooth Browser Back and logo reverse transitions to `/`.
 */
export function useDestinationTransition(
  kind: FlightKind,
  routePrefix: string,
  targetRef: RefObject<HTMLElement | null>,
  meta: FlightMeta
) {
  const flight = useSearchFlight();
  const isReversingOut = useRouteReverseExiting();
  const isTargetHidden = Boolean(
    flight &&
      flight.meta.kind === kind &&
      (flight.phase === "flying" || flight.direction === "reverse")
  );
  const isBodyHidden = isTargetHidden || isReversingOut;

  useLayoutEffect(() => {
    if (
      flight?.direction === "forward" &&
      flight.meta.kind === kind &&
      flight.phase === "flying" &&
      !flight.targetMounted &&
      targetRef.current
    ) {
      markFlightTargetMounted("forward", kind, targetRef.current);
    }
  }, [
    flight?.direction,
    flight?.meta.kind,
    flight?.phase,
    flight?.targetMounted,
    kind,
    targetRef,
  ]);

  useEffect(() => {
    const el = targetRef.current;
    const initialRect = el ? el.getBoundingClientRect() : null;
    registerDestinationSnapshot({
      routePrefix,
      getEl: () => targetRef.current,
      lastRect:
        initialRect && initialRect.width > 0
          ? {
              left: initialRect.left,
              top: initialRect.top,
              width: initialRect.width,
              height: initialRect.height,
            }
          : null,
      meta,
    });

    const syncRect = () => updateDestinationSnapshotRect(targetRef.current);
    const rafId = window.requestAnimationFrame(syncRect);
    window.addEventListener("resize", syncRect, { passive: true });
    window.addEventListener("scroll", syncRect, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncRect);
      window.removeEventListener("scroll", syncRect);
    };
  }, [routePrefix, targetRef, meta]);

  return { isTargetHidden, isBodyHidden };
}
