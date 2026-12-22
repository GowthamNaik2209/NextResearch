// The daily limit on typed questions, per reader per IST day (prisma AskUsage). Counted before the model
// is called and given back when no AI answer came of it, so two tabs can't slip past it.
import { istIsoDate } from "../ist";
import { prisma } from "../prisma";
import { DAILY_LIMIT } from "./types";

export type Slot = { ok: true; left: number } | { ok: false; why: "limit" | "unreadable" };
const today = () => istIsoDate(Date.now());

/** Counts one question. "unreadable" when the count can't be read: then no model call is made. */
export async function takeQuestion(userId: string): Promise<Slot> {
  try {
    // One statement, so questions sent at the same moment are each counted. No row back = already at the limit.
    const rows = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "AskUsage" ("userId", "day", "count") VALUES (${userId}, ${today()}::date, 1)
      ON CONFLICT ("userId", "day") DO UPDATE SET "count" = "AskUsage"."count" + 1 WHERE "AskUsage"."count" < ${DAILY_LIMIT}
      RETURNING "count"`;
    return rows.length ? { ok: true, left: DAILY_LIMIT - rows[0].count } : { ok: false, why: "limit" };
  } catch (e) {
    console.error("[ask] the daily count could not be read", e instanceof Error ? e.message.slice(0, 200) : e);
    return { ok: false, why: "unreadable" };
  }
}

/** Gives a question back when the reader got no AI answer for it. */
export async function giveBack(userId: string): Promise<void> {
  try {
    await prisma.$executeRaw`UPDATE "AskUsage" SET "count" = "count" - 1 WHERE "userId" = ${userId} AND "day" = ${today()}::date AND "count" > 0`;
  } catch (e) {
    console.error("[ask] a question could not be given back", e instanceof Error ? e.message.slice(0, 200) : e);
  }
}
