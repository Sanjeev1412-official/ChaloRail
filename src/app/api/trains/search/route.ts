import { NextRequest, NextResponse } from "next/server";
import { searchTrains, toErrorResponse } from "@/lib/railApi";
import type { QuotaCode } from "@/types/railway";

const VALID_QUOTAS = new Set<QuotaCode>(["GN", "TQ", "PT", "LD", "SS"]);

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const from = sp.get("from") ?? "";
    const fromName = sp.get("fromName") ?? "";
    const to = sp.get("to") ?? "";
    const toName = sp.get("toName") ?? "";
    const date = sp.get("date") ?? "";
    const quotaRaw = (sp.get("quota") ?? "GN").toUpperCase() as QuotaCode;
    const quota: QuotaCode = VALID_QUOTAS.has(quotaRaw) ? quotaRaw : "GN";

    const { data, cached } = await searchTrains({ from, fromName, to, toName, date, quota });
    return NextResponse.json({ ok: true, cached, data });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
