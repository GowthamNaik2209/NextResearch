// The daily signal check (docs/SIGNALS.md section 6), after the price store's afternoon top-up: every
// saved signal with alerts on is run on each close since it was last checked (its checkedDay; at most
// the newest MAX_MISSED_CLOSES, so a night the cron did not run is still judged; a signal never
// checked is judged on the newest close only), as the check would have run it that night, and each
// entry or exit met is logged (SignalEvent, one per close, so a second run adds nothing). Then each
// user with new events gets one email listing them (the newest close's first, earlier closes' marked
// with their day). Alerts are part of Pro: an account on Free keeps its rules, but they are not checked
// and nothing is emailed. Test accounts (src/lib/ops/test-email.ts) get none. Real emails go out only with
// SIGNAL_ALERTS_SEND=1 and the mailer set up (RESEND_API_KEY, BRIEF_FROM); otherwise it is a dry run
// that logs and sends nothing.
import { prisma } from "@/lib/prisma";
import { MARKET } from "@/lib/baskets/projection";
import { SITE_URL } from "@/lib/site";
import { mailerReady, deliverBatch, BATCH_MAX, type OutMail } from "@/lib/brief/mailer";
import { isTestEmail } from "@/lib/ops/test-email";
import { proAmong } from "@/lib/plan";
import { isTradingDay } from "@/lib/financials/trading-day";
import { fmtDay } from "@/lib/format";
import { dataGaps, Metrics, type DailyBars } from "./compute";
import { loadBasket, loadStock } from "./data";
import { rangeStart, runSignals } from "./engine";
import { runBasketSignals } from "./basket";
import { METRIC_BY_ID } from "./metrics";
import { parseStrategy, strategyMetrics, type Strategy } from "./strategy";
import { describeTrigger } from "./describe";
import { renderAlertEmail, type AlertItem } from "./alert-email";
import { resolveTarget, type Target } from "./targets";
import { basketStock } from "@/lib/baskets/industry";
import { slotWeights } from "./weighting";

export const alertsLive = () => process.env.SIGNAL_ALERTS_SEND === "1" && mailerReady();

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);

type Met = { ticker: string; kind: "entry" | "exit"; reason: string; price: number };
type MetOn = { day: string; met: Met[] };

/** Closes a check looks back over for ones it missed (a night the cron did not run). */
export const MAX_MISSED_CLOSES = 5;

/**
 * Which of the closes `days` (oldest first) to judge: those after `checkedDay`, the newest `max` at
 * most; only the newest when the signal was never checked (its history is not news). Pure.
 */
export function closesToCheck(days: readonly string[], checkedDay: string | null, max = MAX_MISSED_CLOSES): number[] {
  if (!days.length) return [];
  if (!checkedDay) return [days.length - 1];
  const out: number[] = [];
  for (let i = days.length - 1; i >= 0 && out.length < max && days[i] > checkedDay; i--) out.unshift(i);
  return out;
}

/** The metrics as they stood on the close `n - 1`: the first `n` bars only (every indicator looks back, never ahead). */
function upTo(mx: Metrics, n: number): Metrics {
  const { bars, nifty } = mx.ctx;
  if (n >= bars.t.length) return mx;
  const b: DailyBars = { t: bars.t.slice(0, n), o: bars.o.slice(0, n), h: bars.h.slice(0, n), l: bars.l.slice(0, n), c: bars.c.slice(0, n), v: bars.v.slice(0, n) };
  return new Metrics({ ...mx.ctx, bars: b, nifty: nifty.slice(0, n), gaps: dataGaps(b) });
}

/**
 * What one stock's rules met on each of its closes at `idxs`, as the check would have found that
 * night; a close the rules can't run on (too little history) is left out. Pure.
 */
export function stockMetOn(mx: Metrics, s: Strategy, rf: number, ticker: string, idxs: readonly number[]): MetOn[] {
  const { t, c } = mx.ctx.bars;
  const out: MetOn[] = [];
  for (const i of idxs) {
    const r = runSignals(upTo(mx, i + 1), s, rf);
    if (r) out.push({ day: t[i], met: r.pending ? [{ ticker, kind: r.pending, reason: r.pendingReason ?? "rule", price: c[i] as number }] : [] });
  }
  return out;
}

