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
