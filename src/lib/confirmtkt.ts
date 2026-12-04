import type { SeatBlueprint } from "@/lib/coachSchemas";
import type { BerthType, TravelerProfile } from "@/types/railway";

export const IRCTC_FALLBACK_URL = "https://www.irctc.co.in/nget/train-search";

export const BERTH_TYPE_LABELS: Record<BerthType, string> = {
  LB: "Lower Berth (LB)",
  MB: "Middle Berth (MB)",
  UB: "Upper Berth (UB)",
  SL: "Side Lower (SL)",
  SU: "Side Upper (SU)",
  W: "Window Seat (W)",
  M: "Middle Seat (M)",
  A: "Aisle Seat (A)",
};

export function formatDateDDMMYYYY(yyyyMmDd: string): string {
  const match = yyyyMmDd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return yyyyMmDd;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export function buildConfirmTktUrl(
  fromCode: string,
  toCode: string,
  dateYyyyMmDd: string
): string {
  const from = fromCode.trim().toUpperCase();
  const to = toCode.trim().toUpperCase();
  const dateFormatted = formatDateDDMMYYYY(dateYyyyMmDd.trim());
  const baseUrl = `https://www.confirmtkt.com/rbooking-d/trains/from/${encodeURIComponent(
    from
  )}/to/${encodeURIComponent(to)}/${encodeURIComponent(dateFormatted)}`;

  const affiliatePrefix = process.env.NEXT_PUBLIC_AFFILIATE_WRAPPER_URL?.trim();
  if (affiliatePrefix) {
    return `${affiliatePrefix}${encodeURIComponent(baseUrl)}`;
  }
  return baseUrl;
}

export function translateBerthPreferences(seats: SeatBlueprint[]): string[] {
  const unique = new Set<string>();
  for (const seat of seats) {
    unique.add(BERTH_TYPE_LABELS[seat.berthType] ?? seat.berthType);
  }
  return Array.from(unique);
}

export function deriveBookingCondition(
  seats: SeatBlueprint[],
  profile: TravelerProfile
): string {
  if (seats.length > 1) {
    return "Ask for the group to be seated in one coach if the booking provider offers this option";
  }
  const hasLower = seats.some(
    (s) => s.berthType === "LB" || s.berthType === "SL"
  );
  if (profile === "SENIOR_CITIZEN" || hasLower) {
    return "Choose a lower berth preference if the booking provider offers it";
  }
  return "Choose a berth preference if the booking provider offers it";
}
