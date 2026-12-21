// The data health check behind /api/ops/health (Vercel Cron, 09:00 and 21:30 IST on weekdays): is
// each daily job's output from the latest NSE trading day it should have reached by now? One check per
// job, each by what the job leaves in the database:
//   financials  the latest PUBLISHED FinancialsRun          due 21:00 IST on the trading day
//               (a run held by its pre-publish check is named, with the check's reasons)
//   prices      the latest finished PriceRun, and the Nifty 50's last bar   due 20:00 IST
//   baskets     the oldest of each basket's newest BasketReturn day          due 20:30 IST
//   flows       the latest MarketFlowDay with NSE's FII cash figure          due 23:30 IST
//   brief       the latest MorningBrief marked sent         due 08:30 IST the next weekday
// A job switched off by its env flag (or the brief with no mailer) is skipped, not stale. The
// trading days come from the NSE calendar in src/lib/financials/trading-day.ts.
//
// When something is stale and OPS_ALERT_EMAIL is set (and the brief's mailer is set up), one plain
// email lists every check. The pure parts (due days, the verdicts, the summary) are tested in
// health.test.ts.
import type { PrismaClient } from "@/generated/prisma/client";
import { isTradingDay, istDay } from "@/lib/financials/trading-day";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import { deliverBatch, mailerReady, type BatchOutcome } from "@/lib/brief/mailer";
import { failedTickers } from "@/lib/financials/refresh";
import { checkRunSanity } from "@/lib/financials/sanity";
import { IST_OFFSET_MS } from "@/lib/ist";

const DAY_MS = 86_400_000;

export type CheckName = "financials" | "prices" | "baskets" | "flows" | "brief";

export type HealthCheck = {
  name: CheckName;
  /** ok: up to date; stale: behind the day it should have reached; skipped: switched off. */
  status: "ok" | "stale" | "skipped";
  /** The trading day it should have reached by now, and the newest it has. */
  expected: string;
  latest: string | null;
  note?: string;
};

/** The moment (ms) a time of day in IST falls on `day` (a date at UTC midnight). */
const atIst = (day: Date, minutes: number) => day.getTime() - IST_OFFSET_MS + minutes * 60_000;

/** The next Monday-to-Friday date after `day` (the brief's crons run on weekdays, holidays included). */
function nextWeekday(day: Date): Date {
  let d = new Date(day.getTime() + DAY_MS);
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d = new Date(d.getTime() + DAY_MS);
  return d;
}

/** When each job's output for trading day D should be in place. */
export const READY_AT: Record<CheckName, (day: Date) => number> = {
  // The cron chunks every 10 minutes from 18:30 IST (and page visits) usually publish by ~19:30.
  financials: (d) => atIst(d, 21 * 60),
  // The top-up slots run 16:15-16:41 IST, the backup 19:30-19:56.
  prices: (d) => atIst(d, 20 * 60),
  // Basket figures at 17:00 IST, the backup at 20:00.
  baskets: (d) => atIst(d, 20 * 60 + 30),
  // NSE publishes some time in the evening; the last flows run is 23:00 IST.
  flows: (d) => atIst(d, 23 * 60 + 30),
  // Built 07:30, sent 08:00 and 08:15 IST the next weekday morning.
  brief: (d) => atIst(nextWeekday(d), 8 * 60 + 30),
};

/** The latest trading day whose output should be in place at `now`. */
export function dueDay(now: Date, readyAt: (day: Date) => number): Date {
  let day = istDay(now);
  while (!isTradingDay(day) || readyAt(day) > now.getTime()) day = new Date(day.getTime() - DAY_MS);
  return day;
}

const iso = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : null);

/** What the database holds for each check (null: nothing yet). */
export type HealthInputs = {
  financialsPublished: Date | null;
  /**
   * The FinancialsRun for the financials' expected day, if any. `held`: a FAILED run whose figures
   * failed the pre-publish check (src/lib/financials/sanity.ts), and why.
   */
  financialsRun: { status: string; done: number; total: number; failed: number; held?: string[] } | null;
  pricesFinished: Date | null;
  indexLast: Date | null;
  /** The PriceRun for the prices' expected day, if any. */
  priceRun: { done: number; total: number; failed: number; finished: boolean } | null;
  basketsOldest: Date | null;
  basketsNewest: Date | null;
  flowsLatest: Date | null;
  briefSent: Date | null;
};

