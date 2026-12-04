import { NextRequest, NextResponse } from "next/server";
import { searchTrainSuggestions, TrainSuggestError } from "@/lib/trainSuggest";

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get("q") ?? "";
    const { data, cached } = await searchTrainSuggestions(q);
    return NextResponse.json({ ok: true, cached, data });
  } catch (err) {
    if (err instanceof TrainSuggestError) {
      return NextResponse.json(
        { ok: false, errorCode: err.errorCode, message: err.message },
        { status: err.status }
      );
    }
    return NextResponse.json(
      {
        ok: false,
        errorCode: "UPSTREAM_ERROR",
        message: err instanceof Error ? err.message : "Failed to fetch train suggestions.",
      },
      { status: 500 }
    );
  }
}