/**
 * What the rules met on each close since `checkedDay` (closesToCheck), and the newest close's date.
 * Null when the target's prices can't load. A rule that reads the covered-stock panel waits for it up
 * to the run's deadline: the cron lands on a fresh instance, where the panel takes longer than a
 * page's wait to build, and there is no "again shortly".
 */
async function metOnCloses({ scope, tickers, weighting }: Target, s: Strategy, deadline: number, checkedDay: string | null): Promise<{ lastDay: string; closes: MetOn[] } | null> {
  const needPanel = strategyMetrics(s).some((id) => METRIC_BY_ID.get(id)?.needs?.includes("panel"));
  const panelWaitMs = Math.max(0, deadline - Date.now());
  if (scope === "stock") {
    const d = await loadStock(tickers[0], needPanel, panelWaitMs);
    if (!d) return null;
    const idxs = closesToCheck(d.mx.ctx.bars.t, checkedDay);
    const closes = stockMetOn(d.mx, s, MARKET.rf, tickers[0], idxs);
    // Closes to judge but none the rules could run on: the signal failed to load, as before.
    return idxs.length && !closes.length ? null : { lastDay: d.lastDay, closes };
  }
  const b = await loadBasket(tickers, needPanel, panelWaitMs);
  if (!b?.stocks.length) return null;
  // As the page does (and at the basket's saved weighting): a stock that can't give an indicator the rules use, or the ATR stop, sits out.
  const usable = b.stocks.filter(({ mx }) => !strategyMetrics(s).some((id) => mx.unavailable(id)) && !(s.stops.atr && mx.unavailable("atrPct")));
  const weights = slotWeights(usable.map(({ ticker }) => ({ ticker, mcapCr: basketStock(ticker)?.mcapCr ?? null })), weighting);
  const calendar = b.nifty.map((p) => p.t);
  const idxs = closesToCheck(calendar, checkedDay);
  // Nothing new since the last check: the newest close, so the caller sees it was checked.
  if (!idxs.length) return { lastDay: calendar[calendar.length - 1], closes: [] };
  const closes: MetOn[] = [];
  // The basket's calendar is the Nifty 50's: each close is judged on everything up to it.
  for (const k of idxs) {
    const day = calendar[k];
    const stocks = usable.map(({ ticker, mx }) => ({ ticker, mx: upTo(mx, mx.ctx.bars.t.filter((t) => t <= day).length) }));
    const days = calendar.slice(0, k + 1);
    const from = rangeStart(days, s.range);
    const r = runBasketSignals(stocks, s, MARKET.rf, days.slice(from), b.nifty.slice(from, k + 1).map((p) => p.c), weights ?? undefined);
    if (!r) continue;
    const last = new Map(stocks.map(({ ticker, mx }) => [ticker, mx.ctx.bars]));
    closes.push({
      day: r.to,
      met: r.stocks
        .filter((x) => x.pending && last.get(x.ticker)?.t.at(-1) === r.to)
        .map((x) => ({ ticker: x.ticker, kind: x.pending!, reason: x.pendingReason ?? "rule", price: last.get(x.ticker)!.c.at(-1) as number })),
    });
  }
  return closes.length ? { lastDay: closes[closes.length - 1].day, closes } : null;
}

export type CheckReport = { checked: number; skipped: number; failed: number; events: number };