/** Which checks are switched off, from the same env flags the cron routes read. */
export function skippedChecks(env: Record<string, string | undefined> = process.env, mailer = mailerReady()): Set<CheckName> {
  const off = new Set<CheckName>();
  if (env.FINANCIALS_AUTO_REFRESH === "0") off.add("financials");
  if (env.PRICES_AUTO_REFRESH === "0") off.add("prices");
  if (env.BASKET_RETURNS_AUTO_REFRESH === "0") off.add("baskets");
  if (env.FLOWS_AUTO_REFRESH === "0") off.add("flows");
  // A dry run (no mailer) never marks a brief sent.
  if (env.BRIEF_AUTO_SEND === "0" || !mailer) off.add("brief");
  return off;
}

/** Every check's verdict at `now`. */
export function evaluateHealth(input: HealthInputs, now: Date, skipped: ReadonlySet<CheckName> = new Set()): HealthCheck[] {
  const check = (name: CheckName, latest: Date | null, extraOk = true, note?: string): HealthCheck => {
    const expected = dueDay(now, READY_AT[name]);
    const fresh = !!latest && latest.getTime() >= expected.getTime() && extraOk;
    return { name, status: skipped.has(name) ? "skipped" : fresh ? "ok" : "stale", expected: iso(expected)!, latest: iso(latest), ...(note ? { note } : {}) };
  };
  const prices = dueDay(now, READY_AT.prices);
  const indexOk = !!input.indexLast && input.indexLast.getTime() >= prices.getTime();
  const fr = input.financialsRun;
  const pr = input.priceRun;
  return [
    check(
      "financials",
      input.financialsPublished,
      true,
      fr && fr.status !== "PUBLISHED"
        ? fr.held?.length
          ? `run held before publishing, the figures look broken: ${fr.held.join("; ")} (check with scripts/refresh-financials.ts, then --apply --force once the figures are confirmed right)`
          : `run ${fr.status}: ${fr.done}/${fr.total} done, ${fr.failed} failed${fr.status === "FAILED" ? " (needs a manual run: scripts/refresh-financials.ts --apply)" : ""}`
        : undefined,
    ),
    check(
      "prices",
      input.pricesFinished,
      indexOk,
      [pr ? `run ${pr.finished ? "finished" : "not finished"}: ${pr.done}/${pr.total} checked, ${pr.failed} failed` : "no run for the day", indexOk ? "" : `Nifty 50 last bar ${iso(input.indexLast) ?? "none"}`]
        .filter(Boolean)
        .join("; "),
    ),
    check(
      "baskets",
      input.basketsOldest,
      true,
      input.basketsNewest && input.basketsOldest && input.basketsNewest.getTime() !== input.basketsOldest.getTime() ? `figures run to mixed days (newest ${iso(input.basketsNewest)})` : undefined,
    ),
    check("flows", input.flowsLatest),
    check("brief", input.briefSent),
  ];
}

