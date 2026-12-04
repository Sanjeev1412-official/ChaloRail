import type { CoachSchema, SeatBlueprint } from "./types";
import type { WindowAlignment } from "@/types/railway";

const TOTAL_ROWS = 17; // 17 rows x 6 (3+3) = 102 seats (LHB Second Sitting 2S)
const TOTAL_BAYS = 9;
const ROW_PITCH = 0.96;
const COACH_WIDTH = 3.2;
const AISLE_X = 0.0; // Symmetric 3+3 center aisle

function getWindowAlignmentForRow(row: number): WindowAlignment {
  if (row % 3 === 0) return "PILLAR_BLOCKED";
  if (row % 3 === 2) return "PARTIAL_WINDOW";
  return "FULL_WINDOW";
}

function buildLhb2sSeats(): SeatBlueprint[] {
  const seats: SeatBlueprint[] = [];
  const startZ = -((TOTAL_ROWS - 1) * ROW_PITCH) / 2;
  let seatNumber = 1;

  for (let row = 1; row <= TOTAL_ROWS; row++) {
    const z = startZ + (row - 1) * ROW_PITCH;
    const bayNumber = Math.min(TOTAL_BAYS, Math.ceil(row / 2));
    const nearWashroom = bayNumber === 1 || bayNumber === TOTAL_BAYS;
    const windowAlign = getWindowAlignmentForRow(row);

    const cols: Array<{
      x: number;
      berthType: "W" | "M" | "A";
      section: "LEFT_3" | "RIGHT_2";
      align: WindowAlignment;
    }> = [
      { x: -1.24, berthType: "W", section: "LEFT_3", align: windowAlign },
      { x: -0.8, berthType: "M", section: "LEFT_3", align: "PARTIAL_WINDOW" },
      { x: -0.36, berthType: "A", section: "LEFT_3", align: "AISLE" },
      { x: 0.36, berthType: "A", section: "RIGHT_2", align: "AISLE" },
      { x: 0.8, berthType: "M", section: "RIGHT_2", align: "PARTIAL_WINDOW" },
      { x: 1.24, berthType: "W", section: "RIGHT_2", align: windowAlign },
    ];

    for (const col of cols) {
      const num = seatNumber++;
      seats.push({
        seatNumber: num,
        berthType: col.berthType,
        bayNumber,
        rowLabel: `R${row}`,
        section: col.section,
        hasChargingPoint: col.berthType === "W",
        windowAlignment: col.align,
        nearWashroom,
        position3D: [col.x, 0.44, z],
        dimensions3D: [0.4, 0.48, 0.44],
        cameraFocusPos: [col.x < 0 ? 0.25 : -0.25, 1.52, z + 0.98],
        cameraFirstPersonPos: [col.x, 1.05, z + 0.04],
        cameraLookAt: [col.x, 0.62, z],
        firstPersonLookAt: [col.berthType === "W" ? (col.x < 0 ? -1.6 : 1.6) : col.x, 1.0, z - 1.3],
      });
    }
  }

  return seats;
}

export const lhb2sSchema: CoachSchema = {
  code: "2S",
  name: "LHB Second Sitting (3+3)",
  layoutType: "CHAIR_CAR",
  totalSeats: 102,
  totalBays: TOTAL_BAYS,
  bayLength: ROW_PITCH * 2,
  coachWidth: COACH_WIDTH,
  hasCurtains: false,
  aisleX: AISLE_X,
  seats: buildLhb2sSeats(),
};
