import { NextResponse } from "next/server";
import { ensureFinancials } from "@/lib/financials/load";
import { coveredPicks } from "@/lib/mix/resolve";

// GET /api/picks/covered?for=pro|test — what the "+ Add" list offers everyone: industries, policies
// and indices with the companies each holds (as that tool counts them), and every covered stock.
// The same for every reader, so kept on the edge.
export async function GET(req: Request) {
  await ensureFinancials();
  const tool = new URL(req.url).searchParams.get("for") === "test" ? "test" : "pro";
  return NextResponse.json(coveredPicks(tool), { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
