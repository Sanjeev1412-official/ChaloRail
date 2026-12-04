export type RailErrorCode =
  | "MISSING_API_KEY"
  | "RATE_LIMITED"
  | "NOT_FOUND"
  | "INVALID_INPUT"
  | "UPSTREAM_ERROR";

export class RailApiError extends Error {
  public readonly code: RailErrorCode;
  public readonly status: number;

  constructor(code: RailErrorCode, status: number, message: string) {
    super(message);
    this.name = "RailApiError";
    this.code = code;
    this.status = status;
  }
}

const INTERNAL_LEAK_PATTERN =
  /railyatri|railwise|railjournal|confirmtkt|rapidapi|irctc1|curl_cffi|python3?|enoent|spawn\s+|https?:\/\/|\bRAPIDAPI_KEY\b|\bCONFIRMTKT_API_KEY\b|\.env/i;

/**
 * Strips upstream provider names, URLs, and environment variable names
 * before error messages leave server route handlers.
 */
export function sanitizePublicErrorMessage(
  raw: string,
  code?: RailErrorCode
): string {
  const trimmed = raw.trim();
  if (!trimmed || INTERNAL_LEAK_PATTERN.test(trimmed)) {
    if (code === "RATE_LIMITED") {
      return "Live railway service is busy. Please wait a moment and try again.";
    }
    if (code === "NOT_FOUND") {
      return "Requested railway record was not found.";
    }
    if (code === "MISSING_API_KEY") {
      return "Live telemetry service is temporarily unavailable.";
    }
    return "Live railway data is temporarily unavailable. Please try again shortly.";
  }
  return trimmed;
}
