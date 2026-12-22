import { NextResponse, type NextRequest } from "next/server";
import { askQuestion, pagesReply } from "@/lib/assistant/ask";
import { aiConfigured, sendTo } from "@/lib/assistant/claude";
import { readAskBody } from "@/lib/assistant/request";
import type { AskEvent, AskStatus } from "@/lib/assistant/types";
import { DAILY_LIMIT } from "@/lib/assistant/types";
import { giveBack, takeQuestion } from "@/lib/assistant/usage";
import { getCurrentUser } from "@/lib/auth";
import { ensureFinancials } from "@/lib/financials/load";
import { ensureProfile } from "@/lib/profile";

// A typed question to Ask NextResearch (signed-in readers). The answer streams as lines of JSON: a step
// while each lookup runs, then the reply.
export const maxDuration = 60;
const GIVE_UP_MS = 52_000;
const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  const user = await getCurrentUser();
  const body: AskStatus = { signedIn: !!user, ai: aiConfigured() };
  return NextResponse.json(body, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to ask your own question." }, { status: 401, headers: NO_STORE });
  const body = readAskBody(await req.json().catch(() => null));
  if ("error" in body) return NextResponse.json(body, { status: 400, headers: NO_STORE });
  await ensureFinancials();

  const line = (e: AskEvent) => new TextEncoder().encode(`${JSON.stringify(e)}\n`);
  const only = (note: string) => new Response(line({ reply: pagesReply(body.question, body.page, note), left: 0 }), { headers: { ...NO_STORE, "Content-Type": "application/x-ndjson; charset=utf-8" } });
  const BUSY = "AI answers aren't available right now. These pages cover your question.";
  if (!aiConfigured()) return only(BUSY);
  if (user.email) await ensureProfile(user.id, user.email).catch(() => {});
  const slot = await takeQuestion(user.id);
  if (!slot.ok) return only(slot.why === "limit" ? `You've asked ${DAILY_LIMIT} questions today, the daily limit. It resets at midnight. These pages cover this one.` : BUSY);

  const stop = AbortSignal.any([req.signal, AbortSignal.timeout(GIVE_UP_MS)]);
  const stream = new ReadableStream<Uint8Array>({
    async start(out) {
      // The reader may close the panel mid-answer; writing to a closed stream throws.
      const send = (e: AskEvent) => {
        try {
          out.enqueue(line(e));
        } catch {}
      };
      try {
        const { reply, failed, spent } = await askQuestion({ question: body.question, pageKey: body.page, turns: body.turns, send: sendTo(), signal: stop, onStep: (step) => send({ step }) });
        if (failed) await giveBack(user.id);
        // Sizes and outcome only, never the question.
        console.log(`[ask] ${failed ?? "answered"} calls=${spent.calls} in=${spent.input} cached=${spent.cachedInput} written=${spent.cacheWrites} out=${spent.output}`);
        send({ reply, left: failed ? slot.left + 1 : slot.left });
      } catch (e) {
        console.error("[ask] failed", e instanceof Error ? e.message : e);
        await giveBack(user.id);
        send({ reply: pagesReply(body.question, body.page, BUSY), left: slot.left + 1 });
      }
      try {
        out.close();
      } catch {}
    },
  });
  return new Response(stream, { headers: { ...NO_STORE, "Content-Type": "application/x-ndjson; charset=utf-8", "X-Accel-Buffering": "no" } });
}
