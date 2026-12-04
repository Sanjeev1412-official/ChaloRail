import type { CoachSchema, SeatBlueprint } from "./types";
import type { WindowAlignment } from "@/types/railway";

const TOTAL_ROWS = 16;
const TOTAL_BAYS = 8; // 2 rows per bay for consistent quiet-zone & washroom scoring
const ROW_PITCH = 1.04;
const COACH_WIDTH = 3.2;
const AISLE_X = 0.28;

function getWindowAlignmentForRow(row: number): WindowAlignment {
  if (row % 3 === 0) return "PILLAR_BLOCKED";
  if (row % 3 === 2) return "PARTIAL_WINDOW";
  return "FULL_WINDOW";
}

function buildVandeBharatCcSeats(): SeatBlueprint[] {
  const seats: SeatBlueprint[] = [];
  const startZ = -((TOTAL_ROWS - 1) * ROW_PITCH) / 2;
  let seatNumber = 1;

  for (let row = 1; row <= TOTAL_ROWS; row++) {
    const z = startZ + (row - 1) * ROW_PITCH;
    const bayNumber = Math.ceil(row / 2);
    const nearWashroom = bayNumber === 1 || bayNumber === TOTAL_BAYS;
    const windowAlign = getWindowAlignmentForRow(row);

    // Left 3 seats: Window, Middle, Aisle
    const leftCols: Array<{
      x: number;
      berthType: "W" | "M" | "A";
      align: WindowAlignment;
      hasCharging: boolean;
    }> = [
      { x: -1.16, berthType: "W", align: windowAlign, hasCharging: true },
      { x: -0.66, berthType: "M", align: "PARTIAL_WINDOW", hasCharging: true },
      { x: -0.16, berthType: "A", align: "AISLE", hasCharging: true },
    ];

    for (const col of leftCols) {
      const num = seatNumber++;
      seats.push({
        seatNumber: num,
        berthType: col.berthType,
        bayNumber,
        rowLabel: `R${row}`,
        section: "LEFT_3",
        hasChargingPoint: col.hasCharging,
        windowAlignment: col.align,
        nearWashroom,
        position3D: [col.x, 0.45, z],
        dimensions3D: [0.44, 0.52, 0.48],
        cameraFocusPos: [AISLE_X + 0.15, 1.55, z + 1.05],
        cameraFirstPersonPos: [col.x, 1.08, z + 0.05],
        cameraLookAt: [col.x, 0.65, z],
        firstPersonLookAt: [col.berthType === "W" ? -1.6 : col.x, 1.02, z - 1.4],
      });
    }

    // Row 16 only has 3 seats (75 + 3 = 78 total)
    if (row < TOTAL_ROWS) {
      const rightCols: Array<{
        x: number;
        berthType: "A" | "W";
        align: WindowAlignment;
        hasCharging: boolean;
      }> = [
        { x: 0.72, berthType: "A", align: "AISLE", hasCharging: true },
        { x: 1.22, berthType: "W", align: windowAlign, hasCharging: true },
      ];

      for (const col of rightCols) {
        const num = seatNumber++;
        seats.push({
          seatNumber: num,
          berthType: col.berthType,
          bayNumber,
          rowLabel: `R${row}`,
          section: "RIGHT_2",
          hasChargingPoint: col.hasCharging,
          windowAlignment: col.align,
          nearWashroom,
          position3D: [col.x, 0.45, z],
          dimensions3D: [0.44, 0.52, 0.48],
          cameraFocusPos: [AISLE_X - 0.15, 1.55, z + 1.05],
          cameraFirstPersonPos: [col.x, 1.08, z + 0.05],
          cameraLookAt: [col.x, 0.65, z],
          firstPersonLookAt: [col.berthType === "W" ? 1.6 : col.x, 1.02, z - 1.4],
        });
      }
    }
  }

  return seats;
}

export const vandeBharatCcSchema: CoachSchema = {
  code: "CC",
  name: "Vande Bharat AC Chair Car",
  layoutType: "CHAIR_CAR",
  totalSeats: 78,
  totalBays: TOTAL_BAYS,
  bayLength: ROW_PITCH * 2,
  coachWidth: COACH_WIDTH,
  hasCurtains: false,
  aisleX: AISLE_X,
  seats: buildVandeBharatCcSeats(),
};