/** Reads every check's input from the database. */
export async function loadHealthInputs(prisma: PrismaClient, now: Date): Promise<HealthInputs> {
  const finDay = dueDay(now, READY_AT.financials);
  const priceDay = dueDay(now, READY_AT.prices);
  const [published, finRun, finished, index, priceRun, baskets, flows, brief] = await Promise.all([
    prisma.financialsRun.findFirst({ where: { status: "PUBLISHED" }, orderBy: { snapshotDate: "desc" }, select: { snapshotDate: true } }),
    prisma.financialsRun.findUnique({ where: { snapshotDate: finDay }, select: { status: true, done: true, total: true, failed: true } }),
    prisma.priceRun.findFirst({ where: { finishedAt: { not: null } }, orderBy: { day: "desc" }, select: { day: true } }),
    prisma.priceSeries.findUnique({ where: { key: BENCHMARKS.nifty50.symbol }, select: { lastDay: true } }),
    prisma.priceRun.findUnique({ where: { day: priceDay }, select: { done: true, total: true, failed: true, finishedAt: true } }),
    // Each basket's newest figure: one period that stops being computed doesn't leave a stale row behind it.
    prisma.basketReturn.groupBy({ by: ["slug"], _max: { asOf: true } }),
    prisma.marketFlowDay.findFirst({ where: { fiiNetCr: { not: null } }, orderBy: { day: "desc" }, select: { day: true } }),
    prisma.morningBrief.findFirst({ where: { sentAt: { not: null } }, orderBy: { day: "desc" }, select: { day: true } }),
  ]);
  // A FAILED run with few misses may have been held by the pre-publish check: say why.
  const held = finRun?.status === "FAILED" ? await checkRunSanity(prisma, finDay).catch(() => null) : null;
  return {
    financialsPublished: published?.snapshotDate ?? null,
    financialsRun: finRun
      ? { status: finRun.status, done: finRun.done, total: finRun.total, failed: failedTickers(finRun.failed).length, ...(held && !held.ok ? { held: held.reasons } : {}) }
      : null,
    pricesFinished: finished?.day ?? null,
    indexLast: index?.lastDay ?? null,
    priceRun: priceRun ? { done: priceRun.done, total: priceRun.total, failed: priceRun.failed.length, finished: !!priceRun.finishedAt } : null,
    basketsOldest: extremeDay(baskets.map((b) => b._max.asOf), "min"),
    basketsNewest: extremeDay(baskets.map((b) => b._max.asOf), "max"),
    flowsLatest: flows?.day ?? null,
    briefSent: brief?.day ?? null,
  };
}

/** The earliest or latest of these days (nulls ignored); null when there are none. */
function extremeDay(days: (Date | null)[], which: "min" | "max"): Date | null {
  const ts = days.filter((d): d is Date => d != null).map((d) => d.getTime());
  return ts.length ? new Date(which === "min" ? Math.min(...ts) : Math.max(...ts)) : null;
}

/** "2026-12-07 21:30 IST". */
export const istStamp = (now: Date) => `${new Date(now.getTime() + IST_OFFSET_MS).toISOString().slice(0, 16).replace("T", " ")} IST`;

/** The check's half-day, "2026-12-07 evening": the same for a cron Vercel delivers twice. */
export const checkSlot = (now: Date) => {
  const stamp = istStamp(now);
  return `${stamp.slice(0, 10)} ${Number(stamp.slice(11, 13)) < 12 ? "morning" : "evening"}`;
};

/** The alert email's subject and plain text: every check, stale ones first. */
export function healthSummary(checks: HealthCheck[], now: Date): { subject: string; text: string } {
  const stale = checks.filter((c) => c.status === "stale");
  const order = [...stale, ...checks.filter((c) => c.status !== "stale")];
  const lines = order.map((c) => `${c.status.toUpperCase().padEnd(7)} ${c.name.padEnd(10)} expected ${c.expected}, has ${c.latest ?? "none"}${c.note ? ` - ${c.note}` : ""}`);
  return {
    subject: `NextResearch data check: ${stale.length ? `${stale.map((c) => c.name).join(", ")} stale` : "all fresh"} (${checkSlot(now)})`,
    text: [`Data health check, ${checkSlot(now)} (IST).`, "", ...lines, "", "What each job does and how to rerun it: docs/ARCHITECTURE.md, Cron jobs."].join("\n"),
  };
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export type AlertOutcome = BatchOutcome | "no address" | "mailer not ready";

/**
 * Emails the summary to OPS_ALERT_EMAIL. The text names only the check's half-day, so a cron Vercel
 * delivers twice makes the same request and Resend drops the repeat (Idempotency-Key, 24 hours).
 */
export async function sendHealthAlert(checks: HealthCheck[], now: Date, deadline: number): Promise<AlertOutcome> {
  const to = process.env.OPS_ALERT_EMAIL?.trim();
  if (!to) return "no address";
  if (!mailerReady()) return "mailer not ready";
  const { subject, text } = healthSummary(checks, now);
  return deliverBatch(
    [{ to, subject, text, html: `<pre style="font:13px/1.5 monospace">${escapeHtml(text)}</pre>`, unsubscribe: `mailto:${to}` }],
    { purpose: `ops-health/${checkSlot(now).replace(" ", "-")}`, retryUntil: deadline },
  );
}
