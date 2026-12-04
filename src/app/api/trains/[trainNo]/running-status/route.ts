import { NextRequest, NextResponse } from "next/server";
import { getRunningStatus, toErrorResponse } from "@/lib/railApi";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ trainNo: string }> }
) {
  try {
    const { trainNo } = await context.params;
    const date = request.nextUrl.searchParams.get("date") ?? "";
    const { data, cached } = await getRunningStatus(trainNo, date);
    return NextResponse.json({ ok: true, cached, data });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
