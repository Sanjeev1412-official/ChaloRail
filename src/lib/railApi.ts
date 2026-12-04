import { Impit } from "impit";
import { getCached, setCached } from "@/lib/cache";
import { classifyCoachCode } from "@/lib/coachUtils";
import {
  fetchConfirmTktAvailability,
  fetchConfirmTktMonthlyAvailability,
  fetchConfirmTktSchedule,
} from "@/lib/confirmtktApi";
import { sanitizePublicErrorMessage } from "@/lib/railErrors";
import type {
  AvailabilityStatusType,
  CoachAvailabilityResponse,
  CoachBuildType,
  CoachCompositionItem,
  CoachVacancyBreakdown,
  PnrPassenger,
  PnrStatusResponse,
  QuotaCode,
  RunningStationStop,
  RunningStatusResponse,
  StationResult,
  TrainCompositionResponse,
  TrainImageResponse,
  TrainRouteResponse,
  TrainRouteStop,
  TrainSearchItem,
  VacantBerthSegment,
} from "@/types/railway";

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

function getApiConfig(): { key: string; host: string } {
  const key = process.env.RAPIDAPI_KEY?.trim() ?? "";
  const host = process.env.RAPIDAPI_HOST?.trim() || "irctc1.p.rapidapi.com";

  if (!key || key === "your_rapidapi_key") {
    throw new RailApiError(
      "MISSING_API_KEY",
      503,
      "Configure RAPIDAPI_KEY in .env.local to query live Indian Railways data."
    );
  }

  return { key, host };
}

