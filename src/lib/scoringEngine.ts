import type { CoachSchema, SeatBlueprint } from "@/lib/coachSchemas";
import type { TravelerProfile } from "@/types/railway";

export interface ScoredSeat {
  seatNumber: number;
  score: number;
  reasons: string[];
  blueprint: SeatBlueprint;
}

interface ScoreCandidate {
  points: number;
  tag: string;
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function scoreSeat(
  seat: SeatBlueprint,
  schema: CoachSchema,
  profile: TravelerProfile
): ScoredSeat {
  let score = 50; // Base score
  const candidates: ScoreCandidate[] = [];

  const add = (delta: number, tag: string) => {
    score += delta;
    candidates.push({ points: Math.abs(delta), tag });
  };

  // Universal structural rules
  if (seat.bayNumber >= 3 && seat.bayNumber <= 7) {
    add(20, "Quiet mid-coach");
  }

  if (seat.bayNumber === 1 || seat.bayNumber === schema.totalBays || seat.nearWashroom) {
    add(-25, "Near door / washroom");
  }

  if (schema.code === "CC" && seat.windowAlignment === "PILLAR_BLOCKED") {
    add(-20, "Pillar-blocked view");
  }

  // Charging point bonus for WORK_LAPTOP
  if (profile === "WORK_LAPTOP") {
    if (seat.hasChargingPoint) {
      add(15, "Power socket access");
    } else {
      add(-12, "No nearby outlet");
    }
  } else if (seat.hasChargingPoint) {
    candidates.push({ points: 4, tag: "Charging port" });
  }

  // Profile-specific scoring
  switch (profile) {
    case "SOLO_OVERNIGHT": {
      if (seat.berthType === "SL") add(20, "Solo Side Lower");
      else if (seat.berthType === "UB") add(12, "Uninterrupted Upper");
      else if (seat.berthType === "LB") add(8, "Easy-access Lower");
      else if (seat.berthType === "MB") add(-8, "Foldable Middle");
      else if (seat.berthType === "W") add(14, "Window seat");
      break;
    }

    case "SENIOR_CITIZEN": {
      if (seat.berthType === "LB" || seat.berthType === "SL") {
        add(25, "No climbing (Lower)");
      } else if (seat.berthType === "UB" || seat.berthType === "SU") {
        add(-30, "Requires ladder climb");
      } else if (seat.berthType === "MB") {
        add(-15, "Mid-tier climb");
      } else if (seat.berthType === "A" || seat.berthType === "W") {
        add(10, "Easy aisle/window seat");
      }
      break;
    }

    case "WORK_LAPTOP": {
      if (seat.berthType === "LB" || seat.berthType === "SL") {
        add(14, "Daytime table space");
      } else if (seat.berthType === "UB" || seat.berthType === "SU") {
        add(-15, "Low ceiling clearance");
      } else if (seat.berthType === "W") {
        add(10, "Wall-supported desk");
      }
      break;
    }

    case "SCENIC_WINDOW": {
      if (seat.windowAlignment === "FULL_WINDOW") {
        add(22, "Full panoramic window");
      } else if (seat.windowAlignment === "PARTIAL_WINDOW") {
        add(6, "Partial window view");
      } else if (seat.windowAlignment === "AISLE") {
        add(-12, "Aisle (away from window)");
      } else if (seat.windowAlignment === "PILLAR_BLOCKED" && schema.code !== "CC") {
        add(-15, "Above window line");
      }
      if (seat.berthType === "SL" || seat.berthType === "W") {
        add(10, "Direct window side");
      }
      break;
    }

    case "FAMILY_GROUP": {
      if (seat.section === "MAIN") {
        add(14, "Main bay together");
      } else if (seat.section === "LEFT_3" || seat.section === "RIGHT_2") {
        add(10, "Grouped row seat");
      }
      if (seat.berthType === "LB" || seat.berthType === "W") {
        add(6, "Comfortable base seat");
      }
      break;
    }
  }

  // Sort candidate reasons by impact and return top 3
  const reasons = candidates
    .sort((a, b) => b.points - a.points)
    .map((c) => c.tag)
    .filter((tag, idx, arr) => arr.indexOf(tag) === idx)
    .slice(0, 3);

  return {
    seatNumber: seat.seatNumber,
    score: clampScore(score),
    reasons,
    blueprint: seat,
  };
}

export function scoreAllSeats(
  schema: CoachSchema,
  profile: TravelerProfile
): Record<number, ScoredSeat> {
  const result: Record<number, ScoredSeat> = {};
  for (const seat of schema.seats) {
    result[seat.seatNumber] = scoreSeat(seat, schema, profile);
  }
  return result;
}

export function pickBestSeats(
  scoredMap: Record<number, ScoredSeat>,
  eligibleSeatNumbers: number[],
  passengerCount: number
): number[] {
  const count = Math.max(1, Math.min(6, passengerCount));
  const eligible = eligibleSeatNumbers
    .map((num) => scoredMap[num])
    .filter((s): s is ScoredSeat => Boolean(s));

  if (eligible.length === 0) return [];
  if (count === 1) {
    return [eligible.sort((a, b) => b.score - a.score)[0].seatNumber];
  }

  // Family / Group clustering: prioritize contiguous seats inside the same bay
  const byBay = new Map<number, ScoredSeat[]>();
  for (const seat of eligible) {
    const bay = seat.blueprint.bayNumber;
    const list = byBay.get(bay) ?? [];
    list.push(seat);
    byBay.set(bay, list);
  }

  let bestBayCluster: ScoredSeat[] | null = null;
  let bestClusterScore = -Infinity;

  for (const [, baySeats] of byBay.entries()) {
    if (baySeats.length >= count) {
      const sorted = [...baySeats].sort((a, b) => b.score - a.score);
      // Slight preference for MAIN section seats staying together
      const topSlice = sorted.slice(0, count);
      const sumScore = topSlice.reduce((acc, s) => acc + s.score, 0);
      const sameSectionBonus =
        topSlice.every((s) => s.blueprint.section === topSlice[0].blueprint.section)
          ? 25
          : 0;
      const total = sumScore + sameSectionBonus;
      if (total > bestClusterScore) {
        bestClusterScore = total;
        bestBayCluster = topSlice;
      }
    }
  }

  if (bestBayCluster) {
    return bestBayCluster.map((s) => s.seatNumber);
  }

  // Fallback: top scoring seats across adjacent bays
  return eligible
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((s) => s.seatNumber);
}
