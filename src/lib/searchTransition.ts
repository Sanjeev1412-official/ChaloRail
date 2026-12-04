import { useSyncExternalStore } from "react";
import type { QuotaCode } from "@/types/railway";

export interface SearchRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export type FlightKind = "SEARCH" | "COACH_3D" | "PNR" | "RUNNING";
export type SearchFlightDirection = "forward" | "reverse";

export type FlightMeta =
  | {
      kind: "SEARCH";
      fromCode: string;
      fromName: string;
      toCode: string;
      toName: string;
      date: string;
      quota: QuotaCode;
    }
  | {
      kind: "COACH_3D";
      trainNumber: string;
      trainName?: string;
      coachId: string;
      subtitle?: string;
    }
  | {
      kind: "PNR";
      pnr: string;
    }
  | {
      kind: "RUNNING";
      trainNumber: string;
      date?: string;
    };

export interface SearchFlightState {
  id: number;
  direction: SearchFlightDirection;
  phase: "idle" | "flying" | "landing";
  fromRect: SearchRect;
  targetRect: SearchRect;
  flightDone: boolean;
  targetMounted: boolean;
  meta: FlightMeta;
}

export interface DestinationSnapshotSource {
  routePrefix: string;
  getEl: () => HTMLElement | null;
  lastRect: SearchRect | null;
  meta: FlightMeta;
}

const HOME_RECT_STORAGE_KEY = "chalorail_home_dock_rects";

const listeners = new Set<() => void>();
const exitListeners = new Set<() => void>();
let currentFlight: SearchFlightState | null = null;
let exitingRouteState = false;
let nextFlightId = 1;
let lastHomeRects: Partial<Record<FlightKind, SearchRect>> = {};
let activeDestSource: DestinationSnapshotSource | null = null;

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function emitExit() {
  for (const listener of exitListeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return currentFlight;
}

function getServerSnapshot(): SearchFlightState | null {
  return null;
}

export function useRouteReverseExiting(): boolean {
  return useSyncExternalStore(
    (cb) => {
      exitListeners.add(cb);
      return () => exitListeners.delete(cb);
    },
    () => exitingRouteState,
    () => false
  );
}

export function useSearchFlight(): SearchFlightState | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function computeEstimatedTargetRect(kind: FlightKind): SearchRect {
  if (typeof window === "undefined") {
    return { left: 16, top: 88, width: 1016, height: 114 };
  }
  const vw = window.innerWidth;
  const padX = vw >= 1024 ? 32 : vw >= 640 ? 24 : 16;
  const maxWidth = kind === "SEARCH" ? 1080 : 1320;
  const width = Math.max(280, Math.min(vw, maxWidth) - padX * 2);
  const left = (vw - width) / 2;
  const top = kind === "PNR" || kind === "RUNNING" ? 92 : 88;
  const height =
    kind === "PNR"
      ? 64
      : kind === "RUNNING"
        ? vw >= 640
          ? 172
          : 230
        : kind === "COACH_3D"
          ? vw >= 768
            ? 122
            : 185
          : vw >= 1024
            ? 114
            : 210;
  return { left, top, width, height };
}

export function computeEstimatedHomeRect(kind: FlightKind): SearchRect {
  const cached = lastHomeRects[kind];
  if (cached) {
    return cached;
  }
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(HOME_RECT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Record<FlightKind, SearchRect>>;
        if (parsed && typeof parsed === "object") {
          lastHomeRects = parsed;
          if (parsed[kind]) return parsed[kind]!;
        }
      }
    } catch {
      // ignore storage access issues
    }
  }
  if (typeof window === "undefined") {
    return { left: 32, top: 430, width: 1200, height: 118 };
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const padX = vw >= 1024 ? 32 : vw >= 640 ? 24 : 16;
  const width = Math.max(280, Math.min(vw, 1320) - padX * 2 - 48);
  const left = (vw - width) / 2;
  const height = vw >= 1024 ? 116 : 210;
  const top = Math.max(220, Math.min(vh - height - 110, 460));
  return { left, top, width, height };
}

function persistHomeRect(kind: FlightKind, rect: SearchRect) {
  lastHomeRects = { ...lastHomeRects, [kind]: rect };
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      HOME_RECT_STORAGE_KEY,
      JSON.stringify(lastHomeRects)
    );
  } catch {
    // ignore storage issues
  }
}

export function registerDestinationSnapshot(
  source: DestinationSnapshotSource | null
): void {
  activeDestSource = source;
}

