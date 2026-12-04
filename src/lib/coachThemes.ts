import type { CoachBuildType } from "@/types/railway";

export type TrainThemeId =
  | "VANDE_BHARAT"
  | "RAJDHANI_LHB"
  | "TEJAS_LHB"
  | "HUMSAFAR_LHB"
  | "SHATABDI_LHB"
  | "GARIB_RATH"
  | "LHB_STANDARD"
  | "ICF_CLASSIC";

export interface TrainCoachTheme {
  id: TrainThemeId;
  displayLabel: string;
  rakeType: CoachBuildType;
  exteriorColor: string;
  exteriorStripeColor: string;
  exteriorWindowBandColor: string;
  interiorWallColor: string;
  partitionColor: string;
  floorColor: string;
  aisleCarpetColor: string;
  berthBaseColor: string;
  blanketColor: string;
  curtainColor: string;
  metalAccentColor: string;
  hasBedding: boolean;
  hasCurtains: boolean;
  hasWindowGrilles: boolean;
  hasRollerBlinds: boolean;
  hasCeilingFans: boolean;
  hasOverheadBins: boolean;
  hasSnackTables: boolean;
  isLuxuryCabin: boolean;
}

export function resolveTrainCoachTheme(params: {
  trainName?: string;
  trainNumber?: string;
  coachType?: CoachBuildType;
  classCode: string;
}): TrainCoachTheme {
  const name = (params.trainName ?? "").toUpperCase();
  const cls = params.classCode.trim().toUpperCase();
  const rake = params.coachType ?? "UNKNOWN";
  const isAcSleeper = cls === "1A" || cls === "2A" || cls === "3A" || cls === "3E";
  const isChairCar = cls === "CC" || cls === "EC";
  const isNonAc = cls === "SL" || cls === "2S";

  if (
    rake === "VANDE_BHARAT" ||
    name.includes("VANDE BHARAT") ||
    name.includes("VB EXP")
  ) {
    return {
      id: "VANDE_BHARAT",
      displayLabel: "Vande Bharat Express",
      rakeType: "VANDE_BHARAT",
      exteriorColor: "#F1F5F9",
      exteriorStripeColor: "#1D4ED8",
      exteriorWindowBandColor: "#0F172A",
      interiorWallColor: "#E2E8F0",
      partitionColor: "#CBD5E1",
      floorColor: "#334155",
      aisleCarpetColor: "#1E3A8A",
      berthBaseColor: cls === "EC" ? "#1E3A8A" : "#0284C7",
      blanketColor: "#1E293B",
      curtainColor: "#1E3A8A",
      metalAccentColor: "#CBD5E1",
      hasBedding: false,
      hasCurtains: false,
      hasWindowGrilles: false,
      hasRollerBlinds: true,
      hasCeilingFans: false,
      hasOverheadBins: true,
      hasSnackTables: true,
      isLuxuryCabin: cls === "EC",
    };
  }

  if (name.includes("TEJAS")) {
    return {
      id: "TEJAS_LHB",
      displayLabel: "Tejas Express LHB",
      rakeType: "LHB",
      exteriorColor: "#EA580C",
      exteriorStripeColor: "#FACC15",
      exteriorWindowBandColor: "#1E293B",
      interiorWallColor: "#E7E5E4",
      partitionColor: "#D6D3D1",
      floorColor: "#292524",
      aisleCarpetColor: "#9A3412",
      berthBaseColor: "#B45309",
      blanketColor: "#7C2D12",
      curtainColor: "#9A3412",
      metalAccentColor: "#E2E8F0",
      hasBedding: isAcSleeper,
      hasCurtains: cls === "1A" || cls === "2A",
      hasWindowGrilles: false,
      hasRollerBlinds: true,
      hasCeilingFans: false,
      hasOverheadBins: isChairCar,
      hasSnackTables: true,
      isLuxuryCabin: cls === "1A" || cls === "EC",
    };
  }

  if (name.includes("RAJDHANI")) {
    return {
      id: "RAJDHANI_LHB",
      displayLabel: "Rajdhani Express LHB",
      rakeType: "LHB",
      exteriorColor: "#B91C1C",
      exteriorStripeColor: "#E2E8F0",
      exteriorWindowBandColor: "#475569",
      interiorWallColor: "#E5E7EB",
      partitionColor: "#D1D5DB",
      floorColor: "#1E293B",
      aisleCarpetColor: "#7F1D1D",
      berthBaseColor: cls === "1A" ? "#881337" : "#0F766E",
      blanketColor: "#7F1D1D",
      curtainColor: "#6B1D2F",
      metalAccentColor: "#CBD5E1",
      hasBedding: true,
      hasCurtains: cls === "1A" || cls === "2A",
      hasWindowGrilles: false,
      hasRollerBlinds: true,
      hasCeilingFans: false,
      hasOverheadBins: false,
      hasSnackTables: true,
      isLuxuryCabin: cls === "1A",
    };
  }

  if (name.includes("HUMSAFAR")) {
    return {
      id: "HUMSAFAR_LHB",
      displayLabel: "Humsafar Express LHB",
      rakeType: "LHB",
      exteriorColor: "#1D4ED8",
      exteriorStripeColor: "#38BDF8",
      exteriorWindowBandColor: "#1E293B",
      interiorWallColor: "#E2E8F0",
      partitionColor: "#CBD5E1",
      floorColor: "#1E293B",
      aisleCarpetColor: "#1E3A8A",
      berthBaseColor: "#0369A1",
      blanketColor: "#1E3A8A",
      curtainColor: "#1E40AF",
      metalAccentColor: "#CBD5E1",
      hasBedding: true,
      hasCurtains: true,
      hasWindowGrilles: false,
      hasRollerBlinds: true,
      hasCeilingFans: false,
      hasOverheadBins: false,
      hasSnackTables: true,
      isLuxuryCabin: false,
    };
  }

  if (name.includes("SHATABDI") || isChairCar) {
    return {
      id: "SHATABDI_LHB",
      displayLabel: "Shatabdi / Chair Car LHB",
      rakeType: "LHB",
      exteriorColor: "#1E40AF",
      exteriorStripeColor: "#CBD5E1",
      exteriorWindowBandColor: "#0F172A",
      interiorWallColor: "#E2E8F0",
      partitionColor: "#CBD5E1",
      floorColor: "#1E293B",
      aisleCarpetColor: "#1D4ED8",
      berthBaseColor: cls === "EC" ? "#1E3A8A" : "#0369A1",
      blanketColor: "#1E293B",
      curtainColor: "#1E3A8A",
      metalAccentColor: "#CBD5E1",
      hasBedding: false,
      hasCurtains: false,
      hasWindowGrilles: false,
      hasRollerBlinds: true,
      hasCeilingFans: false,
      hasOverheadBins: true,
      hasSnackTables: true,
      isLuxuryCabin: cls === "EC",
    };
  }

  if (name.includes("GARIB RATH")) {
    return {
      id: "GARIB_RATH",
      displayLabel: "Garib Rath Express",
      rakeType: "LHB",
      exteriorColor: "#047857",
      exteriorStripeColor: "#FACC15",
      exteriorWindowBandColor: "#1E293B",
      interiorWallColor: "#D1FAE5",
      partitionColor: "#A7F3D0",
      floorColor: "#1E293B",
      aisleCarpetColor: "#065F46",
      berthBaseColor: "#047857",
      blanketColor: "#064E3B",
      curtainColor: "#065F46",
      metalAccentColor: "#CBD5E1",
      hasBedding: isAcSleeper,
      hasCurtains: false,
      hasWindowGrilles: false,
      hasRollerBlinds: true,
      hasCeilingFans: false,
      hasOverheadBins: false,
      hasSnackTables: true,
      isLuxuryCabin: false,
    };
  }

  if (rake === "ICF" || isNonAc) {
    return {
      id: "ICF_CLASSIC",
      displayLabel: isNonAc ? "ICF / Sleeper Rake" : "ICF Classic Blue",
      rakeType: rake === "UNKNOWN" ? "ICF" : rake,
      exteriorColor: rake === "LHB" ? "#B91C1C" : "#1D4ED8",
      exteriorStripeColor: rake === "LHB" ? "#E2E8F0" : "#93C5FD",
      exteriorWindowBandColor: "#1E293B",
      interiorWallColor: "#D6D3D1",
      partitionColor: "#94A3B8",
      floorColor: "#1E293B",
      aisleCarpetColor: "#0F172A",
      berthBaseColor: "#0284C7",
      blanketColor: "#1E293B",
      curtainColor: "#1E1B4B",
      metalAccentColor: "#94A3B8",
      hasBedding: false,
      hasCurtains: false,
      hasWindowGrilles: isNonAc,
      hasRollerBlinds: false,
      hasCeilingFans: isNonAc,
      hasOverheadBins: false,
      hasSnackTables: false,
      isLuxuryCabin: false,
    };
  }

  // Default LHB AC Coach (3A, 3E, 2A, 1A)
  return {
    id: "LHB_STANDARD",
    displayLabel: "LHB AC Express",
    rakeType: "LHB",
    exteriorColor: "#B91C1C",
    exteriorStripeColor: "#CBD5E1",
    exteriorWindowBandColor: "#334155",
    interiorWallColor: "#E2E8F0",
    partitionColor: "#CBD5E1",
    floorColor: "#1E293B",
    aisleCarpetColor: cls === "1A" ? "#7F1D1D" : cls === "2A" ? "#1E3A8A" : "#0F172A",
    berthBaseColor: cls === "1A" ? "#881337" : cls === "2A" ? "#1E40AF" : "#0E7490",
    blanketColor: cls === "1A" ? "#7F1D1D" : "#312E81",
    curtainColor: "#1E1B4B",
    metalAccentColor: "#CBD5E1",
    hasBedding: isAcSleeper,
    hasCurtains: cls === "1A" || cls === "2A",
    hasWindowGrilles: false,
    hasRollerBlinds: true,
    hasCeilingFans: false,
    hasOverheadBins: false,
    hasSnackTables: true,
    isLuxuryCabin: cls === "1A",
  };
}
