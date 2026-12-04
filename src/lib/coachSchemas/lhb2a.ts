import type { CoachSchema, SeatBlueprint } from "./types";

const TOTAL_BAYS = 9;
const BAY_LENGTH = 2.05;
const COACH_WIDTH = 3.1;
const AISLE_X = 0.42;

function buildLhb2aSeats(): SeatBlueprint[] {
  const seats: SeatBlueprint[] = [];
  const startZ = -((TOTAL_BAYS - 1) * BAY_LENGTH) / 2;

  for (let b = 0; b < TOTAL_BAYS; b++) {
    const bayNumber = b + 1;
    const base = b * 6;
    const bayCenterZ = startZ + b * BAY_LENGTH;
    const nearWashroom = bayNumber === 1 || bayNumber === TOTAL_BAYS;

    const mainX = -0.68;
    const zBack = bayCenterZ - 0.62;
    const zFront = bayCenterZ + 0.62;

    const mainTiers: Array<{
      offset: number;
      berthType: "LB" | "UB";
      y: number;
      z: number;
      facingSign: number;
      windowAlignment: "FULL_WINDOW" | "PILLAR_BLOCKED";
    }> = [
      { offset: 1, berthType: "LB", y: 0.48, z: zBack, facingSign: 1, windowAlignment: "FULL_WINDOW" },
      { offset: 2, berthType: "UB", y: 1.72, z: zBack, facingSign: 1, windowAlignment: "PILLAR_BLOCKED" },
      { offset: 3, berthType: "LB", y: 0.48, z: zFront, facingSign: -1, windowAlignment: "FULL_WINDOW" },
      { offset: 4, berthType: "UB", y: 1.72, z: zFront, facingSign: -1, windowAlignment: "PILLAR_BLOCKED" },
    ];

    for (const t of mainTiers) {
      seats.push({
        seatNumber: base + t.offset,
        berthType: t.berthType,
        bayNumber,
        section: "MAIN",
        hasChargingPoint: true,
        windowAlignment: t.windowAlignment,
        nearWashroom,
        position3D: [mainX, t.y, t.z],
        dimensions3D: [1.58, 0.16, 0.66],
        cameraFocusPos: [AISLE_X + 0.45, Math.min(2.35, t.y + 0.9), bayCenterZ + t.facingSign * 0.65],
        cameraFirstPersonPos: [mainX - 0.22, t.y + 0.44, t.z],
        cameraLookAt: [mainX, t.y, t.z],
        firstPersonLookAt: [-1.52, t.y + 0.36, bayCenterZ],
      });
    }

    const sideX = 1.12;
    seats.push({
      seatNumber: base + 5,
      berthType: "SL",
      bayNumber,
      section: "SIDE",
      hasChargingPoint: true,
      windowAlignment: "FULL_WINDOW",
      nearWashroom,
      position3D: [sideX, 0.48, bayCenterZ],
      dimensions3D: [0.64, 0.16, 1.72],
      cameraFocusPos: [AISLE_X - 0.35, 1.55, bayCenterZ + 0.75],
      cameraFirstPersonPos: [sideX - 0.08, 0.9, bayCenterZ - 0.2],
      cameraLookAt: [sideX, 0.48, bayCenterZ],
      firstPersonLookAt: [1.52, 0.88, bayCenterZ],
    });

    seats.push({
      seatNumber: base + 6,
      berthType: "SU",
      bayNumber,
      section: "SIDE",
      hasChargingPoint: true,
      windowAlignment: "PILLAR_BLOCKED",
      nearWashroom,
      position3D: [sideX, 1.72, bayCenterZ],
      dimensions3D: [0.64, 0.16, 1.72],
      cameraFocusPos: [AISLE_X - 0.45, 2.35, bayCenterZ + 0.75],
      cameraFirstPersonPos: [sideX - 0.08, 2.15, bayCenterZ - 0.2],
      cameraLookAt: [sideX, 1.72, bayCenterZ],
      firstPersonLookAt: [AISLE_X, 1.6, bayCenterZ],
    });
  }

  return seats;
}

export const lhb2aSchema: CoachSchema = {
  code: "2A",
  name: "LHB AC 2 Tier",
  layoutType: "SLEEPER_AC",
  totalSeats: 54,
  totalBays: TOTAL_BAYS,
  bayLength: BAY_LENGTH,
  coachWidth: COACH_WIDTH,
  hasCurtains: true,
  aisleX: AISLE_X,
  seats: buildLhb2aSeats(),
};
