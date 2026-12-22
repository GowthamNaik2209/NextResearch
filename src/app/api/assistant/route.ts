import { NextResponse, type NextRequest } from "next/server";
import { buildContext } from "@/lib/assistant/contexts";
import type { ReadyContext } from "@/lib/assistant/types";
import { ensureFinancials } from "@/lib/financials/load";

// The ready-made questions for a page, with their answers: our own code's text, the same for everyone, so
// it works signed out and costs nothing to ask.
export async function GET(req: NextRequest) {
  await ensureFinancials();
  const c = buildContext(req.nextUrl.searchParams.get("page") ?? "platform") ?? buildContext("platform")!;
  const body: ReadyContext = { key: c.key, title: c.title, asOf: c.asOf, questions: c.questions.map(({ id, q, a }) => ({ id, q, a })) };
  return NextResponse.json(body, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } });
}
