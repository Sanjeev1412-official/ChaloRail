import type { CoachSchema, SeatBlueprint } from "./types";

const TOTAL_BAYS = 6; // 6 private 4-berth cabins = 24 berths (1A First AC)
const BAY_LENGTH = 2.35;
const COACH_WIDTH = 3.1;
const AISLE_X = 0.85;

function buildLhb1aSeats(): SeatBlueprint[] {
  const seats: SeatBlueprint[] = [];
  const startZ = -((TOTAL_BAYS - 1) * BAY_LENGTH) / 2;

  for (let b = 0; b < TOTAL_BAYS; b++) {
    const bayNumber = b + 1;
    const base = b * 4;
    const bayCenterZ = startZ + b * BAY_LENGTH;
    const nearWashroom = bayNumber === 1 || bayNumber === TOTAL_BAYS;

    // 1A Cabin: wide 4-berth compartments on left, dedicated side corridor on right
    const mainX = -0.52;
    const zBack = bayCenterZ - 0.72;
    const zFront = bayCenterZ + 0.72;

    const tiers: Array<{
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

    for (const t of tiers) {
      seats.push({
        seatNumber: base + t.offset,
        berthType: t.berthType,
        bayNumber,
        section: "MAIN",
        hasChargingPoint: true,
        windowAlignment: t.windowAlignment,
        nearWashroom,
        position3D: [mainX, t.y, t.z],
        dimensions3D: [1.85, 0.18, 0.72],
        cameraFocusPos: [AISLE_X + 0.15, Math.min(2.35, t.y + 0.92), bayCenterZ + t.facingSign * 0.75],
        cameraFirstPersonPos: [mainX - 0.3, t.y + 0.45, t.z],
        cameraLookAt: [mainX, t.y, t.z],
        firstPersonLookAt: [-1.52, t.y + 0.38, bayCenterZ],
      });
    }
  }

  return seats;
}

export const lhb1aSchema: CoachSchema = {
  code: "1A",
  name: "LHB First AC (1A)",
  layoutType: "SLEEPER_AC",
  totalSeats: 24,
  totalBays: TOTAL_BAYS,
  bayLength: BAY_LENGTH,
  coachWidth: COACH_WIDTH,
  hasCurtains: true,
  aisleX: AISLE_X,
  seats: buildLhb1aSeats(),
};