async function fetchRapidApi<T = Record<string, unknown>>(
  path: string
): Promise<T> {
  const { key, host } = getApiConfig();
  const url = `https://${host}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: {
        "x-rapidapi-key": key,
        "x-rapidapi-host": host,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Network error contacting rail API";
    throw new RailApiError("UPSTREAM_ERROR", 502, `Upstream API unreachable: ${msg}`);
  }

  if (response.status === 429) {
    throw new RailApiError(
      "RATE_LIMITED",
      429,
      "Indian Railways API rate limit reached. Please wait a moment and try again."
    );
  }

  if (response.status === 401 || response.status === 403) {
    throw new RailApiError(
      "UPSTREAM_ERROR",
      502,
      "RapidAPI key is invalid or not subscribed to the IRCTC1 API."
    );
  }

  if (!response.ok) {
    throw new RailApiError(
      "UPSTREAM_ERROR",
      502,
      `Upstream Indian Railways API returned HTTP ${response.status}.`
    );
  }

  const json = (await response.json()) as Record<string, unknown>;
  if (json && json.status === false && typeof json.message === "string") {
    const lower = json.message.toLowerCase();
    if (lower.includes("rate") || lower.includes("limit") || lower.includes("quota")) {
      throw new RailApiError("RATE_LIMITED", 429, json.message);
    }
    if (lower.includes("not found") || lower.includes("no train") || lower.includes("invalid pnr")) {
      throw new RailApiError("NOT_FOUND", 404, json.message);
    }
    throw new RailApiError("UPSTREAM_ERROR", 502, json.message);
  }

  return json as T;
}

function asString(v: unknown, fallback = ""): string {
  if (typeof v === "string") return v.trim();
  if (typeof v === "number" && !Number.isNaN(v)) return String(v);
  return fallback;
}

function asNumber(v: unknown): number | undefined {
  if (typeof v === "number" && !Number.isNaN(v)) return v;
  if (typeof v === "string") {
    const cleaned = v.replace(/[^\d.-]/g, "");
    if (!cleaned) return undefined;
    const parsed = Number(cleaned);
    return Number.isNaN(parsed) ? undefined : parsed;
  }
  return undefined;
}

function inferCoachBuildType(raw: string): CoachBuildType {
  const upper = raw.toUpperCase();
  if (upper.includes("VANDE") || upper.includes("VB")) return "VANDE_BHARAT";
  if (upper.includes("LHB")) return "LHB";
  if (upper.includes("ICF")) return "ICF";
  return "UNKNOWN";
}

function parseAvailabilityStatus(statusRaw: string): {
  statusType: AvailabilityStatusType;
  availableCount: number;
} {
  const upper = statusRaw.toUpperCase();
  if (upper.includes("NOT AVAILABLE") || upper.includes("NOT AVBL")) {
    return { statusType: "NOT_AVAILABLE", availableCount: 0 };
  }
  if (upper.includes("AVAILABLE") || upper.startsWith("AVL") || upper.includes("CURR_AVBL")) {
    const match = upper.match(/(\d+)/);
    return {
      statusType: "AVL",
      availableCount: match ? Number(match[1]) : 1,
    };
  }
  if (upper.includes("RAC")) {
    const match = upper.match(/(\d+)/);
    return { statusType: "RAC", availableCount: match ? Number(match[1]) : 0 };
  }
  if (upper.includes("WL")) {
    return { statusType: "WL", availableCount: 0 };
  }
  if (upper.includes("REGRET")) {
    return { statusType: "REGRET", availableCount: 0 };
  }
  return { statusType: "UNKNOWN", availableCount: 0 };
}

const inFlightRequests = new Map<string, Promise<unknown>>();

function coalesce<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const promise = fn().finally(() => {
    if (inFlightRequests.get(key) === promise) {
      inFlightRequests.delete(key);
    }
  });
  inFlightRequests.set(key, promise);
  return promise;
}

function daysAheadInIst(dateStr: string): number {
  const now = new Date();
  const istString = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const today = new Date(`${istString}T00:00:00Z`);
  const target = new Date(`${dateStr}T00:00:00Z`);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

async function fetchRailyatriJson(url: string): Promise<unknown> {
  return coalesce(`ry:${url}`, async () => {
    let response: Response;
    try {
      response = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
        headers: {
          accept: "application/json",
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          referer: "https://www.railyatri.in/",
          origin: "https://www.railyatri.in",
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error contacting Railyatri";
      throw new RailApiError("UPSTREAM_ERROR", 502, `Railyatri API unreachable: ${msg}`);
    }
    if (response.status === 429) {
      throw new RailApiError("RATE_LIMITED", 429, "Railyatri API rate limit reached. Please try again shortly.");
    }
    if (!response.ok) {
      throw new RailApiError("UPSTREAM_ERROR", 502, `Railyatri API returned HTTP ${response.status}.`);
    }
    try {
      const payload = await response.json();
      if (
        payload &&
        typeof payload === "object" &&
        (payload as Record<string, unknown>).status === false
      ) {
        const message = asString((payload as Record<string, unknown>).message, "Railyatri could not return the requested data.");
        throw new RailApiError("NOT_FOUND", 404, message);
      }
      return payload;
    } catch (err) {
      if (err instanceof RailApiError) throw err;
      throw new RailApiError("UPSTREAM_ERROR", 502, "Railyatri API returned an invalid JSON response.");
    }
  });
}

const CHART_UNAVAILABLE_MESSAGE = "Live reservation chart vacancies are unavailable right now.";
const IRCTC_CHART_BASE_URL = "https://www.irctc.co.in/online-charts/api";
const IRCTC_CHART_HEADERS = {
  "Content-Type": "application/json",
  Origin: "https://railchart.in",
  Referer: "https://railchart.in/",
};

let sharedImpitClient: Impit | null = null;
function getImpitClient(): Impit {
  if (!sharedImpitClient) {
    sharedImpitClient = new Impit({
      browser: "chrome",
      timeout: 8000,
    });
  }
  return sharedImpitClient;
}

async function postIrctcChartEndpoint(
  endpoint: "trainComposition" | "vacantBerth",
  body: Record<string, unknown>,
  timeoutMs = 6000,
  attempts = 2
): Promise<{ status: number; payload: unknown }> {
  const client = getImpitClient();
  const url = `${IRCTC_CHART_BASE_URL}/${endpoint}`;
  let lastError: unknown;

  for (let i = 0; i < attempts; i++) {
    try {
      const response = await client.fetch(url, {
        method: "POST",
        headers: IRCTC_CHART_HEADERS,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await response.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { _response_text: text.slice(0, 2000) };
      }
      if (response.status < 500 || i === attempts - 1) {
        return { status: response.status, payload: parsed };
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error(CHART_UNAVAILABLE_MESSAGE);
}

async function fetchIrctcChartJson(
  endpoint: "trainComposition" | "vacantBerth" | "vacantBerthBatch" | "trainCompositionAndVacant",
  payload: Record<string, unknown>,
  timeoutMs = 18000
): Promise<Record<string, unknown>> {
  const inflightKey = `irctc:${endpoint}:${JSON.stringify(payload)}`;
  return coalesce(inflightKey, async () => {
    let wrapped: { status: number; payload: unknown };
    try {
      if (endpoint === "vacantBerthBatch") {
        const classes = Array.isArray(payload.classes) ? payload.classes.map(String) : [];
        const base = (payload.base && typeof payload.base === "object"
          ? payload.base
          : {}) as Record<string, unknown>;
        const results: Record<string, { status: number; payload: unknown }> = {};

        for (let i = 0; i < classes.length; i += 4) {
          const chunk = classes.slice(i, i + 4);
          const settled = await Promise.all(
            chunk.map(async (cls) => {
              try {
                const res = await postIrctcChartEndpoint(
                  "vacantBerth",
                  { ...base, cls },
                  Math.min(timeoutMs, 6000),
                  2
                );
                return [cls, res] as const;
              } catch (err) {
                const message = err instanceof Error ? err.message : CHART_UNAVAILABLE_MESSAGE;
                return [cls, { status: 502, payload: { error: message } }] as const;
              }
            })
          );
          for (const [cls, res] of settled) {
            results[cls] = res;
          }
        }
        wrapped = { status: 200, payload: { results } };
      } else if (endpoint === "trainCompositionAndVacant") {
        const cls = asString(payload.cls).toUpperCase();
        const compReq = {
          trainNo: payload.trainNo,
          jDate: payload.jDate,
          boardingStation: payload.boardingStation,
        };
        const compResp = await postIrctcChartEndpoint(
          "trainComposition",
          compReq,
          Math.min(timeoutMs, 3500),
          1
        );
        const compBody =
          compResp.payload && typeof compResp.payload === "object" && !Array.isArray(compResp.payload)
            ? (compResp.payload as Record<string, unknown>)
            : null;
        let vacantResult: { status: number; payload: unknown } | null = null;

        if (compResp.status === 200 && compBody && cls) {
          const chartDto =
            compBody.chartStatusResponseDto && typeof compBody.chartStatusResponseDto === "object"
              ? (compBody.chartStatusResponseDto as Record<string, unknown>)
              : {};
          const { chartType } = resolveIrctcChartState(chartDto);
          if (chartType !== undefined) {
            const vReq: Record<string, unknown> = {
              trainNo: compReq.trainNo,
              boardingStation: compReq.boardingStation,
              remoteStation:
                compBody.remote ??
                chartDto.remoteStationCode ??
                compBody.from ??
                compReq.boardingStation,
              trainSourceStation:
                compBody.from ?? compBody.trainSourceStation ?? compReq.boardingStation,
              jDate: compBody.trainStartDate ?? compReq.jDate,
              cls,
              chartType,
            };
            try {
              let vResp = await postIrctcChartEndpoint("vacantBerth", vReq, 4000, 1);
              let vBody =
                vResp.payload && typeof vResp.payload === "object" && !Array.isArray(vResp.payload)
                  ? (vResp.payload as Record<string, unknown>)
                  : null;
              const chartOneFlag = asNumber(chartDto.chartOneFlag) ?? 0;
              if (chartType === 2 && chartOneFlag > 0 && (!vBody || !Array.isArray(vBody.vbd) || vBody.vbd.length === 0)) {
                const fallbackResp = await postIrctcChartEndpoint(
                  "vacantBerth",
                  { ...vReq, chartType: 1 },
                  4000,
                  1
                );
                const fallbackBody =
                  fallbackResp.payload &&
                  typeof fallbackResp.payload === "object" &&
                  !Array.isArray(fallbackResp.payload)
                    ? (fallbackResp.payload as Record<string, unknown>)
                    : null;
                if (fallbackBody && Array.isArray(fallbackBody.vbd) && fallbackBody.vbd.length > 0) {
                  vResp = fallbackResp;
                  vBody = fallbackBody;
                }
              }
              vacantResult = vResp;
            } catch (err) {
              vacantResult = {
                status: 502,
                payload: { error: err instanceof Error ? err.message : CHART_UNAVAILABLE_MESSAGE },
              };
            }
          }
        }
        wrapped = {
          status: compResp.status,
          payload: {
            composition: compResp.payload,
            vacant: vacantResult,
          },
        };
      } else {
        wrapped = await postIrctcChartEndpoint(endpoint, payload, Math.min(timeoutMs, 8000), 2);
      }
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : CHART_UNAVAILABLE_MESSAGE;
      const friendlyMsg = rawMsg.toLowerCase().includes("timed out") || rawMsg.toLowerCase().includes("timeout")
        ? "IRCTC chart service timed out."
        : CHART_UNAVAILABLE_MESSAGE;
      throw new RailApiError("UPSTREAM_ERROR", 502, friendlyMsg);
    }

    if (wrapped.status < 200 || wrapped.status >= 300) {
      throw new RailApiError("UPSTREAM_ERROR", 502, `IRCTC chart service returned HTTP ${wrapped.status}.`);
    }
    if (!wrapped.payload || typeof wrapped.payload !== "object" || Array.isArray(wrapped.payload)) {
      throw new RailApiError("UPSTREAM_ERROR", 502, "IRCTC chart service returned an unexpected response.");
    }
    const data = wrapped.payload as Record<string, unknown>;
    if (
      endpoint !== "vacantBerthBatch" &&
      endpoint !== "trainCompositionAndVacant" &&
      data.error &&
      !Array.isArray(data.cdd) &&
      !Array.isArray(data.vbd)
    ) {
      throw new RailApiError("UPSTREAM_ERROR", 502, asString(data.error));
    }
    return data;
  });
}

function resolveIrctcChartState(chartStatus: Record<string, unknown>): {
  chartPrepared: boolean;
  chartType?: 1 | 2;
} {
  const chartOneFlag = asNumber(chartStatus.chartOneFlag) ?? 0;
  const chartTwoFlag = asNumber(chartStatus.chartTwoFlag) ?? 0;
  if (chartTwoFlag > 0) {
    return { chartPrepared: true, chartType: 2 };
  }
  if (chartOneFlag > 0) {
    return { chartPrepared: true, chartType: 1 };
  }
  return { chartPrepared: false };
}

async function fetchCachedIrctcVacantBerths(params: {
  trainNo: string;
  boardingStation: string;
  remoteStation: string;
  trainSourceStation: string;
  jDate: string;
  cls: string;
  chartType: 1 | 2;
}): Promise<Array<Record<string, unknown>>> {
  const {
    trainNo,
    boardingStation,
    remoteStation,
    trainSourceStation,
    jDate,
    cls,
    chartType,
  } = params;
  const cacheKey = `irctc:vbd:${trainNo}:${jDate}:${boardingStation}:${cls}:${chartType}`;
  const cached = await getCached<Array<Record<string, unknown>>>(cacheKey);
  if (cached) return cached;

  const payload = await fetchIrctcChartJson("vacantBerth", {
    trainNo,
    boardingStation,
    remoteStation,
    trainSourceStation,
    jDate,
    cls,
    chartType,
  });
  const entries = Array.isArray(payload.vbd)
    ? (payload.vbd as Array<Record<string, unknown>>)
    : [];
  await setCached(cacheKey, entries, 90);
  return entries;
}

async function fetchCachedIrctcVacantBerthsBatch(params: {
  trainNo: string;
  boardingStation: string;
  remoteStation: string;
  trainSourceStation: string;
  jDate: string;
  classes: string[];
  chartType: 1 | 2;
}): Promise<{ entries: Array<Record<string, unknown>>; succeededClasses: Set<string> }> {
  const {
    trainNo,
    boardingStation,
    remoteStation,
    trainSourceStation,
    jDate,
    classes,
    chartType,
  } = params;

  const entries: Array<Record<string, unknown>> = [];
  const succeededClasses = new Set<string>();
  const missingClasses: string[] = [];

  for (const cls of classes) {
    const cacheKey = `irctc:vbd:${trainNo}:${jDate}:${boardingStation}:${cls}:${chartType}`;
    const cached = await getCached<Array<Record<string, unknown>>>(cacheKey);
    if (cached) {
      entries.push(...cached);
      succeededClasses.add(cls);
    } else {
      missingClasses.push(cls);
    }
  }

  if (missingClasses.length > 0) {
    try {
      const batchRes = await fetchIrctcChartJson("vacantBerthBatch", {
        classes: missingClasses,
        base: {
          trainNo,
          boardingStation,
          remoteStation,
          trainSourceStation,
          jDate,
          chartType,
        },
      });
      const resultsMap = (batchRes.results ?? {}) as Record<
        string,
        { status?: number; payload?: Record<string, unknown> }
      >;
      for (const cls of missingClasses) {
        const item = resultsMap[cls];
        const status = item?.status ?? 502;
        const payload = item?.payload ?? {};
        if (status >= 200 && status < 300 && Array.isArray(payload.vbd)) {
          const vbd = payload.vbd as Array<Record<string, unknown>>;
          entries.push(...vbd);
          succeededClasses.add(cls);
          const cacheKey = `irctc:vbd:${trainNo}:${jDate}:${boardingStation}:${cls}:${chartType}`;
          await setCached(cacheKey, vbd, 90);
        }
      }
    } catch {
      // Leave missingClasses out of succeededClasses so composition doesn't poison cache with 0
    }
  }

  return { entries, succeededClasses };
}

function resolveStationSequence(
  routeInfo?: TrainRouteResponse,
  fallbackOrder?: string[]
): string[] {
  if (routeInfo && routeInfo.stops.length > 0) {
    const seq = routeInfo.stops
      .map((s) => s.stationCode.trim().toUpperCase())
      .filter(Boolean);
    if (seq.length > 0) return seq;
  }
  return fallbackOrder ?? [];
}

function evaluateVacantSegmentMatch(params: {
  fromCode: string;
  toCode?: string;
  segmentStart: string;
  segmentEnd: string;
  stationOrder: string[];
}): { coversJourney: boolean; overlapsJourney: boolean } {
  const { fromCode, toCode, segmentStart, segmentEnd, stationOrder } = params;
  if (!segmentStart || !segmentEnd) {
    return { coversJourney: false, overlapsJourney: false };
  }

  const boardIdx = stationOrder.indexOf(fromCode);
  const destIdx = toCode ? stationOrder.indexOf(toCode) : -1;
  const segStartIdx = stationOrder.indexOf(segmentStart);
  const segEndIdx = stationOrder.indexOf(segmentEnd);

  if (boardIdx >= 0 && segStartIdx >= 0 && segEndIdx >= 0) {
    if (toCode && destIdx > boardIdx) {
      return {
        coversJourney: segStartIdx <= boardIdx && segEndIdx >= destIdx,
        overlapsJourney: segStartIdx < destIdx && segEndIdx > boardIdx,
      };
    }
    if (!toCode) {
      return {
        coversJourney: segStartIdx <= boardIdx && segEndIdx > boardIdx,
        overlapsJourney: segEndIdx > boardIdx,
      };
    }
  }

  const exactMatch =
    segmentStart === fromCode && (!toCode || segmentEnd === toCode);
  return {
    coversJourney: exactMatch,
    overlapsJourney:
      segmentStart === fromCode || (Boolean(toCode) && segmentEnd === toCode),
  };
}

function summarizeVacantEntriesByCoach(params: {
  entries: Array<Record<string, unknown>>;
  fromCode: string;
  toCode?: string;
  stationOrder: string[];
}): Map<
  string,
  {
    fullSeats: number[];
    splitSeats: number[];
    details: VacantBerthSegment[];
    splitOrigins: string[];
  }
> {
  const { entries, fromCode, toCode, stationOrder } = params;
  const grouped = new Map<
    string,
    {
      fullSet: Set<number>;
      overlapSet: Set<number>;
      origins: Set<string>;
      detailMap: Map<string, VacantBerthSegment>;
    }
  >();

  for (const entry of entries) {
    const coachId = asString(entry.coachName ?? entry.coach).toUpperCase();
    const berthNumber = asNumber(
      entry.berthNumber ?? entry.berthNo ?? entry.seatNumber
    );
    if (!coachId || typeof berthNumber !== "number" || berthNumber <= 0) {
      continue;
    }

    const segmentStart = asString(entry.from).toUpperCase();
    const segmentEnd = asString(entry.to).toUpperCase();
    const { coversJourney, overlapsJourney } = evaluateVacantSegmentMatch({
      fromCode,
      toCode,
      segmentStart,
      segmentEnd,
      stationOrder,
    });
    if (!coversJourney && !overlapsJourney) continue;

    let bucket = grouped.get(coachId);
    if (!bucket) {
      bucket = {
        fullSet: new Set<number>(),
        overlapSet: new Set<number>(),
        origins: new Set<string>(),
        detailMap: new Map<string, VacantBerthSegment>(),
      };
      grouped.set(coachId, bucket);
    }

    if (coversJourney) {
      bucket.fullSet.add(berthNumber);
    } else if (overlapsJourney) {
      bucket.overlapSet.add(berthNumber);
      if (segmentStart) bucket.origins.add(segmentStart);
    }

    const detailKey = `${berthNumber}:${segmentStart}:${segmentEnd}`;
    const existing = bucket.detailMap.get(detailKey);
    if (!existing || (!existing.coversJourney && coversJourney)) {
      const rawBerthCode = asString(entry.berthCode).trim();
      bucket.detailMap.set(detailKey, {
        berthNumber,
        coachId,
        from: segmentStart,
        to: segmentEnd,
        berthCode: rawBerthCode || undefined,
        coversJourney,
      });
    }
  }

  const out = new Map<
    string,
    {
      fullSeats: number[];
      splitSeats: number[];
      details: VacantBerthSegment[];
      splitOrigins: string[];
    }
  >();
  for (const [coachId, bucket] of grouped.entries()) {
    const fullSeats = [...bucket.fullSet].sort((a, b) => a - b);
    const splitSeats = [...bucket.overlapSet]
      .filter((s) => !bucket.fullSet.has(s))
      .sort((a, b) => a - b);
    const details = [...bucket.detailMap.values()].sort((a, b) => {
      if (a.coversJourney !== b.coversJourney) return a.coversJourney ? -1 : 1;
      if (a.berthNumber !== b.berthNumber) return a.berthNumber - b.berthNumber;
      return a.from.localeCompare(b.from);
    });
    out.set(coachId, {
      fullSeats,
      splitSeats,
      details,
      splitOrigins: [...bucket.origins].sort(),
    });
  }
  return out;
}

function buildCoachVacancyRecord(params: {
  summaryByCoach: Map<
    string,
    {
      fullSeats: number[];
      splitSeats: number[];
      details: VacantBerthSegment[];
      splitOrigins: string[];
    }
  >;
  knownCoachIds: string[];
}): Record<string, CoachVacancyBreakdown> {
  const out: Record<string, CoachVacancyBreakdown> = {};
  for (const cid of params.knownCoachIds) {
    const s = params.summaryByCoach.get(cid);
    out[cid] = {
      fullSeats: s?.fullSeats ?? [],
      splitSeats: s?.splitSeats ?? [],
      vacantBerthDetails: s?.details ?? [],
      splitOrigins: s?.splitOrigins ?? [],
    };
  }
  for (const [cid, s] of params.summaryByCoach.entries()) {
    if (!out[cid]) {
      out[cid] = {
        fullSeats: s.fullSeats,
        splitSeats: s.splitSeats,
        vacantBerthDetails: s.details,
        splitOrigins: s.splitOrigins,
      };
    }
  }
  return out;
}

function findArrayPayload(payload: unknown, depth = 0): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object" || depth > 4) return [];
  const record = payload as Record<string, unknown>;
  for (const key of ["trains", "train_between_stations", "train_list", "trainList", "stations", "station_list", "city_station", "items", "results", "result", "data", "response"]){
    const candidate = record[key];
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object") {
      const nested = findArrayPayload(candidate, depth + 1);
      if (nested.length) return nested;
    }
  }
  return [];
}

async function getTrainStationOrder(trainNo: string, date: string): Promise<string[]> {
  const cacheKey = `station-order:${trainNo}:${date}`;
  const cached = await getCached<string[]>(cacheKey);
  if (cached) return cached;

  const payload = await fetchConfirmTktSchedule(trainNo, date);
  if (!payload || typeof payload !== "object") return [];
  const root = payload as Record<string, unknown>;
  const schedule = Array.isArray(root.Schedule)
    ? root.Schedule
    : Array.isArray(root.schedule)
    ? root.schedule
    : [];
  const stationCodes: string[] = [];
  for (const stop of schedule) {
    if (!stop || typeof stop !== "object") continue;
    const row = stop as Record<string, unknown>;
    const intermediateStops = Array.isArray(row.intermediateStations)
      ? row.intermediateStations
      : [];
    for (const intermediate of intermediateStops) {
      if (!intermediate || typeof intermediate !== "object") continue;
      const code = asString((intermediate as Record<string, unknown>).StationCode).toUpperCase();
      if (code && stationCodes[stationCodes.length - 1] !== code) stationCodes.push(code);
    }
    const code = asString(row.StationCode ?? row.stationCode ?? row.code).toUpperCase();
    if (code && stationCodes[stationCodes.length - 1] !== code) stationCodes.push(code);
  }
  if (stationCodes.length > 0) await setCached(cacheKey, stationCodes, 86400);
  return stationCodes;
}

function normalizeRailyatriDate(value: unknown): string {
  const raw = asString(value);
  const dmy = raw.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  return "";
}

function findAvailabilityRow(
  payload: unknown,
  targetDate: string,
  classCode: string,
  depth = 0
): Record<string, unknown> | undefined {
  if (depth > 5 || !payload || typeof payload !== "object") return undefined;
  if (Array.isArray(payload)) {
    for (const item of payload) {
      const found = findAvailabilityRow(item, targetDate, classCode, depth + 1);
      if (found) return found;
    }
    return undefined;
  }
  const row = payload as Record<string, unknown>;
  const classStatusKey = Object.keys(row).find((key) => key.toUpperCase() === `CLASS - ${classCode}`);
  const statusKeys = ["current_status", "availability_status", "availablity_status", "status", "availability", "availibility", "avail_status", "seat_avl_text"];
  const hasAvailability = statusKeys.some((key) => {
    const value = row[key];
    if (value === undefined || value === null || typeof value === "object") return false;
    const text = String(value).trim().toLowerCase();
    return text.length > 0 && !["success", "ok", "true", "1"].includes(text);
  });
  const rowDate = normalizeRailyatriDate(
    row.availablity_date ?? row.availability_date ?? row["Date (DD-MM-YYYY)"]
  );
  if ((hasAvailability || classStatusKey) && (!rowDate || rowDate === targetDate)) return row;
  for (const value of Object.values(row)) {
    const found = findAvailabilityRow(value, targetDate, classCode, depth + 1);
    if (found) return found;
  }
  return undefined;
}

export async function searchStations(
  query: string
): Promise<{ data: StationResult[]; cached: boolean }> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    throw new RailApiError(
      "INVALID_INPUT",
      400,
      "Station search query must be at least 2 characters."
    );
  }

  const cacheKey = `stations:v2:${trimmed.toLowerCase()}`;
  const cached = await getCached<StationResult[]>(cacheKey);
  if (cached) return { data: cached, cached: true };

  const stationUrl = new URL("https://api.railyatri.in/api/common_city_station_search.json");
  stationUrl.search = new URLSearchParams({
    q: trimmed,
    hide_city: "true",
    user_id: process.env.RAILYATRI_USER_ID?.trim() || "cfa0b168ca73f36a53fedf71072800df",
  }).toString();
  const payload = await fetchRailyatriJson(stationUrl.toString());

  const list = findArrayPayload(payload);
  const normalized: StationResult[] = list
    .map((item) => {
      const row = item as Record<string, unknown>;
      const code = asString(row.code ?? row.station_code ?? row.stationCode ?? row.stnCode).toUpperCase();
      const name = asString(row.name ?? row.station_name ?? row.stationName ?? row.stnName ?? row.label);
      const city = asString(row.city ?? row.city_name) || undefined;
      const state = asString(row.state ?? row.state_name) || undefined;
      return { code, name, city, state };
    })
    .filter((s) => s.code.length > 0 && s.name.length > 0);

  await setCached(cacheKey, normalized, 3600);
  return { data: normalized, cached: false };
}

export async function searchTrains(params: {
  from: string;
  fromName?: string;
  to: string;
  toName?: string;
  date: string;
  quota: QuotaCode;
}): Promise<{ data: TrainSearchItem[]; cached: boolean }> {
  const from = params.from.trim().toUpperCase();
  const to = params.to.trim().toUpperCase();
  const date = params.date.trim();

  if (!from || !to || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new RailApiError(
      "INVALID_INPUT",
      400,
      "Provide valid 'from', 'to' station codes and 'date' in YYYY-MM-DD format."
    );
  }

  const fromName = params.fromName?.trim() || from;
  const toName = params.toName?.trim() || to;
  const cacheKey = `trains:v4:${from}:${fromName.toUpperCase()}:${to}:${toName.toUpperCase()}:${date}:${params.quota}`;
  const cached = await getCached<TrainSearchItem[]>(cacheKey);
  if (cached) return { data: cached, cached: true };

  const [year, month, day] = date.split("-");
  const railDate = `${Number(day)}-${Number(month)}-${year}`;
  const searchUrl = new URL(
    "https://trainticketapi.railyatri.in/api/trains-between-station-with-sa.json"
  );
  searchUrl.search = new URLSearchParams({
    from,
    to,
    dateOfJourney: railDate,
    action: "train_between_station",
    controller: "train_ticket_tbs",
    device_type_id: "6",
    from_code: from,
    from_name: fromName.toUpperCase(),
    journey_date: railDate,
    journey_quota: params.quota,
    to_code: to,
    to_name: toName.toUpperCase(),
  }).toString();
  const payload = await fetchRailyatriJson(searchUrl.toString());

  const list = findArrayPayload(payload);
  const trains: TrainSearchItem[] = list
    .map((item) => {
      const row = item as Record<string, unknown>;
      const trainNumber = asString(row.train_number ?? row.train_no ?? row.trainNo ?? row.trainNumber);
      const trainName = asString(row.train_name ?? row.trainName ?? row.name);
      const trainFromCode = asString(row.from_station_code ?? row.from_code ?? row.from, from).toUpperCase();
      const trainFromName = asString(row.from_station_name ?? row.from_name ?? row.fromStnName, fromName);
      const trainToCode = asString(row.to_station_code ?? row.to_code ?? row.to, to).toUpperCase();
      const trainToName = asString(row.to_station_name ?? row.to_name ?? row.toStnName, toName);
      const departureTime = asString(row.from_std ?? row.src_departure_time ?? row.departureTime ?? row.std, "--:--");
      const arrivalTime = asString(row.to_sta ?? row.dst_arrival_time ?? row.arrivalTime ?? row.sta, "--:--");
      const duration = asString(row.duration ?? row.travel_time, "--");

      const runDaysRaw = row.run_days ?? row.runningDays;
      const runDays = Array.isArray(runDaysRaw)
        ? runDaysRaw.map((d) => asString(d)).filter(Boolean)
        : [];

      const classesRaw = row.class_type ?? row.classes ?? row.avaiblityClass ?? row.available_classes ?? row.class_code;
      const classes = (Array.isArray(classesRaw)
        ? classesRaw
        : typeof classesRaw === "string"
        ? classesRaw.split(/[|,\s]+/)
        : classesRaw && typeof classesRaw === "object"
        ? Object.keys(classesRaw as Record<string, unknown>)
        : [])
        .map((c) => {
          if (c && typeof c === "object") {
            const item = c as Record<string, unknown>;
            return asString(item.coach_type ?? item.class_code ?? item.class_type ?? item.class ?? item.code).toUpperCase();
          }
          return asString(c).toUpperCase();
        })
        .filter((c) => /^[A-Z0-9]{2,3}$/.test(c));

      const classEntries = Array.isArray(classesRaw) ? classesRaw : [];
      const ldClasses: string[] = [];
      const ssClasses: string[] = [];
      let hasPerClassLdFlag = false;
      let hasPerClassSsFlag = false;

      for (const entry of classEntries) {
        if (!entry || typeof entry !== "object") continue;
        const item = entry as Record<string, unknown>;
        const code = asString(item.coach_type ?? item.class_code ?? item.class_type ?? item.class ?? item.code).toUpperCase();
        if (!/^[A-Z0-9]{2,3}$/.test(code)) continue;
        if (typeof item.ld_quota === "boolean") {
          hasPerClassLdFlag = true;
          if (item.ld_quota) ldClasses.push(code);
        }
        if (typeof item.ss_quota === "boolean") {
          hasPerClassSsFlag = true;
          if (item.ss_quota) ssClasses.push(code);
        }
      }

      const tatkalEligibleClasses = classes.filter(
        (code) => code !== "1A" && code !== "EC"
      );
      const hasTatkal = row.show_tatkal_btn === true && tatkalEligibleClasses.length > 0;
      const hasLadies =
        ldClasses.length > 0 || (row.ld_quota === true && !hasPerClassLdFlag);
      const hasSeniorCitizen =
        ssClasses.length > 0 || (row.ss_quota === true && !hasPerClassSsFlag);

      const availableQuotas: QuotaCode[] = ["GN"];
      if (hasTatkal) availableQuotas.push("TQ");
      if (hasLadies) availableQuotas.push("LD");
      if (hasSeniorCitizen) availableQuotas.push("SS");

      const quotaClasses: Partial<Record<QuotaCode, string[]>> = {
        GN: classes,
      };
      if (hasTatkal) {
        quotaClasses.TQ = tatkalEligibleClasses;
        quotaClasses.PT = tatkalEligibleClasses;
      }
      if (ldClasses.length > 0) {
        quotaClasses.LD = ldClasses;
      } else if (hasLadies) {
        quotaClasses.LD = classes;
      }
      if (ssClasses.length > 0) {
        quotaClasses.SS = ssClasses;
      } else if (hasSeniorCitizen) {
        quotaClasses.SS = classes;
      }

      const typeHint = [
        asString(row.train_type),
        asString(row.coach_type),
        trainName,
      ].join(" ");

      const coachType = inferCoachBuildType(typeHint);

      return {
        trainNumber,
        trainName,
        fromCode: trainFromCode,
        fromName: trainFromName,
        toCode: trainToCode,
        toName: trainToName,
        departureTime,
        arrivalTime,
        duration,
        trainSource: asString(row.train_src ?? row.train_source, from).toUpperCase(),
        dDay: asNumber(row.d_day),
        runDays,
        coachType,
        classes,
        availableQuotas,
        quotaClasses: Object.keys(quotaClasses).length > 0 ? quotaClasses : undefined,
        availabilityByClass: {},
      };
    })
    .filter((t) => t.trainNumber.length > 0);

  await setCached(cacheKey, trains, 300);
  return { data: trains, cached: false };
}

async function fetchRailWiseJson(url: string): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      headers: {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        accept: "application/json",
        referer: "https://railwise.in/",
        origin: "https://railwise.in",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error contacting RailWise";
    throw new RailApiError("UPSTREAM_ERROR", 502, `RailWise API unreachable: ${msg}`);
  }

  if (response.status === 429) {
    throw new RailApiError("RATE_LIMITED", 429, "RailWise API rate limit reached. Please wait a moment.");
  }

  if (response.status === 404) {
    throw new RailApiError("NOT_FOUND", 404, "Train record not found on RailWise.");
  }

  if (!response.ok) {
    throw new RailApiError("UPSTREAM_ERROR", 502, `RailWise API returned HTTP ${response.status}.`);
  }

  const payload = (await response.json()) as Record<string, unknown>;
  if (payload && typeof payload.error === "string") {
    throw new RailApiError("UPSTREAM_ERROR", 502, payload.error);
  }
  return payload;
}

export async function getTrainRoute(
  trainNo: string
): Promise<{ data: TrainRouteResponse; cached: boolean }> {
  const cleanTrain = trainNo.trim();
  if (!/^\d{4,5}$/.test(cleanTrain)) {
    throw new RailApiError("INVALID_INPUT", 400, "Enter a valid 4 or 5-digit train number.");
  }

  const cacheKey = `railwise:route:${cleanTrain}`;
  const cached = await getCached<TrainRouteResponse>(cacheKey);
  if (cached) return { data: cached, cached: true };

  return coalesce(cacheKey, async () => {
    const payload = await fetchRailWiseJson(
      `https://railwise.in/api/core/train-route?train_no=${encodeURIComponent(cleanTrain)}`
    );

    const stopsRaw = Array.isArray(payload.stops) ? payload.stops : [];
    if (!payload.train_no && stopsRaw.length === 0) {
      throw new RailApiError(
        "NOT_FOUND",
        404,
        `No train route found for train ${cleanTrain}.`
      );
    }

    const stops: TrainRouteStop[] = stopsRaw
      .map((item): TrainRouteStop | null => {
        const row = item as Record<string, unknown>;
        const stationCode = asString(row.station_code).toUpperCase();
        if (!stationCode) return null;
        return {
          stopSequence: asNumber(row.stop_sequence) ?? 0,
          stationCode,
          stationName: asString(row.station_name, stationCode),
          arrivalTime: row.arrival_time ? asString(row.arrival_time) : null,
          departureTime: row.departure_time ? asString(row.departure_time) : null,
          dayCount: asNumber(row.day_count) ?? 1,
          distanceKm: asNumber(row.distance) ?? 0,
          isHalt: asString(row.station_status).toUpperCase() === "N",
          platform: row.platform ? asString(row.platform) : undefined,
        };
      })
      .filter((s): s is TrainRouteStop => s !== null);

    const runningDaysRaw = asString(payload.running_days);
    const runningDays = runningDaysRaw
      ? runningDaysRaw.split(",").map((d) => d.trim().toUpperCase()).filter(Boolean)
      : [];

    const result: TrainRouteResponse = {
      trainNumber: asString(payload.train_no, cleanTrain),
      trainName: asString(payload.train_name, `Train ${cleanTrain}`),
      trainType: asString(payload.train_type, "EXPRESS"),
      sourceCode: asString(payload.source_station).toUpperCase(),
      sourceName: asString(payload.source_name),
      destinationCode: asString(payload.destination_station).toUpperCase(),
      destinationName: asString(payload.destination_name),
      runningDays,
      totalStops: asNumber(payload.total_stops) ?? stops.length,
      totalHalts:
        asNumber(payload.total_halts) ?? stops.filter((s) => s.isHalt).length,
      totalDistanceKm: asNumber(payload.total_distance) ?? 0,
      returnTrain: asString(payload.return_train) || undefined,
      stops,
    };

    await setCached(cacheKey, result, 3600);
    return { data: result, cached: false };
  });
}

