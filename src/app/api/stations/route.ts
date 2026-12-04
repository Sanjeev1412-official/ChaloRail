import { NextRequest, NextResponse } from "next/server";
import { searchStations, toErrorResponse } from "@/lib/railApi";

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get("q") ?? "";
    const { data, cached } = await searchStations(q);
    return NextResponse.json({ ok: true, cached, data });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
