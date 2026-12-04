import { getCached, setCached } from "@/lib/cache";
import type { TrainSuggestion } from "@/types/railway";

export class TrainSuggestError extends Error {
  errorCode: "INVALID_INPUT" | "RATE_LIMITED" | "UPSTREAM_ERROR";
  status: number;

  constructor(
    errorCode: "INVALID_INPUT" | "RATE_LIMITED" | "UPSTREAM_ERROR",
    status: number,
    message: string
  ) {
    super(message);
    this.errorCode = errorCode;
    this.status = status;
  }
}

function asStr(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value).trim();
  }
  return "";
}

/**
 * Fetches live Indian Railways train number & name suggestions from RailYatri's autocomplete feed.
 */
export async function searchTrainSuggestions(
  query: string
): Promise<{ data: TrainSuggestion[]; cached: boolean }> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    throw new TrainSuggestError(
      "INVALID_INPUT",
      400,
      "Train search query must be at least 2 characters."
    );
  }

  const cacheKey = `train_suggest:v1:${trimmed.toLowerCase()}`;
  const cached = await getCached<TrainSuggestion[]>(cacheKey);
  if (cached) return { data: cached, cached: true };

  const suggestUrl = new URL("https://search.railyatri.in/mobile/trainsearch.json");
  suggestUrl.searchParams.set("q", trimmed);

  let response: Response;
  try {
    response = await fetch(suggestUrl.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
      headers: {
        accept: "application/json",
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error contacting Railyatri";
    throw new TrainSuggestError(
      "UPSTREAM_ERROR",
      502,
      `Train suggestion lookup failed: ${msg}`
    );
  }

  if (response.status === 429) {
    throw new TrainSuggestError(
      "RATE_LIMITED",
      429,
      "Train suggestion rate limit reached. Please try again shortly."
    );
  }
  if (!response.ok) {
    throw new TrainSuggestError(
      "UPSTREAM_ERROR",
      502,
      `Train suggestion API returned HTTP ${response.status}.`
    );
  }

  const payload = (await response.json()) as unknown;
  const list = Array.isArray(payload) ? payload : [];
  const seen = new Set<string>();
  const normalized: TrainSuggestion[] = [];

  for (const entry of list) {
    let trainNumber = "";
    let trainName = "";

    if (Array.isArray(entry)) {
      trainNumber = asStr(entry[0]).replace(/\D/g, "");
      trainName = asStr(entry[1]);
    } else if (entry && typeof entry === "object") {
      const row = entry as Record<string, unknown>;
      trainNumber = asStr(
        row.train_number ?? row.train_no ?? row.trainNo ?? row.trainNumber
      ).replace(/\D/g, "");
      trainName = asStr(row.train_name ?? row.trainName ?? row.name);
    }

    if (!/^\d{4,5}$/.test(trainNumber) || !trainName || seen.has(trainNumber)) {
      continue;
    }
    seen.add(trainNumber);
    normalized.push({ trainNumber, trainName });
  }

  const lowerQ = trimmed.toLowerCase();
  normalized.sort((a, b) => {
    const aExact =
      a.trainNumber === trimmed ? 0 : a.trainNumber.startsWith(trimmed) ? 1 : 2;
    const bExact =
      b.trainNumber === trimmed ? 0 : b.trainNumber.startsWith(trimmed) ? 1 : 2;
    if (aExact !== bExact) return aExact - bExact;
    const aNameStarts = a.trainName.toLowerCase().startsWith(lowerQ) ? 0 : 1;
    const bNameStarts = b.trainName.toLowerCase().startsWith(lowerQ) ? 0 : 1;
    return aNameStarts - bNameStarts;
  });

  const top = normalized.slice(0, 15);
  await setCached(cacheKey, top, 3600);
  return { data: top, cached: false };
}