export async function getTrainComposition(params: {
  trainNo: string;
  date?: string;
  boardingStation?: string;
  toStation?: string;
  skipBatchVacancies?: boolean;
}): Promise<{ data: TrainCompositionResponse; cached: boolean }> {
  const cleanTrain = params.trainNo.trim();
  const date = params.date?.trim() ?? "";
  const boardingStation = params.boardingStation?.trim().toUpperCase() ?? "";
  const toStation = params.toStation?.trim().toUpperCase() ?? "";
  const skipBatchVacancies = Boolean(params.skipBatchVacancies);
  if (!/^\d{4,5}$/.test(cleanTrain)) {
    throw new RailApiError("INVALID_INPUT", 400, "Provide a valid 4 or 5-digit train number.");
  }

  const hasChartLookupContext =
    /^\d{4}-\d{2}-\d{2}$/.test(date) && boardingStation.length > 0;
  const fullCacheKey = hasChartLookupContext
    ? `composition:combined:v3:${cleanTrain}:${date}:${boardingStation}:${toStation}`
    : `composition:railwise:v2:${cleanTrain}`;
  const cached = await getCached<TrainCompositionResponse>(fullCacheKey);
  if (cached) return { data: cached, cached: true };

  const inflightKey = skipBatchVacancies ? `${fullCacheKey}:nobatch` : fullCacheKey;
  return coalesce(inflightKey, async () => {

  // Fetch RailWise coach positions + train route metadata in parallel
  const [rwCoachOutcome, rwRouteOutcome, irctcOutcome] = await Promise.allSettled([
    fetchRailWiseJson(
      `https://railwise.in/api/core/coach-positions?train=${encodeURIComponent(cleanTrain)}`
    ),
    getTrainRoute(cleanTrain),
    hasChartLookupContext
      ? fetchIrctcChartJson("trainComposition", {
          trainNo: cleanTrain,
          jDate: date,
          boardingStation,
        })
      : Promise.resolve(null),
  ]);

  const routeInfo =
    rwRouteOutcome.status === "fulfilled" ? rwRouteOutcome.value.data : undefined;

  // Build IRCTC coach map (for vacantBerths & chartPrepared enrichment when available)
  const irctcFetchFailed = hasChartLookupContext && irctcOutcome.status === "rejected";
  const irctcPayload =
    irctcOutcome.status === "fulfilled" && irctcOutcome.value
      ? irctcOutcome.value
      : null;
  const irctcEntries = Array.isArray(irctcPayload?.cdd) ? irctcPayload.cdd : [];
  const irctcCoachMap = new Map<
    string,
    { classCode?: string; coachType: CoachBuildType; vacantBerths?: number; position?: number }
  >();
  for (const entry of irctcEntries) {
    const row = entry as Record<string, unknown>;
    const id = asString(row.coachName ?? row.coachId ?? row.coach).toUpperCase();
    if (!id) continue;
    irctcCoachMap.set(id, {
      classCode: asString(row.classCode ?? row.class_code).toUpperCase() || undefined,
      coachType: inferCoachBuildType(asString(row.coachType ?? row.coach_type)),
      vacantBerths: asNumber(row.vacantBerths ?? row.vacant_berths),
      position: asNumber(row.positionFromEngine ?? row.position ?? row.pos),
    });
  }

  let coaches: CoachCompositionItem[] = [];

  if (rwCoachOutcome.status === "fulfilled") {
    const rwPayload = rwCoachOutcome.value;
    const rwList = Array.isArray(rwPayload.coaches) ? rwPayload.coaches : [];
    coaches = rwList
      .map((entry, idx) => {
        const row = entry as Record<string, unknown>;
        const coachId = asString(row.coachCode ?? row.coachId ?? row.coach).toUpperCase();
        if (!coachId) return null;
        const position = asNumber(row.position) ?? idx + 1;
        const irctcMeta = irctcCoachMap.get(coachId);
        const classified = classifyCoachCode(coachId, irctcMeta?.classCode);
        return {
          position,
          coachId,
          classCode: classified.classCode,
          category: classified.category,
          isReservable: classified.isReservable,
          coachType: irctcMeta?.coachType ?? "UNKNOWN",
          vacantBerths: irctcMeta?.vacantBerths,
        } satisfies CoachCompositionItem;
      })
      .filter((c): c is NonNullable<typeof c> => c !== null)
      .sort((a, b) => a.position - b.position);
  }

  // Fallback to IRCTC coach list if RailWise had no record for this train
  if (coaches.length === 0 && irctcEntries.length > 0) {
    coaches = irctcEntries
      .map((entry, idx) => {
        const row = entry as Record<string, unknown>;
        const coachId = asString(row.coachName ?? row.coachId ?? row.coach).toUpperCase();
        if (!coachId) return null;
        const rawPos = asNumber(row.positionFromEngine ?? row.position ?? row.pos);
        const position = rawPos !== undefined && rawPos > 0 ? rawPos : idx + 1;
        const classified = classifyCoachCode(
          coachId,
          asString(row.classCode ?? row.class_code)
        );
        return {
          position,
          coachId,
          classCode: classified.classCode,
          category: classified.category,
          isReservable: classified.isReservable,
          coachType: inferCoachBuildType(asString(row.coachType ?? row.coach_type)),
          vacantBerths: asNumber(row.vacantBerths ?? row.vacant_berths),
        } satisfies CoachCompositionItem;
      })
      .filter((c): c is NonNullable<typeof c> => c !== null)
      .sort((a, b) => a.position - b.position);
  }

  if (coaches.length === 0) {
    throw new RailApiError(
      "NOT_FOUND",
      404,
      `No coach position data returned for train ${cleanTrain}.`
    );
  }

  const trainName =
    routeInfo?.trainName || asString(irctcPayload?.trainName) || undefined;
  const trainType = routeInfo?.trainType;
  const inferredFromTrain = inferCoachBuildType(
    `${trainName ?? ""} ${trainType ?? ""}`
  );
  const detectedType =
    inferredFromTrain !== "UNKNOWN"
      ? inferredFromTrain
      : coaches.find((c) => c.coachType !== "UNKNOWN")?.coachType ?? "UNKNOWN";

  const chartStatus = (irctcPayload?.chartStatusResponseDto ?? {}) as Record<string, unknown>;
  const { chartPrepared, chartType: activeChartType } = irctcPayload
    ? resolveIrctcChartState(chartStatus)
    : { chartPrepared: undefined, chartType: undefined };

  const trainStartDate = asString(irctcPayload?.trainStartDate) || (date || undefined);
  const trainSourceStation =
    asString(irctcPayload?.from ?? irctcPayload?.trainSourceStation).toUpperCase() ||
    routeInfo?.sourceCode ||
    undefined;
  const remoteStation =
    asString(irctcPayload?.remote ?? chartStatus.remoteStationCode).toUpperCase() ||
    undefined;

  // Put per-coach vacant berth counts onto every reservable coach according to boarding station (+ optional destination)
  let allVacantClassesLoaded = true;
  let coachVacancies: Record<string, CoachVacancyBreakdown> | undefined;
  if (!skipBatchVacancies && chartPrepared && activeChartType && hasChartLookupContext && trainStartDate) {
    const reservableClasses = [
      ...new Set(
        coaches
          .filter((c) => c.isReservable && c.classCode)
          .map((c) => c.classCode.toUpperCase())
      ),
    ].slice(0, 6);

    if (reservableClasses.length > 0) {
      const { entries: allEntries, succeededClasses } =
        await fetchCachedIrctcVacantBerthsBatch({
          trainNo: cleanTrain,
          boardingStation,
          remoteStation: remoteStation ?? trainSourceStation ?? boardingStation,
          trainSourceStation: trainSourceStation ?? boardingStation,
          jDate: trainStartDate,
          classes: reservableClasses,
          chartType: activeChartType,
        });

      allVacantClassesLoaded = succeededClasses.size === reservableClasses.length;

      if (succeededClasses.size > 0) {
        let stationOrder = resolveStationSequence(routeInfo);
        if (stationOrder.length === 0) {
          try {
            stationOrder = await getTrainStationOrder(cleanTrain, trainStartDate);
          } catch {
            stationOrder = [];
          }
        }
        const summaryByCoach = summarizeVacantEntriesByCoach({
          entries: allEntries,
          fromCode: boardingStation,
          toCode: toStation || undefined,
          stationOrder,
        });

        const checkedCoachIds: string[] = [];
        coaches = coaches.map((coach) => {
          const clsUpper = coach.classCode.toUpperCase();
          if (!coach.isReservable || !succeededClasses.has(clsUpper)) {
            return coach;
          }
          const upperId = coach.coachId.toUpperCase();
          checkedCoachIds.push(upperId);
          const summary = summaryByCoach.get(upperId);
          if (!summary) {
            return { ...coach, vacantBerths: 0, splitVacantBerths: 0 };
          }
          return {
            ...coach,
            vacantBerths: summary.fullSeats.length,
            splitVacantBerths: summary.splitSeats.length,
          };
        });
        coachVacancies = buildCoachVacancyRecord({
          summaryByCoach,
          knownCoachIds: checkedCoachIds,
        });
      }
    }
  }

  const result: TrainCompositionResponse = {
    trainNumber: cleanTrain,
    trainName,
    trainType,
    coachType: detectedType,
    coaches,
    source: "chalorail_live",
    trainStartDate,
    trainSourceStation,
    destinationStation: routeInfo?.destinationCode || undefined,
    remoteStation,
    chartPrepared,
    chartType: activeChartType,
    vacantBoardedFrom: boardingStation || undefined,
    vacantToStation: toStation || undefined,
    coachVacancies,
  };

  if (!skipBatchVacancies && !irctcFetchFailed && (!chartPrepared || allVacantClassesLoaded)) {
    await setCached(fullCacheKey, result, chartPrepared ? 90 : hasChartLookupContext ? 300 : 1800);
  }
  return { data: result, cached: false };
  });
}