export function updateDestinationSnapshotRect(el: HTMLElement | null): void {
  if (!activeDestSource || !el || !el.isConnected) return;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  activeDestSource = {
    ...activeDestSource,
    lastRect: {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    },
  };
}

export function clearDestinationSnapshot(): void {
  activeDestSource = null;
}

export function clearDestinationIfOutside(pathname: string): void {
  if (!activeDestSource) return;
  if (pathname !== "/" && !pathname.startsWith(activeDestSource.routePrefix)) {
    activeDestSource = null;
  }
}

export function hasActiveDestinationSnapshot(pathname?: string): boolean {
  if (!activeDestSource) return false;
  if (pathname && !pathname.startsWith(activeDestSource.routePrefix)) {
    return false;
  }
  return Boolean(activeDestSource.getEl() || activeDestSource.lastRect);
}

export function setRouteReverseExiting(value: boolean): void {
  if (exitingRouteState === value) return;
  exitingRouteState = value;
  emitExit();
}

function resolveRect(
  el: HTMLElement | null,
  fallback: SearchRect | null,
  insetPadding = 0
): SearchRect | null {
  if (el && el.isConnected) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return {
        left: r.left - insetPadding,
        top: r.top - insetPadding,
        width: r.width + insetPadding * 2,
        height: r.height + insetPadding * 2,
      };
    }
  }
  return fallback;
}

export function triggerReverseFlightFromDestination(): boolean {
  if (!activeDestSource) return false;
  if (currentFlight?.phase === "flying" && currentFlight.direction === "reverse") {
    return true;
  }
  const rect = resolveRect(activeDestSource.getEl(), activeDestSource.lastRect);
  if (!rect) return false;

  const source = activeDestSource;
  activeDestSource = null;

  startSectionFlight({
    direction: "reverse",
    rect,
    meta: source.meta,
  });
  return true;
}

export function startSectionFlight(params: {
  direction?: SearchFlightDirection;
  el?: HTMLElement | null;
  rect?: SearchRect;
  insetPadding?: number;
  meta: FlightMeta;
}): number | null {
  if (typeof window === "undefined") return null;
  const direction = params.direction ?? "forward";
  const fromRect =
    params.rect ?? resolveRect(params.el ?? null, null, params.insetPadding ?? 0);
  if (!fromRect) return null;

  if (direction === "forward") {
    persistHomeRect(params.meta.kind, fromRect);
  }

  const targetRect =
    direction === "forward"
      ? computeEstimatedTargetRect(params.meta.kind)
      : computeEstimatedHomeRect(params.meta.kind);

  const id = nextFlightId++;
  exitingRouteState = false;
  emitExit();
  currentFlight = {
    id,
    direction,
    phase: "flying",
    fromRect,
    targetRect,
    flightDone: false,
    targetMounted: false,
    meta: params.meta,
  };
  emit();
  return id;
}

export function markFlightTargetMounted(
  direction: SearchFlightDirection,
  kind: FlightKind,
  el: HTMLElement | null,
  insetPadding = 0
): void {
  if (
    typeof window === "undefined" ||
    !el ||
    !currentFlight ||
    currentFlight.direction !== direction ||
    currentFlight.meta.kind !== kind
  ) {
    return;
  }

  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const nextTarget: SearchRect = {
    left: rect.left - insetPadding,
    top: rect.top - insetPadding,
    width: rect.width + insetPadding * 2,
    height: rect.height + insetPadding * 2,
  };

  if (direction === "reverse") {
    persistHomeRect(kind, nextTarget);
  }

  if (currentFlight.flightDone) {
    currentFlight = {
      ...currentFlight,
      phase: "landing",
      targetRect: nextTarget,
      targetMounted: true,
    };
    emit();
    return;
  }

  currentFlight = {
    ...currentFlight,
    targetRect: nextTarget,
    targetMounted: true,
  };
  emit();
}

export function markFlightArrived(id: number): void {
  if (!currentFlight || currentFlight.id !== id) return;
  if (currentFlight.targetMounted) {
    currentFlight = {
      ...currentFlight,
      phase: "landing",
      flightDone: true,
    };
    emit();
    return;
  }

  currentFlight = {
    ...currentFlight,
    flightDone: true,
  };
  emit();
}

export function endFlight(id?: number): void {
  exitingRouteState = false;
  emitExit();
  if (!currentFlight) return;
  if (id !== undefined && currentFlight.id !== id) return;
  currentFlight = null;
  emit();
}
