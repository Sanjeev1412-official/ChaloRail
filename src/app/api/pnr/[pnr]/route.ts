import { NextRequest, NextResponse } from "next/server";
import { getPnrStatus, toErrorResponse } from "@/lib/railApi";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ pnr: string }> }
) {
  try {
    const { pnr } = await context.params;
    const { data, cached } = await getPnrStatus(pnr);
    return NextResponse.json({ ok: true, cached, data });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
