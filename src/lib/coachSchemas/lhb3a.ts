import type { CoachSchema, SeatBlueprint } from "./types";

const TOTAL_BAYS = 9;
const BAY_LENGTH = 2.05;
const COACH_WIDTH = 3.1;
const AISLE_X = 0.42;

function buildLhb3aSeats(): SeatBlueprint[] {
  const seats: SeatBlueprint[] = [];
  const startZ = -((TOTAL_BAYS - 1) * BAY_LENGTH) / 2;

  for (let b = 0; b < TOTAL_BAYS; b++) {
    const bayNumber = b + 1;
    const base = b * 8;
    const bayCenterZ = startZ + b * BAY_LENGTH;
    const nearWashroom = bayNumber === 1 || bayNumber === TOTAL_BAYS;

    // Main compartment: 2 columns facing each other across bayCenterZ
    const mainX = -0.68;
    const zBack = bayCenterZ - 0.62;
    const zFront = bayCenterZ + 0.62;

    const mainTiers: Array<{
      offset: number;
      berthType: "LB" | "MB" | "UB";
      y: number;
      z: number;
      facingSign: number;
      windowAlignment: "FULL_WINDOW" | "PARTIAL_WINDOW" | "PILLAR_BLOCKED";
      hasChargingPoint: boolean;
    }> = [
      { offset: 1, berthType: "LB", y: 0.46, z: zBack, facingSign: 1, windowAlignment: "FULL_WINDOW", hasChargingPoint: true },
      { offset: 2, berthType: "MB", y: 1.16, z: zBack, facingSign: 1, windowAlignment: "PARTIAL_WINDOW", hasChargingPoint: true },
      { offset: 3, berthType: "UB", y: 1.86, z: zBack, facingSign: 1, windowAlignment: "PILLAR_BLOCKED", hasChargingPoint: false },
      { offset: 4, berthType: "LB", y: 0.46, z: zFront, facingSign: -1, windowAlignment: "FULL_WINDOW", hasChargingPoint: true },
      { offset: 5, berthType: "MB", y: 1.16, z: zFront, facingSign: -1, windowAlignment: "PARTIAL_WINDOW", hasChargingPoint: true },
      { offset: 6, berthType: "UB", y: 1.86, z: zFront, facingSign: -1, windowAlignment: "PILLAR_BLOCKED", hasChargingPoint: false },
    ];

    for (const t of mainTiers) {
      seats.push({
        seatNumber: base + t.offset,
        berthType: t.berthType,
        bayNumber,
        section: "MAIN",
        hasChargingPoint: t.hasChargingPoint,
        windowAlignment: t.windowAlignment,
        nearWashroom,
        position3D: [mainX, t.y, t.z],
        dimensions3D: [1.58, 0.14, 0.62],
        cameraFocusPos: [AISLE_X + 0.45, Math.min(2.35, t.y + 0.95), bayCenterZ + t.facingSign * 0.65],
        cameraFirstPersonPos: [mainX - 0.25, t.y + 0.42, t.z],
        cameraLookAt: [mainX, t.y, t.z],
        firstPersonLookAt: [-1.52, t.y + 0.35, bayCenterZ],
      });
    }

    // Side berths along right window wall
    const sideX = 1.12;
    seats.push({
      seatNumber: base + 7,
      berthType: "SL",
      bayNumber,
      section: "SIDE",
      hasChargingPoint: true,
      windowAlignment: "FULL_WINDOW",
      nearWashroom,
      position3D: [sideX, 0.46, bayCenterZ],
      dimensions3D: [0.64, 0.14, 1.72],
      cameraFocusPos: [AISLE_X - 0.35, 1.55, bayCenterZ + 0.75],
      cameraFirstPersonPos: [sideX - 0.08, 0.88, bayCenterZ - 0.2],
      cameraLookAt: [sideX, 0.46, bayCenterZ],
      firstPersonLookAt: [1.52, 0.85, bayCenterZ],
    });

    seats.push({
      seatNumber: base + 8,
      berthType: "SU",
      bayNumber,
      section: "SIDE",
      hasChargingPoint: false,
      windowAlignment: "PILLAR_BLOCKED",
      nearWashroom,
      position3D: [sideX, 1.82, bayCenterZ],
      dimensions3D: [0.64, 0.14, 1.72],
      cameraFocusPos: [AISLE_X - 0.45, 2.35, bayCenterZ + 0.75],
      cameraFirstPersonPos: [sideX - 0.08, 2.22, bayCenterZ - 0.2],
      cameraLookAt: [sideX, 1.82, bayCenterZ],
      firstPersonLookAt: [AISLE_X, 1.65, bayCenterZ],
    });
  }

  return seats;
}

export const lhb3aSchema: CoachSchema = {
  code: "3A",
  name: "LHB AC 3 Tier",
  layoutType: "SLEEPER_AC",
  totalSeats: 72,
  totalBays: TOTAL_BAYS,
  bayLength: BAY_LENGTH,
  coachWidth: COACH_WIDTH,
  hasCurtains: false,
  aisleX: AISLE_X,
  seats: buildLhb3aSeats(),
};
