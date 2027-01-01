// Which plan an account is on: the one check every Pro feature asks (docs/PLANS.md). While the plan limits
// are off (limitsOn, src/lib/plans.ts) everyone has Pro and the AccountPlan table is never read. With
// them on, an account has Pro while its AccountPlan row runs; no row is the Free plan.
// If the table can't be read the answer is Pro: a fault must never lock out someone who paid.
import { istIsoDate } from "./ist";
import { limitsOn, type Access } from "./plans";
import { prisma } from "./prisma";

const OPEN: Access = { pro: true, enforced: false, firm: null, lastDay: null };
const FREE: Access = { pro: false, enforced: true, firm: null, lastDay: null };

type Row = { firm: string | null; lastDay: Date | null };

/** What a plan row gives on the day `now` falls on in India; its last day is included. */
export function accessFrom(row: Row | null, now = new Date()): Access {
  if (!row) return FREE;
  const lastDay = row.lastDay?.toISOString().slice(0, 10) ?? null;
  if (lastDay && lastDay < istIsoDate(now.getTime())) return FREE;
  return { pro: true, enforced: true, firm: row.firm, lastDay };
}

const unread = (e: unknown) => console.error("[plan] plans could not be read; treated as Pro", e instanceof Error ? e.message.slice(0, 200) : e);

type PlanRow = Row & { userId: string };
const readPlans = (ids: string[]): Promise<PlanRow[]> => prisma.accountPlan.findMany({ where: { userId: { in: ids } }, select: { userId: true, firm: true, lastDay: true } });

/** One account's plan. `null` is a signed-out reader. `read` is replaced only in tests. */
export async function accessOf(userId: string | null, read = readPlans): Promise<Access> {
  if (!limitsOn()) return OPEN;
  if (!userId) return FREE;
  try {
    return accessFrom((await read([userId]))[0] ?? null);
  } catch (e) {
    unread(e);
    return OPEN;
  }
}

/** Which of these accounts have Pro, in one read (the nightly strategy alerts). */
export async function proAmong(userIds: string[], read = readPlans): Promise<Set<string>> {
  const ids = [...new Set(userIds)];
  if (!limitsOn() || !ids.length) return new Set(ids);
  try {
    return new Set((await read(ids)).filter((r) => accessFrom(r).pro).map((r) => r.userId));
  } catch (e) {
    unread(e);
    return new Set(ids);
  }
}
