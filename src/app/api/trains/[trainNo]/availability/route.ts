import { NextRequest, NextResponse } from "next/server";
import { getCoachAvailability, toErrorResponse } from "@/lib/railApi";
import type { QuotaCode } from "@/types/railway";

const VALID_QUOTAS = new Set<QuotaCode>(["GN", "TQ", "PT", "LD", "SS"]);

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ trainNo: string }> }
) {
  try {
    const { trainNo } = await context.params;
    const sp = request.nextUrl.searchParams;
    const coachId = sp.get("coach") ?? "";
    const classCode = sp.get("class") ?? "";
    const date = sp.get("date") ?? "";
    const fromCode = sp.get("from") ?? "";
    const toCode = sp.get("to") ?? "";
    const trainSource = sp.get("trainSource") ?? undefined;
    const dDayRaw = sp.get("dDay");
    const dDay = dDayRaw === null ? undefined : Number(dDayRaw);
    const summaryOnly = sp.get("summaryOnly") === "1";
    const quotaRaw = (sp.get("quota") ?? "GN").toUpperCase() as QuotaCode;
    const quota: QuotaCode = VALID_QUOTAS.has(quotaRaw) ? quotaRaw : "GN";

    const { data, cached } = await getCoachAvailability({
      trainNo,
      coachId,
      classCode,
      date,
      fromCode,
      toCode,
      quota,
      trainSource,
      dDay,
      summaryOnly,
    });
    return NextResponse.json({ ok: true, cached, data });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