function extractRailErrorInfo(err: unknown, fallbackMessage: string): {
  message: string;
  code: RailErrorCode;
  status: number;
} {
  if (err instanceof RailApiError) {
    return { message: err.message, code: err.code, status: err.status };
  }
  return {
    message: err instanceof Error ? err.message : fallbackMessage,
    code: "UPSTREAM_ERROR",
    status: 502,
  };
}

function parseSettledAvailabilityOutcome(
  outcome: PromiseSettledResult<unknown>,
  date: string,
  classCode: string
): {
  targetRow?: Record<string, unknown>;
  upstreamError?: string;
  errorCode?: RailErrorCode;
  errorStatus?: number;
} {
  if (outcome.status === "fulfilled") {
    const availPayload = outcome.value;
    const upstreamError =
      availPayload && typeof availPayload === "object"
        ? asString((availPayload as Record<string, unknown>).error) || undefined
        : undefined;
    return {
      targetRow: findAvailabilityRow(availPayload, date, classCode),
      upstreamError,
    };
  }
  const info = extractRailErrorInfo(outcome.reason, "Availability lookup failed.");
  return {
    upstreamError: info.message,
    errorCode: info.code,
    errorStatus: info.status,
  };
}

/**
 * Queries ConfirmTkt availability endpoints as a real-data fallback
 * when RailYatri returns no matching date row or fails in serverless runtimes.
 */
