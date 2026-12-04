import { NextRequest, NextResponse } from "next/server";
import { getTrainComposition, toErrorResponse } from "@/lib/railApi";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ trainNo: string }> }
) {
  try {
    const { trainNo } = await context.params;
    const sp = request.nextUrl.searchParams;
    const { data, cached } = await getTrainComposition({
      trainNo,
      date: sp.get("date") ?? "",
      boardingStation: sp.get("from") ?? "",
      toStation: sp.get("to") ?? "",
      skipBatchVacancies: sp.get("skipVacancies") === "1",
    });
    return NextResponse.json({ ok: true, cached, data });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
