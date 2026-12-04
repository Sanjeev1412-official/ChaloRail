import type { CoachCategory } from "@/types/railway";

export interface CoachClassification {
  category: CoachCategory;
  classCode: string;
  label: string;
  badgeColor: string;
  exteriorAccent: string;
  isReservable: boolean;
}

export function classifyCoachCode(
  rawCoachId: string,
  fallbackClass = ""
): CoachClassification {
  const c = rawCoachId.trim().toUpperCase();
  const fb = fallbackClass.trim().toUpperCase();

  if (
    c.includes("SLR") ||
    c.includes("EOG") ||
    c.includes("LPR") ||
    c.includes("DL") ||
    c.includes("VPU") ||
    c.includes("HCP") ||
    c.includes("RMS")
  ) {
    return {
      category: "BRAKE",
      classCode: c,
      label: "Guard / Luggage / Power Van",
      badgeColor: "bg-slate-100 text-slate-600 border-slate-300",
      exteriorAccent: "#475569",
      isReservable: false,
    };
  }

  if (c === "GEN" || c === "GS" || c === "UR" || c.startsWith("GN")) {
    return {
      category: "GEN",
      classCode: "GEN",
      label: "General Unreserved",
      badgeColor: "bg-zinc-100 text-zinc-700 border-zinc-300",
      exteriorAccent: "#64748B",
      isReservable: false,
    };
  }

  if (c === "PC" || c.startsWith("PC")) {
    return {
      category: "PANTRY",
      classCode: "PC",
      label: "Pantry Car",
      badgeColor: "bg-orange-50 text-orange-700 border-orange-200",
      exteriorAccent: "#EA580C",
      isReservable: false,
    };
  }

  const effectiveClass = fb || inferClassCodePrefix(c);

  if (effectiveClass === "1A" || c.startsWith("H")) {
    return {
      category: "1A",
      classCode: "1A",
      label: "First AC (1A)",
      badgeColor: "bg-rose-50 text-rose-700 border-rose-200",
      exteriorAccent: "#BE123C",
      isReservable: true,
    };
  }

  if (effectiveClass === "2A" || c.startsWith("A")) {
    return {
      category: "2A",
      classCode: "2A",
      label: "AC 2-Tier (2A)",
      badgeColor: "bg-indigo-50 text-indigo-700 border-indigo-200",
      exteriorAccent: "#4338CA",
      isReservable: true,
    };
  }

  if (effectiveClass === "3E" || c.startsWith("M")) {
    return {
      category: "3E",
      classCode: "3E",
      label: "AC 3-Tier Economy (3E)",
      badgeColor: "bg-cyan-50 text-cyan-700 border-cyan-200",
      exteriorAccent: "#0891B2",
      isReservable: true,
    };
  }

  if (effectiveClass === "3A" || c.startsWith("B")) {
    return {
      category: "3A",
      classCode: "3A",
      label: "AC 3-Tier (3A)",
      badgeColor: "bg-[#F6F5F0] text-[#141414] border-black/[0.08]",
      exteriorAccent: "#2563EB",
      isReservable: true,
    };
  }

  if (effectiveClass === "EC" || c.startsWith("E")) {
    return {
      category: "EC",
      classCode: "EC",
      label: "Executive Chair Car (EC)",
      badgeColor: "bg-amber-50 text-amber-800 border-amber-200",
      exteriorAccent: "#D97706",
      isReservable: true,
    };
  }

  if (effectiveClass === "CC" || c.startsWith("C")) {
    return {
      category: "CC",
      classCode: "CC",
      label: "AC Chair Car (CC)",
      badgeColor: "bg-sky-50 text-sky-700 border-sky-200",
      exteriorAccent: "#0284C7",
      isReservable: true,
    };
  }

  if (effectiveClass === "2S" || c.startsWith("D")) {
    return {
      category: "2S",
      classCode: "2S",
      label: "Second Sitting (2S)",
      badgeColor: "bg-teal-50 text-teal-700 border-teal-200",
      exteriorAccent: "#0D9488",
      isReservable: true,
    };
  }

  if (effectiveClass === "SL" || c.startsWith("S")) {
    return {
      category: "SL",
      classCode: "SL",
      label: "Sleeper (SL)",
      badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
      exteriorAccent: "#059669",
      isReservable: true,
    };
  }

  return {
    category: "OTHER",
    classCode: effectiveClass || c,
    label: c,
    badgeColor: "bg-slate-100 text-slate-700 border-slate-300",
    exteriorAccent: "#475569",
    isReservable: false,
  };
}

function inferClassCodePrefix(c: string): string {
  if (c.startsWith("HA")) return "1A";
  if (c.startsWith("H")) return "1A";
  if (c.startsWith("A")) return "2A";
  if (c.startsWith("M")) return "3E";
  if (c.startsWith("B")) return "3A";
  if (c.startsWith("S")) return "SL";
  if (c.startsWith("E")) return "EC";
  if (c.startsWith("C")) return "CC";
  if (c.startsWith("D")) return "2S";
  return "SL";
}
