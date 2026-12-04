import { NextRequest, NextResponse } from "next/server";
import { getTrainRoute, toErrorResponse } from "@/lib/railApi";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ trainNo: string }> }
) {
  try {
    const { trainNo } = await context.params;
    const { data, cached } = await getTrainRoute(trainNo);
    return NextResponse.json({ ok: true, cached, data });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
