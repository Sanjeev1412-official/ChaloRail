"use client";

import { create } from "zustand";
import type {
  CameraPreset,
  CoachAvailabilityMode,
  QuotaCode,
  TravelerProfile,
} from "@/types/railway";

export type CanvasViewScope = "FULL_TRAIN" | "COACH_INTERIOR";

interface SeatStoreState {
  trainNumber: string;
  trainName: string;
  coachId: string;
  classCode: string;
  fromCode: string;
  toCode: string;
  date: string;
  quota: QuotaCode;
  mode: CoachAvailabilityMode;
  vacantSeats: number[];
  selectedSeats: number[];
  hoveredSeat: number | null;
  activeSeat: number | null;
  profile: TravelerProfile;
  passengerCount: number;
  viewScope: CanvasViewScope;
  cameraPreset: CameraPreset;
  topRecommendedSeats: number[];
  handoffOpen: boolean;

  setTripContext: (ctx: {
    trainNumber: string;
    trainName?: string;
    coachId: string;
    classCode: string;
    fromCode: string;
    toCode: string;
    date: string;
    quota: QuotaCode;
  }) => void;
  setModeAndVacancy: (mode: CoachAvailabilityMode, vacantSeats: number[]) => void;
  toggleSeatSelection: (seatNumber: number) => void;
  setSelectedSeats: (seats: number[]) => void;
  setHoveredSeat: (seatNumber: number | null) => void;
  setActiveSeat: (seatNumber: number | null) => void;
  setProfile: (profile: TravelerProfile) => void;
  setPassengerCount: (count: number) => void;
  setViewScope: (scope: CanvasViewScope) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  setTopRecommendedSeats: (seats: number[]) => void;
  setHandoffOpen: (open: boolean) => void;
  resetSelection: () => void;
}

export const useSeatStore = create<SeatStoreState>((set) => ({
  trainNumber: "",
  trainName: "",
  coachId: "",
  classCode: "3A",
  fromCode: "",
  toCode: "",
  date: "",
  quota: "GN",
  mode: "ADVANCE_PREFERENCE",
  vacantSeats: [],
  selectedSeats: [],
  hoveredSeat: null,
  activeSeat: null,
  profile: "SOLO_OVERNIGHT",
  passengerCount: 1,
  viewScope: "FULL_TRAIN",
  cameraPreset: "DOLLHOUSE",
  topRecommendedSeats: [],
  handoffOpen: false,

  setTripContext: (ctx) =>
    set((state) => {
      const sameTrain = state.trainNumber === ctx.trainNumber;
      const sameCoach = state.coachId === ctx.coachId;
      return {
        trainNumber: ctx.trainNumber,
        trainName: ctx.trainName ?? state.trainName,
        coachId: ctx.coachId,
        classCode: ctx.classCode,
        fromCode: ctx.fromCode,
        toCode: ctx.toCode,
        date: ctx.date,
        quota: ctx.quota,
        ...(sameTrain && sameCoach
          ? {}
          : {
              selectedSeats: [],
              activeSeat: null,
              hoveredSeat: null,
            }),
        ...(sameTrain
          ? {}
          : {
              viewScope: "FULL_TRAIN" as CanvasViewScope,
              cameraPreset: "DOLLHOUSE" as CameraPreset,
            }),
      };
    }),

  setModeAndVacancy: (mode, vacantSeats) =>
    set({ mode, vacantSeats }),

  toggleSeatSelection: (seatNumber) =>
    set((state) => {
      const exists = state.selectedSeats.includes(seatNumber);
      if (exists) {
        const next = state.selectedSeats.filter((s) => s !== seatNumber);
        return {
          selectedSeats: next,
          activeSeat: next[next.length - 1] ?? null,
        };
      }
      const next =
        state.selectedSeats.length >= state.passengerCount
          ? [...state.selectedSeats.slice(1), seatNumber]
          : [...state.selectedSeats, seatNumber];
      return {
        selectedSeats: next,
        activeSeat: seatNumber,
        viewScope: "COACH_INTERIOR",
        cameraPreset:
          state.cameraPreset === "FIRST_PERSON_POV"
            ? "FIRST_PERSON_POV"
            : "FOCUS_SEAT",
      };
    }),

  setSelectedSeats: (seats) =>
    set({
      selectedSeats: seats,
      activeSeat: seats[0] ?? null,
    }),

  setHoveredSeat: (seatNumber) => set({ hoveredSeat: seatNumber }),
  setActiveSeat: (seatNumber) => set({ activeSeat: seatNumber }),
  setProfile: (profile) => set({ profile }),
  setPassengerCount: (count) =>
    set((state) => {
      const clamped = Math.max(1, Math.min(6, count));
      return {
        passengerCount: clamped,
        selectedSeats: state.selectedSeats.slice(0, clamped),
      };
    }),
  setViewScope: (viewScope) => set({ viewScope }),
  setCameraPreset: (cameraPreset) => set({ cameraPreset }),
  setTopRecommendedSeats: (topRecommendedSeats) => set({ topRecommendedSeats }),
  setHandoffOpen: (handoffOpen) => set({ handoffOpen }),
  resetSelection: () =>
    set({
      selectedSeats: [],
      activeSeat: null,
      hoveredSeat: null,
      cameraPreset: "DOLLHOUSE",
      handoffOpen: false,
    }),
}));