async function fetchConfirmTktAvailabilityRow(params: {
  trainNo: string;
  fromCode: string;
  toCode: string;
  date: string;
  classCode: string;
  quota: QuotaCode;
}): Promise<Record<string, unknown> | undefined> {
  if (process.env.CONFIRMTKT_API_KEY?.trim()) {
    try {
      const direct = await fetchConfirmTktAvailability({
        trainNo: params.trainNo,
        from: params.fromCode,
        to: params.toCode,
        date: params.date,
        classCode: params.classCode,
        quota: params.quota,
      });
      if (direct.statusText && direct.statusText !== "UNKNOWN") {
        return {
          current_status: direct.statusText,
          ticket_fare: direct.fare,
          confirm_probability: direct.prediction,
          confirm_probability_percent: direct.predictionPercentage,
        };
      }
    } catch {
      // Fall through to keyless monthly availability lookup
    }
  }

  try {
    const monthly = await fetchConfirmTktMonthlyAvailability({
      trainNo: params.trainNo,
      from: params.fromCode,
      to: params.toCode,
      date: params.date,
      classes: [params.classCode],
      quota: params.quota,
    });
    if (!Array.isArray(monthly)) return undefined;

    for (const item of monthly) {
      if (!item || typeof item !== "object") continue;
      const record = item as Record<string, unknown>;
      const classEntryRaw =
        record[params.classCode] ??
        Object.entries(record).find(([k]) => k.toUpperCase() === params.classCode)?.[1];
      if (!classEntryRaw || typeof classEntryRaw !== "object") continue;

      const entry = classEntryRaw as Record<string, unknown>;
      const doj = asString(entry.Doj ?? entry.doj);
      if (doj && !doj.startsWith(params.date)) continue;

      const status = asString(entry.CurrentStatus ?? entry.currentStatus ?? entry.Status);
      if (!status || /^UNKNOWN$/i.test(status)) continue;

      return {
        current_status: status,
        ticket_fare: asNumber(entry.Fare ?? entry.fare),
        confirm_probability: asString(entry.Prediction ?? entry.prediction) || undefined,
        confirm_probability_percent: asNumber(entry.PredictionPercentage ?? entry.predictionPercentage),
      };
    }
  } catch {
    // Fallback exhausted
  }

  return undefined;
}

