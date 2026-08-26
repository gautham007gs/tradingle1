import { NextRequest, NextResponse } from "next/server";
import { getServerApiBase } from "../../../lib/site";
import { fetchArticles } from "../../../lib/api";
import { summaryToStory } from "../../../lib/homepage";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const category = searchParams.get("category") || undefined;
  const tag = searchParams.get("tag") || undefined;
  const cursor = searchParams.get("cursor") || "0";
  const limitStr = searchParams.get("limit") || "20";
  const limit = Math.min(Math.max(1, Number(limitStr) || 20), 100);
  const offset = Math.max(0, Number(cursor) || 0);

  try {
    const result = await fetchArticles({ category, tag, limit, offset });
    const items = result.items.map(summaryToStory);
    const nextCursor = result.nextCursor;
    return NextResponse.json({ items, nextCursor });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch articles";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
