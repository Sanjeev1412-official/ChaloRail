import type { CoachSchema, SeatBlueprint } from "./types";

const TOTAL_BAYS = 11; // 10 full bays (80) + 1 partial end bay (3) = 83 berths
const BAY_LENGTH = 1.88;
const COACH_WIDTH = 3.1;
const AISLE_X = 0.42;

function buildLhb3eSeats(): SeatBlueprint[] {
  const seats: SeatBlueprint[] = [];
  const startZ = -((TOTAL_BAYS - 1) * BAY_LENGTH) / 2;

  for (let b = 0; b < TOTAL_BAYS; b++) {
    const bayNumber = b + 1;
    const base = b * 8;
    const bayCenterZ = startZ + b * BAY_LENGTH;
    const nearWashroom = bayNumber === 1 || bayNumber === TOTAL_BAYS;

    const mainX = -0.68;
    const zBack = bayCenterZ - 0.58;
    const zFront = bayCenterZ + 0.58;

    if (bayNumber < TOTAL_BAYS) {
      const mainTiers: Array<{
        offset: number;
        berthType: "LB" | "MB" | "UB";
        y: number;
        z: number;
        facingSign: number;
        windowAlignment: "FULL_WINDOW" | "PARTIAL_WINDOW" | "PILLAR_BLOCKED";
      }> = [
        { offset: 1, berthType: "LB", y: 0.46, z: zBack, facingSign: 1, windowAlignment: "FULL_WINDOW" },
        { offset: 2, berthType: "MB", y: 1.15, z: zBack, facingSign: 1, windowAlignment: "PARTIAL_WINDOW" },
        { offset: 3, berthType: "UB", y: 1.84, z: zBack, facingSign: 1, windowAlignment: "PILLAR_BLOCKED" },
        { offset: 4, berthType: "LB", y: 0.46, z: zFront, facingSign: -1, windowAlignment: "FULL_WINDOW" },
        { offset: 5, berthType: "MB", y: 1.15, z: zFront, facingSign: -1, windowAlignment: "PARTIAL_WINDOW" },
        { offset: 6, berthType: "UB", y: 1.84, z: zFront, facingSign: -1, windowAlignment: "PILLAR_BLOCKED" },
      ];

      for (const t of mainTiers) {
        seats.push({
          seatNumber: base + t.offset,
          berthType: t.berthType,
          bayNumber,
          section: "MAIN",
          hasChargingPoint: true, // 3E has individual sockets & USB at every berth
          windowAlignment: t.windowAlignment,
          nearWashroom,
          position3D: [mainX, t.y, t.z],
          dimensions3D: [1.56, 0.14, 0.58],
          cameraFocusPos: [AISLE_X + 0.45, Math.min(2.35, t.y + 0.92), bayCenterZ + t.facingSign * 0.62],
          cameraFirstPersonPos: [mainX - 0.25, t.y + 0.42, t.z],
          cameraLookAt: [mainX, t.y, t.z],
          firstPersonLookAt: [-1.52, t.y + 0.35, bayCenterZ],
        });
      }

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
        dimensions3D: [0.64, 0.14, 1.62],
        cameraFocusPos: [AISLE_X - 0.35, 1.55, bayCenterZ + 0.72],
        cameraFirstPersonPos: [sideX - 0.08, 0.88, bayCenterZ - 0.18],
        cameraLookAt: [sideX, 0.46, bayCenterZ],
        firstPersonLookAt: [1.52, 0.85, bayCenterZ],
      });

      seats.push({
        seatNumber: base + 8,
        berthType: "SU",
        bayNumber,
        section: "SIDE",
        hasChargingPoint: true,
        windowAlignment: "PILLAR_BLOCKED",
        nearWashroom,
        position3D: [sideX, 1.82, bayCenterZ],
        dimensions3D: [0.64, 0.14, 1.62],
        cameraFocusPos: [AISLE_X - 0.45, 2.35, bayCenterZ + 0.72],
        cameraFirstPersonPos: [sideX - 0.08, 2.22, bayCenterZ - 0.18],
        cameraLookAt: [sideX, 1.82, bayCenterZ],
        firstPersonLookAt: [AISLE_X, 1.65, bayCenterZ],
      });
    } else {
      // Bay 11: 3 berths (81 LB, 82 MB, 83 UB)
      const endTiers: Array<{
        offset: number;
        berthType: "LB" | "MB" | "UB";
        y: number;
        windowAlignment: "FULL_WINDOW" | "PARTIAL_WINDOW" | "PILLAR_BLOCKED";
      }> = [
        { offset: 1, berthType: "LB", y: 0.46, windowAlignment: "FULL_WINDOW" },
        { offset: 2, berthType: "MB", y: 1.15, windowAlignment: "PARTIAL_WINDOW" },
        { offset: 3, berthType: "UB", y: 1.84, windowAlignment: "PILLAR_BLOCKED" },
      ];
      for (const t of endTiers) {
        seats.push({
          seatNumber: base + t.offset,
          berthType: t.berthType,
          bayNumber,
          section: "MAIN",
          hasChargingPoint: true,
          windowAlignment: t.windowAlignment,
          nearWashroom: true,
          position3D: [mainX, t.y, zBack],
          dimensions3D: [1.56, 0.14, 0.58],
          cameraFocusPos: [AISLE_X + 0.45, Math.min(2.35, t.y + 0.92), bayCenterZ + 0.6],
          cameraFirstPersonPos: [mainX - 0.25, t.y + 0.42, zBack],
          cameraLookAt: [mainX, t.y, zBack],
          firstPersonLookAt: [-1.52, t.y + 0.35, bayCenterZ],
        });
      }
    }
  }

  return seats;
}

export const lhb3eSchema: CoachSchema = {
  code: "3E",
  name: "LHB AC 3-Tier Economy (3E)",
  layoutType: "SLEEPER_AC",
  totalSeats: 83,
  totalBays: TOTAL_BAYS,
  bayLength: BAY_LENGTH,
  coachWidth: COACH_WIDTH,
  hasCurtains: false,
  aisleX: AISLE_X,
  seats: buildLhb3eSeats(),
};