export async function getCoachAvailability(params: {
  trainNo: string;
  coachId: string;
  classCode: string;
  date: string;
  fromCode: string;
  toCode: string;
  quota: QuotaCode;
  trainSource?: string;
  dDay?: number;
  summaryOnly?: boolean;
}): Promise<{ data: CoachAvailabilityResponse; cached: boolean }> {
  const trainNo = params.trainNo.trim();
  const coachId = params.coachId.trim().toUpperCase();
  const classCode = params.classCode.trim().toUpperCase();
  const fromCode = params.fromCode.trim().toUpperCase();
  const toCode = params.toCode.trim().toUpperCase();
  const date = params.date.trim();
  const quota = params.quota;
  const trainSource = params.trainSource?.trim().toUpperCase() || fromCode;
  const dDay = Number.isFinite(params.dDay) ? Math.max(0, Math.min(7, Math.trunc(params.dDay!))) : 2;
  const summaryOnly = Boolean(params.summaryOnly);

  if (!trainNo || !classCode || !fromCode || !toCode || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new RailApiError(
      "INVALID_INPUT",
      400,
      "Missing or invalid parameters for availability lookup (trainNo, class, from, to, date)."
    );
  }

  const fullKey = `avail:v3:${trainNo}:${coachId}:${classCode}:${fromCode}:${toCode}:${date}:${quota}:${trainSource}:${dDay}`;
  const fullCached = await getCached<CoachAvailabilityResponse>(fullKey);
  if (fullCached) return { data: fullCached, cached: true };

  const cacheKey = summaryOnly ? `avail:summary:v3:${trainNo}:${coachId}:${classCode}:${fromCode}:${toCode}:${date}:${quota}:${trainSource}:${dDay}` : fullKey;
  if (summaryOnly) {
    const summaryCached = await getCached<CoachAvailabilityResponse>(cacheKey);
    if (summaryCached) return { data: summaryCached, cached: true };
  }

  return coalesce(cacheKey, async () => {
  const [year, month, day] = date.split("-");
  const railDate = `${Number(year)}-${Number(month)}-${Number(day)}`;
  const availabilityUrl = new URL(
    `https://sa.railyatri.in/api/seat/enquiry/${encodeURIComponent(trainNo)}/${railDate}/${encodeURIComponent(fromCode)}/${encodeURIComponent(toCode)}/${encodeURIComponent(classCode)}/${encodeURIComponent(quota)}.json`
  );
  availabilityUrl.search = new URLSearchParams({
    device_type_id: "6",
    src: "ttb_landing",
    utm_source: "dwebhome_header_ttb",
    is_update: "true",
    update_duration: "0",
    d_day: String(dDay),
    train_source: trainSource,
    train_destination: toCode,
    v_code: "null",
  }).toString();
  const railyatriUserId = process.env.RAILYATRI_USER_ID?.trim() || "cfa0b168ca73f36a53fedf71072800df";
  availabilityUrl.searchParams.set("user_id", railyatriUserId);

  const canHaveChart = daysAheadInIst(date) <= 1;

  // Run Railyatri live availability and IRCTC chart lookup in parallel
  const railyatriPromise = fetchRailyatriJson(availabilityUrl.toString());

  let targetRow: Record<string, unknown> | undefined;
  let availUpstreamError: string | undefined;
  let availErrorCode: RailErrorCode | undefined;
  let availErrorStatus: number | undefined;

  let chartComposition: TrainCompositionResponse | undefined;
  let vacantEntries: Array<Record<string, unknown>> = [];
  let hasVacantData = false;
  let chartError: string | undefined;
  let stationOrder: string[] = [];
  let stationOrderError: string | undefined;

  if (!canHaveChart) {
    // IRCTC reservation charts are never prepared more than ~1 day before departure
    try {
      const availPayload = await railyatriPromise;
      if (availPayload && typeof availPayload === "object") {
        availUpstreamError = asString((availPayload as Record<string, unknown>).error) || undefined;
      }
      targetRow = findAvailabilityRow(availPayload, date, classCode);
    } catch (err) {
      const info = extractRailErrorInfo(err, "Availability lookup failed.");
      availUpstreamError = info.message;
      availErrorCode = info.code;
      availErrorStatus = info.status;
    }
  } else if (summaryOnly) {
    const [availOutcome, chartOutcome] = await Promise.allSettled([
      railyatriPromise,
      fetchIrctcChartJson(
        "trainCompositionAndVacant",
        {
          trainNo,
          jDate: date,
          boardingStation: fromCode,
          cls: classCode,
        },
        4000
      ),
    ]);

    const parsedOutcome = parseSettledAvailabilityOutcome(availOutcome, date, classCode);
    targetRow = parsedOutcome.targetRow;
    availUpstreamError = parsedOutcome.upstreamError;
    availErrorCode = parsedOutcome.errorCode;
    availErrorStatus = parsedOutcome.errorStatus;

    if (chartOutcome.status === "fulfilled") {
      const wrapped = chartOutcome.value;
      const compPayload = (wrapped.composition ?? {}) as Record<string, unknown>;
      const chartStatus = (compPayload.chartStatusResponseDto ?? {}) as Record<string, unknown>;
      const { chartPrepared: isPrepared, chartType: activeChartType } = resolveIrctcChartState(chartStatus);
      const cddEntries = Array.isArray(compPayload.cdd) ? compPayload.cdd : [];
      const coaches: CoachCompositionItem[] = cddEntries
        .map((entry, idx) => {
          const row = entry as Record<string, unknown>;
          const cid = asString(row.coachName ?? row.coachId ?? row.coach).toUpperCase();
          if (!cid) return null;
          const classified = classifyCoachCode(cid, asString(row.classCode ?? row.class_code));
          return {
            position: asNumber(row.positionFromEngine ?? row.position ?? row.pos) ?? idx + 1,
            coachId: cid,
            classCode: classified.classCode,
            category: classified.category,
            isReservable: classified.isReservable,
            coachType: inferCoachBuildType(asString(row.coachType ?? row.coach_type)),
            vacantBerths: asNumber(row.vacantBerths ?? row.vacant_berths),
          } satisfies CoachCompositionItem;
        })
        .filter((c): c is NonNullable<typeof c> => c !== null);

      const trainStartDate = asString(compPayload.trainStartDate) || date;
      chartComposition = {
        trainNumber: trainNo,
        coachType: "UNKNOWN",
        coaches,
        source: "irctc_chart",
        trainStartDate,
        chartPrepared: isPrepared,
        chartType: activeChartType,
      };

      if (isPrepared) {
        const vacantWrapped = (wrapped.vacant ?? {}) as { status?: number; payload?: Record<string, unknown> };
        if (vacantWrapped.status && vacantWrapped.status >= 200 && vacantWrapped.status < 300 && Array.isArray(vacantWrapped.payload?.vbd)) {
          vacantEntries = vacantWrapped.payload.vbd as Array<Record<string, unknown>>;
          hasVacantData = true;
          try {
            const routeRes = await getTrainRoute(trainNo);
            stationOrder = resolveStationSequence(routeRes.data);
          } catch {
            // Optional route order
          }
          if (stationOrder.length === 0) {
            try {
              stationOrder = await getTrainStationOrder(trainNo, trainStartDate);
            } catch {
              // Best-effort fallback
            }
          }
        }
      }
    } else {
      chartError = chartOutcome.reason instanceof Error ? chartOutcome.reason.message : "IRCTC chart vacancy lookup failed.";
    }
  } else {
    const [availOutcome, compOutcome, routeOutcome] = await Promise.allSettled([
      railyatriPromise,
      getTrainComposition({
        trainNo,
        date,
        boardingStation: fromCode,
        toStation: toCode,
        skipBatchVacancies: true,
      }),
      getTrainRoute(trainNo),
    ]);

    if (routeOutcome.status === "fulfilled") {
      stationOrder = resolveStationSequence(routeOutcome.value.data);
    } else {
      stationOrderError =
        routeOutcome.reason instanceof Error ? routeOutcome.reason.message : "Could not load train route.";
    }

    const parsedOutcome = parseSettledAvailabilityOutcome(availOutcome, date, classCode);
    targetRow = parsedOutcome.targetRow;
    availUpstreamError = parsedOutcome.upstreamError;
    availErrorCode = parsedOutcome.errorCode;
    availErrorStatus = parsedOutcome.errorStatus;

    if (compOutcome.status === "fulfilled") {
      chartComposition = compOutcome.value.data;
      if (chartComposition.chartPrepared === undefined) {
        chartError = "Live IRCTC chart status is temporarily unreachable.";
      } else if (chartComposition.chartPrepared) {
        const chartType = chartComposition.chartType ?? 2;
        try {
          vacantEntries = await fetchCachedIrctcVacantBerths({
            trainNo,
            boardingStation: fromCode,
            remoteStation: chartComposition.remoteStation ?? trainSource,
            trainSourceStation: chartComposition.trainSourceStation ?? trainSource,
            jDate: chartComposition.trainStartDate ?? date,
            cls: classCode,
            chartType,
          });
          if (vacantEntries.length === 0 && chartType === 2) {
            try {
              const fallbackEntries = await fetchCachedIrctcVacantBerths({
                trainNo,
                boardingStation: fromCode,
                remoteStation: chartComposition.remoteStation ?? trainSource,
                trainSourceStation: chartComposition.trainSourceStation ?? trainSource,
                jDate: chartComposition.trainStartDate ?? date,
                cls: classCode,
                chartType: 1,
              });
              if (fallbackEntries.length > 0) {
                vacantEntries = fallbackEntries;
              }
            } catch {
              // Keep primary chartType=2 result if fallback isn't present
            }
          }
          hasVacantData = true;
          if (stationOrder.length === 0) {
            try {
              stationOrder = await getTrainStationOrder(
                trainNo,
                chartComposition.trainStartDate ?? date
              );
              if (stationOrder.length > 0) {
                stationOrderError = undefined;
              }
            } catch (err) {
              if (!stationOrderError) {
                stationOrderError =
                  err instanceof Error ? err.message : "Could not load train station order.";
              }
            }
          }
        } catch (err) {
          chartError = err instanceof Error ? err.message : "IRCTC chart vacancy lookup failed.";
        }
      }
    } else {
      chartError = compOutcome.reason instanceof Error ? compOutcome.reason.message : "IRCTC chart vacancy lookup failed.";
    }
  }

  if (!targetRow) {
    const fallbackRow = await fetchConfirmTktAvailabilityRow({
      trainNo,
      fromCode,
      toCode,
      date,
      classCode,
      quota,
    });
    if (fallbackRow) {
      targetRow = fallbackRow;
      availUpstreamError = undefined;
      availErrorCode = undefined;
      availErrorStatus = undefined;
    }
  }

  let statusText = targetRow
    ? asString(
        targetRow.current_status ?? targetRow.availability_status ?? targetRow.availablity_status ?? targetRow.avail_status ?? targetRow.status ?? targetRow.availability ?? targetRow.availibility ?? targetRow[`Class - ${classCode}`] ?? targetRow.seat_avl_text,
        "UNKNOWN"
      )
    : "NOT AVAILABLE";
  let parsedStatus = targetRow
    ? parseAvailabilityStatus(statusText)
    : { statusType: "NOT_AVAILABLE" as AvailabilityStatusType, availableCount: 0 };
  if (targetRow && parsedStatus.statusType === "AVL" && asNumber(targetRow.seat_avl) !== undefined) {
    parsedStatus.availableCount = asNumber(targetRow.seat_avl)!;
  }
  const rawFare = targetRow
    ? asNumber(targetRow.ticket_fare ?? targetRow.total_fare ?? targetRow.fare)
    : undefined;
  const fare = rawFare !== undefined && rawFare > 0 ? rawFare : undefined;

  const prediction = targetRow
    ? asString(
        targetRow.confirm_probability ??
          targetRow.prediction ??
          targetRow.probability_status
      ) || undefined
    : undefined;
  const predictionPercentage = targetRow
    ? asNumber(
        targetRow.confirm_probability_percent ?? targetRow.prediction_percentage
      )
    : undefined;

  const chartPrepared = Boolean(chartComposition?.chartPrepared && hasVacantData);

  if (!targetRow && !chartComposition) {
    // In summary mode (especially serverless hosts without chart Python runtime),
    // verify if the train itself exists via RailWise before returning 404.
    if (summaryOnly) {
      try {
        const compRes = await getTrainComposition({
          trainNo,
          date,
          boardingStation: fromCode,
          toStation: toCode,
          skipBatchVacancies: true,
        });
        chartComposition = compRes.data;
        if (!chartError && compRes.data.chartPrepared === undefined) {
          chartError = CHART_UNAVAILABLE_MESSAGE;
        }
      } catch {
        // Keep original error handling below if train composition is also missing
      }
    }

    if (!targetRow && !chartComposition) {
      if (availErrorCode && availErrorCode !== "NOT_FOUND") {
        throw new RailApiError(
          availErrorCode,
          availErrorStatus ?? 502,
          availUpstreamError || "Live seat availability service is temporarily unreachable."
        );
      }
      throw new RailApiError(
        "NOT_FOUND",
        404,
        availUpstreamError ||
          `No availability data returned for train ${trainNo} (${classCode}) on ${date}.`
      );
    }
  }

  const summaryByCoach = chartPrepared
    ? summarizeVacantEntriesByCoach({
        entries: vacantEntries,
        fromCode,
        toCode,
        stationOrder,
      })
    : new Map();

  const coachSummary = coachId ? summaryByCoach.get(coachId) : undefined;
  const vacantSeats = coachSummary?.fullSeats ?? [];
  const splitVacantSeats = coachSummary?.splitSeats ?? [];
  const vacantBerthDetails = coachSummary?.details ?? [];
  const reportedVacantCount = coachSummary
    ? new Set([...coachSummary.fullSeats, ...coachSummary.splitSeats]).size
    : 0;
  const vacantSegmentOrigins = coachSummary?.splitOrigins ?? [];

  const classCoachIds = (chartComposition?.coaches ?? [])
    .filter((c) => c.classCode === classCode)
    .map((c) => c.coachId.toUpperCase());
  const classCoachIdSet = new Set(classCoachIds);
  const coachVacantCounts: Record<string, { full: number; split: number }> = {};
  let coachVacancies: Record<string, CoachVacancyBreakdown> | undefined;
  if (chartPrepared) {
    coachVacancies = buildCoachVacancyRecord({
      summaryByCoach,
      knownCoachIds: classCoachIds,
    });
    for (const [cid, breakdown] of Object.entries(coachVacancies)) {
      coachVacantCounts[cid] = {
        full: breakdown.fullSeats.length,
        split: breakdown.splitSeats.length,
      };
    }
  }

  const classFullMatchCoaches = chartPrepared
    ? [...summaryByCoach.entries()]
        .filter(([cid, s]) => {
          return (
            cid !== coachId &&
            (classCoachIdSet.size === 0 || classCoachIdSet.has(cid)) &&
            s.fullSeats.length > 0
          );
        })
        .map(([cid]) => cid)
        .sort()
    : [];

  if (chartPrepared && (!targetRow || (parsedStatus.statusType === "NOT_AVAILABLE" && vacantSeats.length > 0))) {
    statusText =
      vacantSeats.length > 0
        ? `CURR_AVBL ${vacantSeats.length}`
        : reportedVacantCount > 0
        ? "SPLIT CHART VACANCY"
        : "CHART_PREPARED";
    parsedStatus =
      vacantSeats.length > 0
        ? { statusType: "AVL", availableCount: vacantSeats.length }
        : { statusType: "NOT_AVAILABLE", availableCount: 0 };
  } else if (!targetRow && !chartPrepared && availUpstreamError) {
    statusText = availUpstreamError.toLowerCase().includes("traffic")
      ? "IRCTC HIGH TRAFFIC"
      : "TEMP UNAVAILABLE";
    parsedStatus = { statusType: "NOT_AVAILABLE", availableCount: 0 };
  }

  const mode = chartPrepared ? "CURRENT_VACANCY" : "ADVANCE_PREFERENCE";
  const message =
    mode === "CURRENT_VACANCY"
      ? vacantSeats.length === 0
        ? classFullMatchCoaches.length > 0
          ? `No full-segment chart berth in Coach ${coachId}; check Coach ${classFullMatchCoaches.join(", ")} for ${fromCode} to ${toCode}.`
          : reportedVacantCount > 0
          ? `IRCTC lists ${reportedVacantCount} split-leg berth(s) in Coach ${coachId} from ${vacantSegmentOrigins.join(", ")} towards ${toCode}; none cover full ${fromCode} to ${toCode}.${stationOrderError ? ` Route check unavailable: ${stationOrderError}.` : ""}`
          : `No chart-listed vacant berths for Coach ${coachId} from ${fromCode} to ${toCode}.`
        : `${vacantSeats.length} chart-listed berth(s) cover ${fromCode} to ${toCode} in Coach ${coachId}. IRCTC assigns the berth at booking.`
      : !targetRow
      ? `Advance seat availability was not returned for ${trainNo} (${classCode}) on ${date}${availUpstreamError ? ` (${sanitizePublicErrorMessage(availUpstreamError, availErrorCode)})` : ""}, and the reservation chart is not prepared yet. Showing 2D/3D coach layout preview.`
      : chartError
      ? `${chartError} Seat selections are for reference only.`
      : "The second chart is not prepared yet. Seat selections are for reference only; IRCTC assigns the berth at booking.";

  const result: CoachAvailabilityResponse = {
    trainNumber: trainNo,
    coachId: coachId || classCode,
    classCode,
    date,
    fromCode,
    toCode,
    quota,
    mode,
    chartPrepared,
    chartType: chartComposition?.chartType,
    statusText,
    statusType: parsedStatus.statusType,
    availableCount: parsedStatus.availableCount,
    fare,
    prediction,
    predictionPercentage,
    vacantSeats,
    splitVacantSeats,
    vacantBerthDetails,
    coachVacantCounts,
    coachVacancies,
    reportedVacantCount,
    vacantSegmentOrigins,
    occupiedSeats: [],
    message,
  };

  if ((targetRow || chartPrepared) && (!chartError || (summaryOnly && targetRow))) {
    await setCached(cacheKey, result, chartError ? 45 : 90);
  }
  return { data: result, cached: false };
  });
}

