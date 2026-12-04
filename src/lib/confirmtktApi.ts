import { RailApiError } from "@/lib/railErrors";
import type { QuotaCode } from "@/types/railway";

const SEARCH_BASE = "https://cttrainsapi.confirmtkt.com/api/v1";
const API_BASE = "https://api.confirmtkt.com/api";

export function formatConfirmTktDate(date: string): string {
  const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : date;
}

function apiKey(): string {
  const key = process.env.CONFIRMTKT_API_KEY?.trim();
  if (!key) {
    throw new RailApiError("MISSING_API_KEY", 503, "Configure CONFIRMTKT_API_KEY on the server to use ConfirmTkt train data.");
  }
  return key;
}

async function request<T>(url: URL, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        Origin: "https://www.confirmtkt.com",
        Referer: "https://www.confirmtkt.com/",
        ...init.headers,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Network error";
    throw new RailApiError("UPSTREAM_ERROR", 502, `ConfirmTkt API unreachable: ${message}`);
  }
  if (response.status === 429) throw new RailApiError("RATE_LIMITED", 429, "ConfirmTkt rate limit reached. Please retry shortly.");
  if (!response.ok) throw new RailApiError("UPSTREAM_ERROR", 502, `ConfirmTkt API returned HTTP ${response.status}.`);
  return (await response.json()) as T;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const str = (...values: unknown[]) => {
  const v = values.find((x) => typeof x === "string" || typeof x === "number");
  return v === undefined ? "" : String(v).trim();
};
const list = (value: unknown): Obj[] => Array.isArray(value) ? value.filter(isObj) : [];
const payloadRows = (payload: unknown): Obj[] => {
  if (Array.isArray(payload)) return list(payload);
  if (!isObj(payload)) return [];
  for (const key of ["data", "trains", "trainList", "results", "availability", "calendar", "days"]) {
    const value = payload[key];
    if (Array.isArray(value)) return list(value);
    if (isObj(value)) {
      for (const nested of ["trains", "results", "availability", "calendar", "days", "classes"]) {
        if (Array.isArray(value[nested])) return list(value[nested]);
      }
    }
  }
  return [];
};

export async function searchConfirmTktTrains(from: string, to: string, date: string) {
  const url = new URL(`${SEARCH_BASE}/trains/search`);
  url.search = new URLSearchParams({
    sourceStationCode: from, destinationStationCode: to,
    addAvailabilityCache: "true", excludeMultiTicketAlternates: "false",
    excludeBoostAlternates: "false", sortBy: "DEFAULT",
    dateOfJourney: formatConfirmTktDate(date), enableNearby: "true",
    enableTG: "true", tGPlan: "CTG-AD1", showTGPrediction: "false",
    tgColor: "DEFAULT", showPredictionGlobal: "true", showNewAlternates: "true", showNewAltText: "true",
  }).toString();
  const payload = await request<unknown>(url);
  return payloadRows(payload).map((row) => {
    const source = isObj(row.source) ? row.source : {};
    const destination = isObj(row.destination) ? row.destination : {};
    const rawClasses = row.classes ?? row.classAvailability ?? row.availabilityByClass ?? row.trainClass;
    const classRows: Obj[] = Array.isArray(rawClasses)
      ? rawClasses.flatMap((value) => typeof value === "string" ? [{ classCode: value }] : isObj(value) ? [value] : [])
      : isObj(rawClasses) ? Object.entries(rawClasses).map(([classCode, value]) => ({ classCode, ...(isObj(value) ? value : { status: value }) })) : [];
    const availabilityByClass: Record<string, { classCode: string; status: string; statusType: "AVL" | "RAC" | "WL" | "REGRET" | "NOT_AVAILABLE" | "UNKNOWN"; availableCount: number; fare?: number }> = {};
    for (const c of classRows) {
      const code = str(c.classCode, c.class, c.code).toUpperCase();
      if (!code) continue;
      const status = str(c.status, c.availabilityStatus, c.currentStatus, "UNKNOWN");
      availabilityByClass[code] = availabilityItem(code, status, c.fare);
    }
    const trainNumber = str(row.trainNo, row.trainNumber, row.train_no, row.number);
    const trainName = str(row.trainName, row.name, row.train_name);
    const departureTime = str(row.departureTime, row.departure, row.srcDeparture, source.departureTime, "--:--");
    const arrivalTime = str(row.arrivalTime, row.arrival, row.destArrival, destination.arrivalTime, "--:--");
    return {
      trainNumber, trainName,
      fromCode: str(row.sourceStationCode, row.fromCode, source.code, from).toUpperCase(),
      fromName: str(row.sourceStationName, row.fromName, source.name, from),
      toCode: str(row.destinationStationCode, row.toCode, destination.code, to).toUpperCase(),
      toName: str(row.destinationStationName, row.toName, destination.name, to),
      departureTime, arrivalTime,
      duration: str(row.duration, row.travelTime, row.travelDuration, row.travelDurationText, "--"),
      runDays: Array.isArray(row.runDays) ? row.runDays.map(String) : [],
      coachType: "UNKNOWN" as const,
      classes: Object.keys(availabilityByClass), availabilityByClass,
    };
  }).filter((row) => row.trainNumber.length > 0);
}

