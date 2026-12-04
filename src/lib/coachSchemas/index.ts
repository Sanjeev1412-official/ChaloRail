import { lhb1aSchema } from "./lhb1a";
import { lhb2aSchema } from "./lhb2a";
import { lhb3aSchema } from "./lhb3a";
import { lhb3eSchema } from "./lhb3e";
import { lhbSlSchema, icfSlSchema, icf3aSchema } from "./lhbSl";
import { vandeBharatCcSchema } from "./vandeBharatCc";
import { lhbEcSchema } from "./lhbEc";
import { lhb2sSchema } from "./lhb2s";
import type { CoachSchema } from "./types";
import type { CoachBuildType } from "@/types/railway";

export * from "./types";
export {
  lhb1aSchema,
  lhb2aSchema,
  lhb3aSchema,
  lhb3eSchema,
  lhbSlSchema,
  icfSlSchema,
  icf3aSchema,
  vandeBharatCcSchema,
  lhbEcSchema,
  lhb2sSchema,
};

export function getCoachSchema(
  classCode: string,
  coachType: CoachBuildType = "UNKNOWN"
): CoachSchema {
  const code = classCode.trim().toUpperCase();
  if (code === "1A") return lhb1aSchema;
  if (code === "2A") return lhb2aSchema;
  if (code === "3E") return lhb3eSchema;
  if (code === "EC") return lhbEcSchema;
  if (code === "CC") return vandeBharatCcSchema;
  if (code === "2S") return lhb2sSchema;
  if (code === "SL") return coachType === "ICF" ? icfSlSchema : lhbSlSchema;
  if (code === "3A") return coachType === "ICF" ? icf3aSchema : lhb3aSchema;
  return lhb3aSchema;
}