function computeStartDayOffset(dateStr: string): number {
  const now = new Date();
  const istString = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const today = new Date(`${istString}T00:00:00Z`);
  const target = new Date(`${dateStr}T00:00:00Z`);
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86400000);
  return Math.max(0, Math.min(4, diffDays));
}

const RAILJOURNAL_HEADERS: Record<string, string> = {
  accept: "*/*",
  "accept-language": "en-US,en;q=0.9",
  "cache-control": "no-cache",
  origin: "https://railjournal.in",
  pragma: "no-cache",
  referer: "https://railjournal.in/",
  "user-agent":
    "Mozilla/5.0 (X11; Linux aarch64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 CrKey/1.54.250320",
};

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatDateForRailJournal(yyyyMmDd: string): string {
  const match = yyyyMmDd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return yyyyMmDd;
  const monthIdx = Number(match[2]) - 1;
  const monthLabel = MONTHS_SHORT[monthIdx] ?? "Jan";
  return `${match[3]}-${monthLabel}-${match[1]}`;
}

function parseDelayMinutes(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase().includes("on time")) return 0;
  const hhmm = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (hhmm) {
    return Number(hhmm[1]) * 60 + Number(hhmm[2]);
  }
  const num = asNumber(trimmed);
  return num !== undefined ? Math.max(0, num) : 0;
}