/** Runs every saved signal with alerts on against each close since it was last checked and logs what was met. */
export async function checkSignals(deadline: number): Promise<CheckReport> {
  const rows = await prisma.signalStrategy.findMany({ where: { alerts: true }, select: { id: true, userId: true, scope: true, target: true, rules: true, checkedDay: true } });
  const pro = await proAmong(rows.map((r) => r.userId));
  const out: CheckReport = { checked: 0, skipped: 0, failed: 0, events: 0 };
  for (const row of rows) {
    if (Date.now() > deadline) break;
    if (!pro.has(row.userId)) {
      out.skipped++;
      continue;
    }
    const p = parseStrategy(row.rules);
    if (!p.ok || (row.scope !== "stock" && row.scope !== "basket")) {
      out.skipped++;
      continue;
    }
    try {
      const target = await resolveTarget(row.scope, row.target, row.userId);
      const checked = row.checkedDay ? iso(row.checkedDay) : null;
      const got = target ? await metOnCloses(target, p.strategy, deadline, checked) : null;
      if (!got) {
        out.failed++;
        continue;
      }
      if (checked && checked >= got.lastDay) {
        out.skipped++;
        continue;
      }
      const met = got.closes.flatMap((c) => c.met.map((m) => ({ strategyId: row.id, day: day(c.day), ticker: m.ticker, kind: m.kind, reason: m.reason, price: m.price })));
      if (met.length) {
        const { count } = await prisma.signalEvent.createMany({ data: met, skipDuplicates: true });
        out.events += count;
      }
      // Raw SQL so `updatedAt` (the last save, which "reopen where you left off" goes by) stays as it was.
      await prisma.$executeRaw`UPDATE "SignalStrategy" SET "checkedDay" = ${day(got.lastDay)} WHERE "id" = ${row.id}`;
      out.checked++;
    } catch (e) {
      console.error(`signals check: ${row.id} failed`, e);
      out.failed++;
    }
  }
  return out;
}

type EventRow = { id: string; day: Date; ticker: string; kind: string; reason: string; price: number; strategy: { userId: string; scope: string; target: string; name: string; rules: unknown; token: string; alerts: boolean; user: { email: string } } };

/** The oldest close an email still lists: the MAX_MISSED_CLOSES trading days up to `last`. Pure. */
export function oldestListed(last: string): string {
  let d = day(last);
  for (let n = 1; n < MAX_MISSED_CLOSES; ) {
    d = new Date(d.getTime() - 86_400_000);
    if (isTradingDay(d)) n++;
  }
  return iso(d);
}

/**
 * One user's unsent events as an email, or null when none still has alerts on. It lists the newest
 * close's events, then any from the closes just before it (a night the check missed), each of those
 * saying which close it was.
 */
export function emailFor(events: EventRow[], site: string): { to: string; day: string; mail: OutMail; ids: string[] } | null {
  const live = events.filter((e) => e.strategy.alerts);
  if (!live.length) return null;
  const last = live.reduce((a, e) => (iso(e.day) > a ? iso(e.day) : a), iso(live[0].day));
  const oldest = oldestListed(last);
  const items: AlertItem[] = live
    .filter((e) => iso(e.day) >= oldest)
    .sort((a, b) => iso(b.day).localeCompare(iso(a.day)))
    .map((e) => {
      const p = parseStrategy(e.strategy.rules);
      const kind = e.kind === "exit" ? "exit" : "entry";
      const why = p.ok ? describeTrigger(p.strategy, kind, e.reason as Parameters<typeof describeTrigger>[2]) : "";
      const earlier = iso(e.day) !== last ? `On the ${fmtDay(iso(e.day)).replace(/ \d{4}$/, "")} close. ` : "";
      return {
        name: e.strategy.name,
        scope: e.strategy.scope === "basket" ? "basket" : "stock",
        target: e.strategy.target,
        ticker: e.ticker,
        kind,
        why: `${earlier}${why}`,
        price: e.price,
      } satisfies AlertItem;
    });
  const token = live[0].strategy.token;
  const e = renderAlertEmail(items, last, { site, unsubscribe: `${site}/signals/unsubscribe?t=${encodeURIComponent(token)}` });
  return {
    to: live[0].strategy.user.email,
    day: last,
    // Every unsent event is marked sent with this email, older ones too: one email per run, never a backlog.
    ids: events.map((x) => x.id),
    mail: { to: live[0].strategy.user.email, subject: e.subject, html: e.html, text: e.text, unsubscribe: `${site}/api/signals/unsubscribe?t=${encodeURIComponent(token)}` },
  };
}

