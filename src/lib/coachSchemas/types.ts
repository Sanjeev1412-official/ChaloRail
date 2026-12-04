import type { BerthType, WindowAlignment } from "@/types/railway";

export interface SeatBlueprint {
  seatNumber: number;
  berthType: BerthType;
  bayNumber: number;
  rowLabel?: string;
  section: "MAIN" | "SIDE" | "LEFT_3" | "RIGHT_2";
  hasChargingPoint: boolean;
  windowAlignment: WindowAlignment;
  nearWashroom: boolean;
  position3D: [number, number, number];
  dimensions3D: [number, number, number];
  cameraFocusPos: [number, number, number];
  cameraFirstPersonPos: [number, number, number];
  cameraLookAt: [number, number, number];
  firstPersonLookAt: [number, number, number];
}

export interface CoachSchema {
  code: string;
  name: string;
  layoutType: "SLEEPER_AC" | "CHAIR_CAR";
  totalSeats: number;
  totalBays: number;
  bayLength: number;
  coachWidth: number;
  hasCurtains: boolean;
  aisleX: number;
  seats: SeatBlueprint[];
}