function availabilityItem(classCode: string, status: string, fare?: unknown) {
  const upper = status.toUpperCase();
  const statusType = upper.includes("RAC") ? "RAC" as const : upper.includes("WL") ? "WL" as const : upper.includes("REGRET") ? "REGRET" as const : upper.includes("NOT AVAILABLE") ? "NOT_AVAILABLE" as const : /AVL|AVAILABLE|CURR_AVBL/.test(upper) ? "AVL" as const : "UNKNOWN" as const;
  const count = upper.match(/\d+/);
  const fareNum = typeof fare === "number" ? fare : Number(fare);
  return { classCode, status, statusType, availableCount: statusType === "AVL" ? Number(count?.[0] ?? 1) : Number(count?.[0] ?? 0), ...(Number.isFinite(fareNum) && fareNum > 0 ? { fare: fareNum } : {}) };
}

export async function fetchConfirmTktAvailability(params: { trainNo: string; from: string; to: string; date: string; classCode: string; quota: QuotaCode }) {
  const url = new URL(`${SEARCH_BASE}/availability/fetchAvailability`);
  url.search = new URLSearchParams({ trainNo: params.trainNo, travelClass: params.classCode, quota: params.quota, sourceStationCode: params.from, destinationStationCode: params.to, dateOfJourney: formatConfirmTktDate(params.date), enableTG: "true", tGPlan: "CTG-AD1", showTGPrediction: "false", tgColor: "DEFAULT", showPredictionGlobal: "true", showNewMealOptions: "true", showNewAlternates: "true", showNewAltText: "true" }).toString();
  const payload = await request<unknown>(url, {
    method: "POST",
    headers: {
      "ApiKey": apiKey(), "ClientId": "ct-mweb",
      "DeviceId": process.env.CONFIRMTKT_DEVICE_ID?.trim() || "",
      "Content-Type": "application/json",
    },
    body: "",
  });
  const rows = payloadRows(payload);
  const root = isObj(payload) ? payload : {};
  const data = isObj(root.data) ? root.data : root;
  const row = rows.find((x) => str(x.classCode, x.travelClass, x.class).toUpperCase() === params.classCode.toUpperCase()) ?? rows[0] ?? data;
  const status = str(row.status, row.availabilityStatus, row.currentStatus, row.availability, row.message, "UNKNOWN");
  const chip = availabilityItem(params.classCode, status, row.fare ?? row.totalFare);
  return {
    statusText: chip.status, statusType: chip.statusType, availableCount: chip.availableCount,
    fare: chip.fare,
    prediction: str(row.prediction, row.predictionText) || undefined,
    predictionPercentage: Number(row.predictionPercentage ?? row.confirmationChance) || undefined,
    raw: payload,
  };
}

export async function fetchConfirmTktCalendar(from: string, to: string, startDate: string, days: number) {
  const url = new URL(`${SEARCH_BASE}/availability/availabilityCalender`);
  url.search = new URLSearchParams({ sourceStationCode: from, destinationStationCode: to, startDate: formatConfirmTktDate(startDate), days: String(days) }).toString();
  const payload = await request<unknown>(url);
  return payloadRows(payload).map((row) => ({
    date: normalizeIsoDate(str(row.date, row.journeyDate, row.dateOfJourney)),
    directTrains: Number(row.directTrains ?? row.trainCount ?? 0) || 0,
    status: str(row.status, row.availabilityStatus, row.availability),
  })).filter((day) => day.date);
}

function normalizeIsoDate(value: string): string {
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return value;
  const dmy = value.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  return dmy ? `${dmy[3]}-${dmy[2]}-${dmy[1]}` : value;
}

export async function fetchConfirmTktMonthlyAvailability(params: { trainNo: string; from: string; to: string; date: string; classes: string[]; quota: QuotaCode }) {
  const url = new URL(`${API_BASE}/trains/${encodeURIComponent(params.trainNo)}/monthlyavailability`);
  url.search = new URLSearchParams({
    source: params.from, destination: params.to, doj: formatConfirmTktDate(params.date),
    travelclasses: params.classes.join(","), quota: params.quota,
    enableTG: "false", tGPlan: "", showTGPrediction: "false", email: "",
  }).toString();
  return request<unknown>(url, { headers: { Channel: "mweb", "Content-Type": "application/json" } });
}

export async function fetchConfirmTktSchedule(trainNo: string, date: string, locale = "en") {
  const url = new URL(`${API_BASE}/trains/schedulewithintermediatestn`);
  url.search = new URLSearchParams({ date: formatConfirmTktDate(date), trainNo, locale }).toString();
  return request<unknown>(url);
}
