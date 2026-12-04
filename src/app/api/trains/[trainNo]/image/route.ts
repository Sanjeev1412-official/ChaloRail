import { NextRequest, NextResponse } from "next/server";
import {
  fetchRailJournalImageBytes,
  getTrainImage,
  toErrorResponse,
} from "@/lib/railApi";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ trainNo: string }> }
) {
  try {
    const { trainNo } = await context.params;
    const raw = request.nextUrl.searchParams.get("raw") === "1";
    const { data, cached } = await getTrainImage(trainNo);

    if (raw) {
      const { buffer, contentType } = await fetchRailJournalImageBytes(
        data.imageUrl
      );
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "content-type": contentType,
          "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
        },
      });
    }

    return NextResponse.json({ ok: true, cached, data });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
