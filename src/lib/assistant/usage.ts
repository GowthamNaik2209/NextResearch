// The daily limits on typed questions per IST day (prisma AskUsage): each reader's, and the whole site's, so
// the API credits last the month. Counted before the model is called, so two tabs can't slip past it, and
// given back only when the model was never reached: a question that cost something stays counted.
import { istIsoDate } from "../ist";
import { prisma } from "../prisma";
import { SITE_DAILY_LIMIT } from "./types";

export type Slot = { ok: true; left: number } | { ok: false; why: "limit" | "site" | "unreadable" };
const today = () => istIsoDate(Date.now());

/** Counts one question against `limit`, the reader's plan's (src/lib/plans.ts). "unreadable" when the count can't be read: then no model call is made. */
export async function takeQuestion(userId: string, limit: number): Promise<Slot> {
  try {
    const [site] = await prisma.$queryRaw<{ asked: number }[]>`SELECT COALESCE(SUM("count"), 0)::int AS "asked" FROM "AskUsage" WHERE "day" = ${today()}::date`;
    if (site.asked >= SITE_DAILY_LIMIT) return { ok: false, why: "site" };
    // One statement, so questions sent at the same moment are each counted. No row back = already at the limit.
    const rows = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "AskUsage" ("userId", "day", "count") VALUES (${userId}, ${today()}::date, 1)
      ON CONFLICT ("userId", "day") DO UPDATE SET "count" = "AskUsage"."count" + 1 WHERE "AskUsage"."count" < ${limit}
      RETURNING "count"`;
    return rows.length ? { ok: true, left: limit - rows[0].count } : { ok: false, why: "limit" };
  } catch (e) {
    console.error("[ask] the daily count could not be read", e instanceof Error ? e.message.slice(0, 200) : e);
    return { ok: false, why: "unreadable" };
  }
}

/** Gives a question back when it never reached the model. */
export async function giveBack(userId: string): Promise<void> {
  try {
    await prisma.$executeRaw`UPDATE "AskUsage" SET "count" = "count" - 1 WHERE "userId" = ${userId} AND "day" = ${today()}::date AND "count" > 0`;
  } catch (e) {
    console.error("[ask] a question could not be given back", e instanceof Error ? e.message.slice(0, 200) : e);
  }
}
