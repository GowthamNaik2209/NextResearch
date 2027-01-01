import { NextResponse, type NextRequest } from "next/server";
import { askQuestion, pagesReply } from "@/lib/assistant/ask";
import { aiConfigured, sendTo } from "@/lib/assistant/claude";
import { ownOf } from "@/lib/assistant/own";
import { readAskBody } from "@/lib/assistant/request";
import type { AskEvent, AskStatus } from "@/lib/assistant/types";
import { giveBack, takeQuestion } from "@/lib/assistant/usage";
import { getCurrentUser } from "@/lib/auth";
import { ensureFinancials } from "@/lib/financials/load";
import { accessOf } from "@/lib/plan";
import { limitsFor, PRO_LIMITS } from "@/lib/plans";
import { ensureProfile } from "@/lib/profile";

// A typed question to NextResearch Intel (signed-in readers). The answer streams as lines of JSON: a step
// while each lookup runs, then the reply.
export const maxDuration = 60;
// Leaves room for a cold start before it and the reply after it.
const GIVE_UP_MS = 42_000;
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
  const access = await accessOf(user.id);
  const limit = limitsFor(access).questions;
  const slot = await takeQuestion(user.id, limit);
  const FULL = { limit: `You've reached today's limit of ${limit} questions${access.pro ? "" : ` on the Free plan (Pro has ${PRO_LIMITS.questions})`}. It resets at midnight. These pages cover this one.`, site: "NextResearch Intel Beta has answered all it can today and starts again at midnight. These pages cover your question.", unreadable: BUSY };
  if (!slot.ok) return only(FULL[slot.why]);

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
        const { reply, failed, spent } = await askQuestion({ question: body.question, pageKey: body.page, turns: body.turns, send: sendTo(), signal: stop, own: ownOf(user.id), onStep: (step) => send({ step }) });
        // Only a question the model never took is free: a failed or abandoned answer still cost credits.
        const free = !!failed && spent.calls === 0 && !req.signal.aborted;
        if (free) await giveBack(user.id);
        // Sizes and outcome only, never the question.
        console.log(`[ask] ${failed ?? "answered"} calls=${spent.calls} in=${spent.input} cached=${spent.cachedInput} written=${spent.cacheWrites} out=${spent.output}`);
        send({ reply, left: free ? slot.left + 1 : slot.left });
      } catch (e) {
        console.error("[ask] failed", e instanceof Error ? e.message : e);
        send({ reply: pagesReply(body.question, body.page, BUSY), left: slot.left });
      }
      try {
        out.close();
      } catch {}
    },
  });
  return new Response(stream, { headers: { ...NO_STORE, "Content-Type": "application/x-ndjson; charset=utf-8", "X-Accel-Buffering": "no" } });
}
