import { NextRequest, NextResponse } from "next/server";
import { fetchConfirmTktMonthlyAvailability } from "@/lib/confirmtktApi";
import { toErrorResponse } from "@/lib/railApi";
import type { QuotaCode } from "@/types/railway";

const QUOTAS = new Set<QuotaCode>(["GN", "TQ", "PT", "LD", "SS"]);
const DEFAULT_CLASSES = "SL,3E,3A,2A";

export async function GET(request: NextRequest, context: { params: Promise<{ trainNo: string }> }) {
  try {
    const { trainNo } = await context.params;
    if (!/^\d{4,5}$/.test(trainNo)) {
      return NextResponse.json({ ok: false, errorCode: "INVALID_INPUT", message: "Enter a valid 4 or 5-digit train number." }, { status: 400 });
    }
    const sp = request.nextUrl.searchParams;
    const from = (sp.get("from") ?? "").toUpperCase();
    const to = (sp.get("to") ?? "").toUpperCase();
    const date = sp.get("date") ?? "";
    const rawQuota = (sp.get("quota") ?? "GN").toUpperCase() as QuotaCode;
    const quota = QUOTAS.has(rawQuota) ? rawQuota : "GN";
    const classes = (sp.get("classes") || DEFAULT_CLASSES).split(",").map((v) => v.trim().toUpperCase()).filter((v) => /^[A-Z0-9]{2}$/.test(v)).slice(0, 8);
    if (!from || !to || !/^\d{4}-\d{2}-\d{2}$/.test(date) || classes.length === 0) {
      return NextResponse.json({ ok: false, errorCode: "INVALID_INPUT", message: "Provide from, to, date, and at least one valid travel class." }, { status: 400 });
    }
    const data = await fetchConfirmTktMonthlyAvailability({ trainNo, from, to, date, classes, quota });
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
