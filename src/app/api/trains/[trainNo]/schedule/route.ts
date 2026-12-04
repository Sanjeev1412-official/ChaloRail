import { NextRequest, NextResponse } from "next/server";
import { fetchConfirmTktSchedule } from "@/lib/confirmtktApi";
import { toErrorResponse } from "@/lib/railApi";

export async function GET(request: NextRequest, context: { params: Promise<{ trainNo: string }> }) {
  try {
    const { trainNo } = await context.params;
    if (!/^\d{4,5}$/.test(trainNo)) {
      return NextResponse.json({ ok: false, errorCode: "INVALID_INPUT", message: "Enter a valid 4 or 5-digit train number." }, { status: 400 });
    }
    const date = request.nextUrl.searchParams.get("date") ?? "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ ok: false, errorCode: "INVALID_INPUT", message: "Provide date in YYYY-MM-DD format." }, { status: 400 });
    }
    const locale = request.nextUrl.searchParams.get("locale") || "en";
    const data = await fetchConfirmTktSchedule(trainNo, date, locale);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