const EVENT_SELECT = {
  id: true,
  day: true,
  ticker: true,
  kind: true,
  reason: true,
  price: true,
  strategy: { select: { userId: true, scope: true, target: true, name: true, rules: true, token: true, alerts: true, user: { select: { email: true } } } },
} as const;

export type SendReport = { users: number; sent: number; dryRun: boolean; unconfirmed?: number };

/**
 * Marks these events emailed if nobody has yet, and returns the ids this run marked. Done before
 * sending, so two overlapping runs never email the same events. Stored as UTC (the column has no zone).
 */
export async function claimEvents(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    UPDATE "SignalEvent" SET "emailedAt" = (now() AT TIME ZONE 'UTC')
    WHERE "id" = ANY(${[...ids].sort()}::text[]) AND "emailedAt" IS NULL
    RETURNING "id"`;
  return new Set(rows.map((r) => r.id));
}

/** Puts events back as unsent (their email was refused, or another run holds part of them). */
async function releaseEvents(ids: string[]): Promise<void> {
  if (ids.length) await prisma.signalEvent.updateMany({ where: { id: { in: ids } }, data: { emailedAt: null } });
}

// No batch starts with less than this left before the deadline (claim plus one 30 s Resend call).
const BATCH_RESERVE_MS = 45_000;

/**
 * Emails every user their unsent events (one email each). A dry run counts them and sends nothing.
 * Batches not started by `deadline` wait for the next run.
 */
export async function sendAlerts(deadline: number): Promise<SendReport> {
  const events = (await prisma.signalEvent.findMany({ where: { emailedAt: null }, orderBy: { day: "asc" }, select: EVENT_SELECT })) as EventRow[];
  const byUser = new Map<string, EventRow[]>();
  for (const e of events) byUser.set(e.strategy.userId, [...(byUser.get(e.strategy.userId) ?? []), e]);
  // Test accounts never get an email; their events are closed like those of a signal turned off.
  // So are those of an account whose Pro ended after the rules were met.
  const pro = await proAmong([...byUser.keys()]);
  const noMail = (ev: EventRow[]) => isTestEmail(ev[0].strategy.user.email) || !pro.has(ev[0].strategy.userId);
  const mails = [...byUser.values()]
    .filter((ev) => !noMail(ev))
    .map((ev) => emailFor(ev, SITE_URL))
    .filter((m): m is NonNullable<typeof m> => m != null);
  if (!alertsLive()) return { users: mails.length, sent: 0, dryRun: true };
  let sent = 0;
  let unconfirmed = 0;
  for (let i = 0; i < mails.length && Date.now() + BATCH_RESERVE_MS < deadline; i += BATCH_MAX) {
    const all = mails.slice(i, i + BATCH_MAX);
    const claimed = await claimEvents(all.flatMap((m) => m.ids));
    // A user's email goes out only when this run holds every event in it; a part another run took
    // is handed back, and the next run sends those events.
    const batch = all.filter((m) => m.ids.every((id) => claimed.has(id)));
    await releaseEvents(all.filter((m) => !batch.includes(m)).flatMap((m) => m.ids.filter((id) => claimed.has(id))));
    if (!batch.length) continue;
    const ids = batch.flatMap((m) => m.ids);
    const outcome = await deliverBatch(batch.map((m) => m.mail), { purpose: "signal-alerts", retryUntil: deadline });
    if (outcome === "sent") sent += batch.length;
    else if (outcome === "refused") await releaseEvents(ids); // nothing went out: try again next run
    else {
      // Still unclear after the retries, possibly delivered: stays marked, never re-sent.
      console.error(`[signals] ${batch.length} alert emails unconfirmed; not re-sent`);
      unconfirmed += batch.length;
    }
  }
  // Events whose signal has since had alerts turned off, a test account's or a Free account's, are closed without an email.
  const quiet = [...byUser.values()].filter((ev) => noMail(ev) || !ev.some((e) => e.strategy.alerts)).flatMap((ev) => ev.map((e) => e.id));
  if (quiet.length) await prisma.signalEvent.updateMany({ where: { id: { in: quiet } }, data: { emailedAt: new Date() } });
  return { users: mails.length, sent, dryRun: false, unconfirmed };
}
