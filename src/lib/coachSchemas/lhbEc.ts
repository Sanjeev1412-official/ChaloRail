import type { CoachSchema, SeatBlueprint } from "./types";
import type { WindowAlignment } from "@/types/railway";

const TOTAL_ROWS = 14; // 14 rows x 4 (2+2) = 56 seats (LHB Executive Chair Car)
const TOTAL_BAYS = 7; // 2 rows per bay
const ROW_PITCH = 1.22;
const COACH_WIDTH = 3.2;
const AISLE_X = 0.0; // Symmetric 2+2 center aisle

function getWindowAlignmentForRow(row: number): WindowAlignment {
  if (row % 3 === 0) return "PILLAR_BLOCKED";
  if (row % 3 === 2) return "PARTIAL_WINDOW";
  return "FULL_WINDOW";
}

function buildLhbEcSeats(): SeatBlueprint[] {
  const seats: SeatBlueprint[] = [];
  const startZ = -((TOTAL_ROWS - 1) * ROW_PITCH) / 2;
  let seatNumber = 1;

  for (let row = 1; row <= TOTAL_ROWS; row++) {
    const z = startZ + (row - 1) * ROW_PITCH;
    const bayNumber = Math.ceil(row / 2);
    const nearWashroom = bayNumber === 1 || bayNumber === TOTAL_BAYS;
    const windowAlign = getWindowAlignmentForRow(row);

    const cols: Array<{
      x: number;
      berthType: "W" | "A";
      section: "LEFT_3" | "RIGHT_2";
      align: WindowAlignment;
    }> = [
      { x: -1.1, berthType: "W", section: "LEFT_3", align: windowAlign },
      { x: -0.52, berthType: "A", section: "LEFT_3", align: "AISLE" },
      { x: 0.52, berthType: "A", section: "RIGHT_2", align: "AISLE" },
      { x: 1.1, berthType: "W", section: "RIGHT_2", align: windowAlign },
    ];

    for (const col of cols) {
      const num = seatNumber++;
      seats.push({
        seatNumber: num,
        berthType: col.berthType,
        bayNumber,
        rowLabel: `R${row}`,
        section: col.section,
        hasChargingPoint: true,
        windowAlignment: col.align,
        nearWashroom,
        position3D: [col.x, 0.46, z],
        dimensions3D: [0.5, 0.56, 0.54],
        cameraFocusPos: [col.x < 0 ? 0.35 : -0.35, 1.62, z + 1.15],
        cameraFirstPersonPos: [col.x, 1.12, z + 0.04],
        cameraLookAt: [col.x, 0.68, z],
        firstPersonLookAt: [col.berthType === "W" ? (col.x < 0 ? -1.6 : 1.6) : col.x, 1.05, z - 1.5],
      });
    }
  }

  return seats;
}

export const lhbEcSchema: CoachSchema = {
  code: "EC",
  name: "Executive Chair Car (2+2)",
  layoutType: "CHAIR_CAR",
  totalSeats: 56,
  totalBays: TOTAL_BAYS,
  bayLength: ROW_PITCH * 2,
  coachWidth: COACH_WIDTH,
  hasCurtains: false,
  aisleX: AISLE_X,
  seats: buildLhbEcSeats(),
};