export async function getTrainImage(
  trainNo: string
): Promise<{ data: TrainImageResponse; cached: boolean }> {
  const cleanTrain = trainNo.trim();
  if (!/^\d{4,5}$/.test(cleanTrain)) {
    throw new RailApiError("INVALID_INPUT", 400, "Enter a valid 4 or 5-digit train number.");
  }

  const cacheKey = `railjournal:image:${cleanTrain}`;
  const cached = await getCached<TrainImageResponse>(cacheKey);
  if (cached) return { data: cached, cached: true };

  let response: Response;
  try {
    response = await fetch(
      `https://railjournal.in/api/get_train_image.php?train_no=${encodeURIComponent(
        cleanTrain
      )}&variant=panel`,
      {
        headers: RAILJOURNAL_HEADERS,
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    throw new RailApiError("UPSTREAM_ERROR", 502, `RailJournal image lookup failed: ${msg}`);
  }

  if (!response.ok) {
    throw new RailApiError("NOT_FOUND", 404, `No image found for train ${cleanTrain}.`);
  }

  const json = (await response.json()) as Record<string, unknown>;
  const imageUrl = asString(json.image_url);
  const images = Array.isArray(json.images)
    ? json.images.map((u) => asString(u)).filter(Boolean)
    : imageUrl
    ? [imageUrl]
    : [];

  if (!imageUrl) {
    throw new RailApiError("NOT_FOUND", 404, `No image found for train ${cleanTrain}.`);
  }

  const result: TrainImageResponse = {
    trainNumber: cleanTrain,
    imageUrl,
    images,
  };
  await setCached(cacheKey, result, 3600);
  return { data: result, cached: false };
}

export async function fetchRailJournalImageBytes(
  imageUrl: string
): Promise<{ buffer: ArrayBuffer; contentType: string }> {
  const res = await fetch(imageUrl, {
    headers: RAILJOURNAL_HEADERS,
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    throw new RailApiError("NOT_FOUND", 404, "Train image could not be loaded.");
  }
  const contentType = res.headers.get("content-type") || "image/jpeg";
  const buffer = await res.arrayBuffer();
  return { buffer, contentType };
}

export async function getRunningStatus(
  trainNo: string,
  date: string
): Promise<{ data: RunningStatusResponse; cached: boolean }> {
  const cleanTrain = trainNo.trim();
  if (!/^\d{4,5}$/.test(cleanTrain)) {
    throw new RailApiError("INVALID_INPUT", 400, "Enter a valid 4 or 5-digit train number.");
  }

  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? date
    : new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const startDateLabel = formatDateForRailJournal(targetDate);
  const cacheKey = `running:rj:${cleanTrain}:${startDateLabel}`;
  const cached = await getCached<RunningStatusResponse>(cacheKey);
  if (cached) return { data: cached, cached: true };

  // Primary: RailJournal Radar Realtime API (live NTES + locomotive data, no RapidAPI key required)
  try {
    const rjRes = await fetch(
      `https://radar.railjournal.in/api/check_train_info_realtime.php?trainNo=${encodeURIComponent(
        cleanTrain
      )}&startDate=${encodeURIComponent(startDateLabel)}&refresh=1&v=2`,
      {
        headers: RAILJOURNAL_HEADERS,
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      }
    );

    if (rjRes.ok) {
      const rj = (await rjRes.json()) as Record<string, unknown>;
      if (rj && rj.status === true) {
        const curPos = (rj.current_position ?? {}) as Record<string, unknown>;
        const currentStationCode =
          asString(rj.current_location).toUpperCase() || undefined;
        const lastStationLoc = asString(curPos.last_station_location);
        const nameMatch = lastStationLoc.match(/\(([^)]+)\)/);
        const currentStationName = nameMatch ? nameMatch[1] : lastStationLoc || undefined;

        const delayStr = asString(curPos.last_station_location_delay);
        const delayMinutes = parseDelayMinutes(delayStr);

        const ttRaw = Array.isArray(rj.train_public_time_table)
          ? rj.train_public_time_table
          : [];

        const stations: RunningStationStop[] = ttRaw
          .map((item): RunningStationStop | null => {
            const r = item as Record<string, unknown>;
            const stationCode = asString(r.station_code).toUpperCase();
            if (!stationCode) return null;
            const sta = asString(r.sta) || undefined;
            const etaRaw = asString(r.eta);
            const std = asString(r.std) || undefined;
            const etdRaw = asString(r.etd);
            const hasArrived = asString(r.has_arrived).toLowerCase() === "yes";
            const hasDeparted = asString(r.has_departed).toLowerCase() === "yes";
            const delayArr = asString(r.delay_arrival);
            const delayDep = asString(r.delay_departure);
            const stopDelay = parseDelayMinutes(delayDep || delayArr);

            return {
              stationCode,
              stationName: asString(r.station_name, stationCode),
              distanceKm: asNumber(r.distance),
              scheduledArrival: sta,
              actualArrival:
                etaRaw && !etaRaw.toLowerCase().includes("non-reporting")
                  ? etaRaw
                  : undefined,
              scheduledDeparture: std,
              actualDeparture:
                etdRaw && !etdRaw.toLowerCase().includes("non-reporting")
                  ? etdRaw
                  : undefined,
              delayMinutes: stopDelay,
              platform: asString(r.pf) || undefined,
              hasArrived,
              hasDeparted,
              isCurrent: stationCode === currentStationCode,
            };
          })
          .filter((s): s is RunningStationStop => s !== null);

        const currentStopRow = stations.find((s) => s.isCurrent);
        const nextStopRow = stations.find((s) => !s.hasArrived);
        const expectedPlatform =
          currentStopRow?.platform || nextStopRow?.platform || undefined;

        const locoAttached = Boolean(rj.loco_attached);
        const result: RunningStatusResponse = {
          trainNumber: asString(rj.train_no, cleanTrain),
          trainName: asString(rj.train_name) || undefined,
          startDate: targetDate,
          currentStationCode,
          currentStationName,
          delayMinutes,
          statusMessage: asString(
            curPos.train_status_last_location,
            "Live status telemetry active"
          ),
          expectedPlatform,
          lastUpdated: asString(curPos.last_station_location_actual_time) || undefined,
          trainSource: asString(curPos.train_source).toUpperCase() || undefined,
          trainDestination: asString(curPos.train_destination).toUpperCase() || undefined,
          locationSource: asString(rj.location_source) || undefined,
          locoNo: locoAttached ? asString(rj.loco_no) || undefined : undefined,
          locoKind: locoAttached ? asString(rj.loco_kind) || undefined : undefined,
          locoSpeed: asNumber(rj.loco_speed),
          stations,
        };

        await setCached(cacheKey, result, 45);
        return { data: result, cached: false };
      }
    }
  } catch {
    // Fall through to RapidAPI only if configured
  }

  const startDay = computeStartDayOffset(targetDate);
  const payload = await fetchRapidApi<{ data?: Record<string, unknown> }>(
    `/api/v1/liveTrainStatus?trainNo=${encodeURIComponent(
      cleanTrain
    )}&startDay=${startDay}`
  );

  const d = payload.data;
  if (!d || typeof d !== "object") {
    throw new RailApiError(
      "NOT_FOUND",
      404,
      `No live running status found for train ${cleanTrain}.`
    );
  }

  const currentStationCode =
    asString(d.current_station_code ?? d.currentStationCode) || undefined;
  const currentStationName =
    asString(d.current_station_name ?? d.currentStationName) || undefined;

  const mapStop = (
    raw: unknown,
    flags: { hasArrived?: boolean; hasDeparted?: boolean; isCurrent?: boolean }
  ): RunningStationStop | null => {
    const r = raw as Record<string, unknown>;
    const stationCode = asString(r.station_code ?? r.stationCode).toUpperCase();
    const stationName = asString(r.station_name ?? r.stationName, stationCode);
    if (!stationCode) return null;
    return {
      stationCode,
      stationName,
      distanceKm: asNumber(r.distance_from_source ?? r.distance),
      scheduledArrival: asString(r.sta ?? r.std_arr ?? r.scheduled_arrival) || undefined,
      actualArrival: asString(r.eta ?? r.act_arr ?? r.actual_arrival) || undefined,
      scheduledDeparture: asString(r.std ?? r.std_dep ?? r.scheduled_departure) || undefined,
      actualDeparture: asString(r.etd ?? r.act_dep ?? r.actual_departure) || undefined,
      delayMinutes: asNumber(r.arrival_delay ?? r.delay) ?? 0,
      platform: asString(r.platform_number ?? r.platform) || undefined,
      ...flags,
    };
  };

  const prev = Array.isArray(d.previous_stations)
    ? d.previous_stations
        .map((s) => mapStop(s, { hasArrived: true, hasDeparted: true }))
        .filter((s): s is RunningStationStop => s !== null)
    : [];

  const currentStop =
    currentStationCode
      ? [
          {
            stationCode: currentStationCode,
            stationName: currentStationName ?? currentStationCode,
            delayMinutes: asNumber(d.delay) ?? 0,
            platform: asString(d.platform_number ?? d.platform) || undefined,
            scheduledArrival: asString(d.current_sta) || undefined,
            actualArrival: asString(d.current_eta) || undefined,
            hasArrived: true,
            isCurrent: true,
          },
        ]
      : [];

  const upcoming = Array.isArray(d.upcoming_stations)
    ? d.upcoming_stations
        .map((s) => mapStop(s, { hasArrived: false, hasDeparted: false }))
        .filter((s): s is RunningStationStop => s !== null)
    : [];

  const stations = [...prev, ...currentStop, ...upcoming];

  const result: RunningStatusResponse = {
    trainNumber: cleanTrain,
    trainName: asString(d.train_name ?? d.trainName) || undefined,
    startDate: targetDate,
    currentStationCode,
    currentStationName,
    delayMinutes: asNumber(d.delay) ?? 0,
    statusMessage: asString(
      d.new_message ?? d.title ?? d.status_as_of,
      "Live status fetched from Indian Railways"
    ),
    expectedPlatform: asString(d.platform_number ?? d.platform) || undefined,
    lastUpdated: asString(d.status_as_of ?? d.updated_time) || undefined,
    stations,
  };

  await setCached(cacheKey, result, 60);
  return { data: result, cached: false };
}

function parsePassengerStatusString(raw: string): {
  coachId?: string;
  berthNumber?: number;
  berthCode?: string;
} {
  // Common IRCTC format: "CNF/B3/25/LB" or "CNF / B3 / 25 / LB"
  const parts = raw
    .split("/")
    .map((p) => p.trim().toUpperCase())
    .filter(Boolean);
  if (parts.length >= 3 && parts[0] === "CNF") {
    const coachId = parts[1];
    const berthNumber = asNumber(parts[2]);
    const berthCode = parts[3];
    return { coachId, berthNumber, berthCode };
  }
  return {};
}

export async function getPnrStatus(
  pnr: string
): Promise<{ data: PnrStatusResponse; cached: boolean }> {
  const cleanPnr = pnr.trim();
  if (!/^\d{10}$/.test(cleanPnr)) {
    throw new RailApiError(
      "INVALID_INPUT",
      400,
      "PNR must be a valid 10-digit number."
    );
  }

  const cacheKey = `pnr:${cleanPnr}`;
  const cached = await getCached<PnrStatusResponse>(cacheKey);
  if (cached) return { data: cached, cached: true };

  const payload = await fetchRapidApi<{ data?: Record<string, unknown> }>(
    `/api/v3/getPNRStatus?pnrNumber=${encodeURIComponent(cleanPnr)}`
  );

  const d = payload.data;
  if (!d || typeof d !== "object" || !d.TrainNo) {
    throw new RailApiError(
      "NOT_FOUND",
      404,
      `No PNR record found for ${cleanPnr}. Verify the 10-digit PNR number.`
    );
  }

  const paxRaw = Array.isArray(d.PassengerStatus)
    ? d.PassengerStatus
    : Array.isArray(d.passengers)
    ? d.passengers
    : [];

  const passengers: PnrPassenger[] = paxRaw.map((p, idx) => {
    const row = p as Record<string, unknown>;
    const bookingStatus = asString(row.BookingStatus ?? row.bookingStatus, "--");
    const currentStatus = asString(row.CurrentStatus ?? row.currentStatus, "--");
    const parsed = parsePassengerStatusString(currentStatus);

    const coachId =
      asString(row.Coach ?? row.coach).toUpperCase() || parsed.coachId;
    const berthNumber = asNumber(row.Berth ?? row.berth) ?? parsed.berthNumber;
    const berthCode =
      asString(row.BookingBerthCode ?? row.BerthCode).toUpperCase() ||
      parsed.berthCode;

    return {
      number: asNumber(row.Number) ?? idx + 1,
      bookingStatus,
      currentStatus,
      coachId: coachId || undefined,
      berthNumber,
      berthCode: berthCode || undefined,
    };
  });

  const result: PnrStatusResponse = {
    pnr: cleanPnr,
    trainNumber: asString(d.TrainNo),
    trainName: asString(d.TrainName),
    dateOfJourney: asString(d.Doj),
    fromCode: asString(d.From).toUpperCase(),
    fromName: asString(d.FromName ?? d.SourceName ?? d.From),
    toCode: asString(d.To).toUpperCase(),
    toName: asString(d.ToName ?? d.DestinationName ?? d.To),
    boardingCode: asString(d.BoardingPoint).toUpperCase() || undefined,
    classCode: asString(d.Class).toUpperCase(),
    quota: asString(d.Quota).toUpperCase() || undefined,
    chartPrepared: Boolean(d.ChartPrepared),
    departureTime: asString(d.DepartureTime) || undefined,
    arrivalTime: asString(d.ArrivalTime) || undefined,
    passengers,
  };

  await setCached(cacheKey, result, 60);
  return { data: result, cached: false };
}

export function toErrorResponse(err: unknown): {
  status: number;
  body: { ok: false; errorCode: RailErrorCode; message: string };
} {
  if (err instanceof RailApiError) {
    return {
      status: err.status,
      body: {
        ok: false,
        errorCode: err.code,
        message: sanitizePublicErrorMessage(err.message, err.code),
      },
    };
  }
  const message = sanitizePublicErrorMessage(
    err instanceof Error ? err.message : "Live railway data unavailable.",
    "UPSTREAM_ERROR"
  );
  return {
    status: 500,
    body: { ok: false, errorCode: "UPSTREAM_ERROR", message },
  };
}
