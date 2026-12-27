// The signed-in reader's "Your watchlist" section. personalPart is pure (plain data in, section out) and
// is what the tests cover; personalFor reads the stored data for one reader and calls it. Nothing here is
// stored: the section is built per request, for the latest edition and for older ones whose covered day is
// still inside the days stored headlines are kept (dates.ts withinKeptDays), always as of the edition's own day.
import { prisma } from "@/lib/prisma";
import { crossedLevel } from "@/lib/brief/watchlist";
import { basketWeights, runBacktest, slackDaysFor, splitHeld, type PricePoint } from "@/lib/baskets/backtest";
import { basketStock } from "@/lib/baskets/industry";
import { periodFigures } from "@/lib/baskets/periods";
import { targetWeights } from "@/lib/baskets/rebalance";
import { onBenchWindow } from "@/lib/baskets/run";
import type { WeightScheme } from "@/lib/baskets/strategy";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import { getSector } from "@/lib/sector-content";
import { companySlug } from "@/lib/sector-content/companies";
import { editionDateFor } from "./dates";
import { readBars } from "./build";
import { signedPct, timeIst } from "./format";
import { isNewHigh, isNewLow, type Bar } from "./tape";
import { monthMovePct } from "./stories";
import type { AheadItem, EditionRow, PersonalAlert, PersonalBasket, PersonalPart, PersonalStock, SizedFiling, Story } from "./types";

export const EMPTY_LINE = "Add stocks to your watchlist and they show up here each morning.";

/** A move this big, either way, with no headline and no filing, is called out. */
const QUIET_MOVE_PCT = 3;
const AHEAD_DAYS = 14;
const DAY_MS = 86_400_000;
const IST_MS = 19_800_000;
const AFTER_BELL_MIN = 15 * 60 + 30;

export type PersonalInput = {
  /** The covered day D, "YYYY-MM-DD". */
  day: string;
  /** False on a closed day: no stock, industry or basket shows a day move (the last session's is not D's). */
  marketDay: boolean;
  saved: { ticker: string; slug: string; name: string; priceAtAdd: number }[];
  /** Daily bars per saved ticker, oldest first, running to D (or the last session before it). */
  bars: Map<string, Bar[]>;
  /** The reader's own signal rules met on D. */
  signals: { rule: string; ticker: string; kind: string; reason: string }[];
  /** The edition's filings of day D (Filings desk plus After the bell); any company, filtered here. */
  filings: SizedFiling[];
  /** The edition's late block: filed after the previous edition was built. */
  late: { filings: SizedFiling[]; headlines: Story[] };
  /** Stored headlines published on D; any company, filtered here. */
  headlines: Story[];
  /** The reader's followed industries with D's move from the edition itself (null when not stored); retired ones already left out. */
  follows: { slug: string; ret: number | null }[];
  baskets: PersonalBasket[];
  /** The session the baskets' 1-week and 1-month returns end on (the last Nifty 50 close on or before D); null when not known. */
  basketsAsOf?: string | null;
  /** Dated items for the 14 days from the edition's date (market-wide and company); filtered to saved stocks here. */
  ahead: AheadItem[];
  /** An edition that is not the newest: the reader's watchlist is today's, the figures the edition's. */
  past?: boolean;
};

const pctMove = (from: number, to: number) => ((to - from) / from) * 100;
const round2 = (v: number) => Math.round(v * 100) / 100;
const dayLabel = (day: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(`${day}T00:00:00Z`)).replace(",", "");
const istMinutes = (ts: number) => Math.floor((((ts + IST_MS) % DAY_MS) + DAY_MS) % DAY_MS / 60_000);
const istDayOf = (ts: number) => new Date(ts + IST_MS).toISOString().slice(0, 10);

function stockRow(s: PersonalInput["saved"][number], bars: Bar[], day: string): { row: PersonalStock; last: Bar; prior: Bar[]; prev: Bar | undefined } | null {
  const upto = bars.filter((b) => b.day <= day);
  const last = upto[upto.length - 1];
  if (!last) return null;
  const prior = upto.slice(0, -1);
  const prev = prior[prior.length - 1];
  const known = s.priceAtAdd > 0;
  const month = monthMovePct(upto, day);
  return {
    row: {
      ticker: s.ticker,
      slug: s.slug,
      name: s.name,
      close: last.close,
      // Only a bar on D itself has a day move: on a closed day the last bar is an earlier session's.
      dayPct: last.day === day && prev && prev.close > 0 ? round2(pctMove(prev.close, last.close)) : null,
      monthPct: month == null ? null : round2(month),
      sincePct: known ? round2(pctMove(s.priceAtAdd, last.close)) : null,
    },
    last,
    prior,
    prev,
  };
}

/** The section for one reader on the edition covering `day`; `editionDate` (default: the day after) starts the 14-day look ahead. */
export function personalPart(input: PersonalInput, editionDate: string = editionDateFor(input.day)): PersonalPart {
  if (!input.saved.length) return { empty: true, line: EMPTY_LINE };
  const { day } = input;
  const byTicker = new Map(input.saved.map((s) => [s.ticker, s]));
  // An alert about a story or filing opens it; only a web address is linked.
  const linked = (text: string, url: string | null | undefined): PersonalAlert => (url && /^https?:\/\//i.test(url) ? { text, url } : { text });
  const nameOf = (t: string) => byTicker.get(t)?.name ?? t;

  const stocks: PersonalStock[] = [];
  const alerts: PersonalAlert[] = [];
  const quiet: PersonalAlert[] = [];
  const hasNews = new Set<string>();
  for (const f of input.filings) if (byTicker.has(f.ticker)) hasNews.add(f.ticker);
  for (const h of input.headlines) if (h.ticker && byTicker.has(h.ticker)) hasNews.add(h.ticker);

  for (const s of input.saved) {
    const r = stockRow(s, input.bars.get(s.ticker) ?? [], day);
    if (!r) continue;
    stocks.push(r.row);
    // Alerts about the covered day need a bar on that day (a closed day only shows last closes).
    if (r.last.day !== day) continue;
    if (isNewHigh(r.last.close, r.prior)) alerts.push({ text: `${s.name} closed at a 52-week high` });
    else if (isNewLow(r.last.close, r.prior)) alerts.push({ text: `${s.name} closed at a 52-week low` });
    if (r.prev && r.prev.close > 0 && s.priceAtAdd > 0) {
      const level = crossedLevel(pctMove(s.priceAtAdd, r.prev.close), pctMove(s.priceAtAdd, r.last.close));
      if (level != null) alerts.push({ text: `${s.name} crossed ${level > 0 ? "+" : "−"}${Math.abs(level)}% since you added it` });
    }
    const move = r.row.dayPct;
    if (move != null && r.prev && r.prev.close > 0 && Math.abs(pctMove(r.prev.close, r.last.close)) >= QUIET_MOVE_PCT && !hasNews.has(s.ticker)) {
      quiet.push({ text: `${s.name} ${move < 0 ? "fell" : "rose"} ${signedPct(Math.abs(move), 1).slice(1)} with no news or filing on ${dayLabel(day)}` });
    }
  }

  for (const e of input.signals) alerts.push({ text: `Your rule "${e.rule}" met on ${nameOf(e.ticker)}: ${e.kind}, ${e.reason}` });

  const seen = new Set<string>();
  for (const f of input.filings) {
    if (!byTicker.has(f.ticker) || seen.has(f.key)) continue;
    seen.add(f.key);
    const ts = Date.parse(f.filedAt);
    const size = f.sizeLine ? ` (${f.sizeLine})` : "";
    const bell = Number.isFinite(ts) && istMinutes(ts) >= AFTER_BELL_MIN && istDayOf(ts) === day ? `, after the bell at ${timeIst(ts)}` : "";
    alerts.push(linked(`${f.companyName || nameOf(f.ticker)} filed: ${f.subject}${size}${bell}`, f.url));
  }
  for (const f of input.late.filings) {
    if (!byTicker.has(f.ticker) || seen.has(f.key)) continue;
    seen.add(f.key);
    const when = f.lateOn ? ` on ${dayLabel(f.lateOn)}` : "";
    const size = f.sizeLine ? ` (${f.sizeLine})` : "";
    alerts.push(linked(`${f.companyName || nameOf(f.ticker)} filed late${when}, after the last edition was built: ${f.subject}${size}`, f.url));
  }
  const lateHeads = input.late.headlines.filter((h) => h.ticker && byTicker.has(h.ticker));
  for (const h of lateHeads) {
    const ts = Date.parse(h.publishedAt);
    alerts.push(linked(`${nameOf(h.ticker!)} in the news late${Number.isFinite(ts) ? ` on ${dayLabel(istDayOf(ts))}` : ""}: ${h.headline}`, h.url));
  }
  alerts.push(...quiet);

  const newsUrls = new Set<string>();
  const news = [...input.headlines, ...lateHeads].filter((h) => {
    if (!h.ticker || !byTicker.has(h.ticker) || newsUrls.has(h.url)) return false;
    newsUrls.add(h.url);
    return true;
  });

  const end = new Date(Date.parse(`${editionDate}T00:00:00Z`) + AHEAD_DAYS * DAY_MS).toISOString().slice(0, 10);
  const ahead = input.ahead
    .filter((a) => a.ticker != null && byTicker.has(a.ticker) && a.day >= editionDate && a.day < end)
    .sort((a, b) => a.day.localeCompare(b.day) || a.label.localeCompare(b.label));

  // A closed day has no day move for anything; the edition says when the last close was.
  const industries = input.marketDay ? input.follows : input.follows.map((f) => ({ slug: f.slug, ret: null }));
  const basketsAsOf = input.basketsAsOf ?? null;
  // The 1-week and 1-month returns end on the last session on or before D. On a market day that must be D
  // itself: while the index's close for D is not stored they are left out rather than shown a day short.
  const dated = basketsAsOf != null && (!input.marketDay || basketsAsOf === day);
  const baskets = input.baskets.map((b) => ({ name: b.name, ret: input.marketDay ? b.ret : null, week: dated ? b.week : null, month: dated ? b.month : null }));
  return { empty: false, alerts, stocks, news, industries, baskets, basketsAsOf: dated ? basketsAsOf : null, ahead, ...(input.past ? { past: true } : {}) };
}

/**
 * A held basket's move on `day`, % (null when it cannot be told exactly). Bought on the first
 * common session of the last month at `weights` (fractions summing to 1) and held, as the app's basket
 * backtest holds it, so the day's weights are the drifted ones. Needs every stock to have a bar on
 * `day`, one shared previous session, and a bar on the shared start day; otherwise null, never a partial figure.
 */
export function basketDayMove(weights: Map<string, number>, bars: Map<string, Bar[]>, day: string): number | null {
  if (!weights.size) return null;
  const monthAgo = new Date(`${day}T00:00:00Z`);
  monthAgo.setUTCMonth(monthAgo.getUTCMonth() - 1);
  const from = monthAgo.toISOString().slice(0, 10);
  const series: { w: number; at: Map<string, number>; first: string }[] = [];
  let prevDay: string | null = null;
  for (const [ticker, w] of weights) {
    const inWindow = (bars.get(ticker) ?? []).filter((b) => b.day >= from && b.day <= day && b.close > 0);
    const last = inWindow[inWindow.length - 1];
    const before = inWindow[inWindow.length - 2];
    if (!last || last.day !== day || !before) return null;
    if (prevDay != null && prevDay !== before.day) return null;
    prevDay = before.day;
    series.push({ w, at: new Map(inWindow.map((b) => [b.day, b.close])), first: inWindow[0].day });
  }
  const start = series.map((x) => x.first).sort().pop()!;
  let prevValue = 0;
  let dayValue = 0;
  for (const x of series) {
    const c0 = x.at.get(start);
    const cPrev = x.at.get(prevDay!);
    const cDay = x.at.get(day);
    if (c0 == null || cPrev == null || cDay == null) return null;
    prevValue += (x.w * cPrev) / c0;
    dayValue += (x.w * cDay) / c0;
  }
  return prevValue > 0 ? round2(pctMove(prevValue, dayValue)) : null;
}

export type BasketPeriods = { week: number | null; month: number | null; asOf: string | null };
const NO_PERIODS: BasketPeriods = { week: null, month: null, asOf: null };
/** The store's 1M range: closes from this many days back (prices/bars.ts). */
const MONTH_DAYS = 31;

/**
 * A held basket's 1-week and 1-month returns, %, up to the last session on or before `day`, worked the way
 * the app's basket backtest works its 1M range (baskets/run.ts backtestBasket) and cuts 1W from it
 * (baskets/periods.ts): every stock's closes for the 31 days to `day` put on the Nifty 50's window
 * (onBenchWindow), bought on its first day at the basket's saved weighting and held (runBacktest; market cap
 * weights moved back to that day), then read over the Nifty's window for each period (periodFigures).
 * `asOf` is the window's last day. Null when the index has under two closes, or when any stock is one the
 * backtest would leave out (not covered, no closes, listed inside the month): never a partial basket's figure.
 */
export function basketPeriodReturns(
  stocks: { ticker: string; mcapCr: number | null; known?: boolean }[],
  scheme: WeightScheme,
  custom: Record<string, number> | undefined,
  bars: Map<string, Bar[]>,
  nifty: Bar[],
  day: string,
): BasketPeriods {
  const from = new Date(Date.parse(`${day}T00:00:00Z`) - MONTH_DAYS * DAY_MS).toISOString().slice(0, 10);
  const inMonth = (list: Bar[]): PricePoint[] => list.filter((b) => b.day >= from && b.day <= day && b.close > 0).map((b) => ({ t: b.day, c: b.close }));
  const bench = inMonth(nifty);
  if (bench.length < 2) return NO_PERIODS;
  const asOf = bench[bench.length - 1].t;
  if (!stocks.length || stocks.some((s) => s.known === false)) return { ...NO_PERIODS, asOf };
  const calendar = bench.map((p) => p.t);
  const series = stocks.map((s) => onBenchWindow(inMonth(bars.get(s.ticker) ?? []), calendar, "1M"));
  const slack = slackDaysFor("1M");
  const caps = basketWeights(stocks, "mcap");
  let weights: Map<string, number>;
  if (scheme === "equal" || scheme === "mcap") weights = basketWeights(stocks, scheme);
  else {
    // Custom weighs only the stocks actually held, as the backtest does.
    const { held } = splitHeld(stocks.map((s, i) => ({ ticker: s.ticker, weight: 1, points: series[i] })), slack);
    weights = targetWeights(held.map((h) => ({ ticker: h.ticker, mcapCr: caps.get(h.ticker) ?? null })), scheme, custom);
  }
  const input = stocks.map((s, i) => ({ ticker: s.ticker, weight: weights.get(s.ticker) ?? 1, points: series[i] }));
  const bt = runBacktest(input, slack, scheme === "mcap" ? { capWeights: true } : {});
  // A stock set to 0% in a custom weighting is not held by choice; any other stock left out makes it a different basket.
  if (!bt.points.length || bt.excluded.some((x) => x.reason !== "zero")) return { ...NO_PERIODS, asOf };
  const pct = (period: "1W" | "1M") => {
    const ret = periodFigures(bt.points, bench, period)?.ret;
    return ret != null && Number.isFinite(ret) ? round2(ret) : null;
  };
  return { week: pct("1W"), month: pct("1M"), asOf };
}

// ---- Reading (stored data only; verified by the type checker, not by unit tests) ----

const dayDate = (d: string) => new Date(`${d}T00:00:00Z`);
const istWindow = (d: string) => ({ gte: new Date(`${d}T00:00:00+05:30`), lt: new Date(Date.parse(`${d}T00:00:00+05:30`) + DAY_MS) });

const MAX_BASKETS = 20;

async function basketMoves(userId: string, day: string): Promise<{ rows: PersonalBasket[]; asOf: string | null }> {
  const rows = await prisma.basket.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    take: MAX_BASKETS,
    select: { name: true, weighting: true, customWeighting: true, items: { select: { ticker: true, weight: true } } },
  });
  const tickers = [...new Set(rows.flatMap((b) => b.items.map((i) => i.ticker)))];
  const from = new Date(Date.parse(`${day}T00:00:00Z`) - 45 * DAY_MS).toISOString().slice(0, 10);
  // Price store only: no Yahoo on this path.
  const nifty = BENCHMARKS.nifty50.symbol;
  const bars = await readBars([...tickers, nifty], from, day);
  const index = bars.get(nifty) ?? [];
  let asOf: string | null = null;
  const out = rows.map((b) => {
    const stocks = b.items.map((i) => {
      const s = basketStock(i.ticker);
      return { ticker: i.ticker, mcapCr: s?.mcapCr ?? null, weight: i.weight, known: s != null };
    });
    // As the basket's own page reads it: custom weights win, then market cap, else equal.
    const custom = b.customWeighting ? Object.fromEntries(stocks.filter((x) => x.weight != null).map((x) => [x.ticker, x.weight!])) : undefined;
    const scheme = b.customWeighting ? "custom" : b.weighting === "MCAP" ? "mcap" : "equal";
    const periods = basketPeriodReturns(stocks, scheme, custom, bars, index, day);
    asOf ??= periods.asOf;
    return { name: b.name, ret: basketDayMove(targetWeights(stocks, scheme, custom), bars, day), week: periods.week, month: periods.month };
  });
  return { rows: out, asOf };
}

/**
 * One reader's section for the published edition `e`: read per request from stored data (no network), never
 * cached across readers. Every figure is as of `e`'s covered day. `past` marks an edition that is not the
 * newest: the watchlist, follows and baskets are the reader's as they are now. Null (logged) when any read fails.
 */
export async function personalFor(userId: string, e: EditionRow, opts: { past?: boolean } = {}): Promise<PersonalPart | null> {
  try {
    return await readPersonal(userId, e, !!opts.past);
  } catch (err) {
    console.error("[daily] personal section failed", err);
    return null;
  }
}

async function readPersonal(userId: string, e: EditionRow, past: boolean): Promise<PersonalPart> {
  const rows = await prisma.watchlist.findMany({ where: { userId }, orderBy: { addedAt: "asc" }, select: { priceAtAdd: true, addedAt: true, company: { select: { ticker: true, name: true } } } });
  if (!rows.length) return { empty: true, line: EMPTY_LINE };
  // On an older edition a stock saved after the covered day has no "since added" on that day (0 reads as not known).
  const savedBy = (r: (typeof rows)[number]) => !past || istDayOf(r.addedAt.getTime()) <= e.covers;
  const saved = rows.map((r) => ({ ticker: r.company.ticker, slug: companySlug(r.company.ticker), name: r.company.name, priceAtAdd: savedBy(r) ? Number(r.priceAtAdd) : 0 }));
  const tickers = saved.map((s) => s.ticker);
  const from = new Date(Date.parse(`${e.covers}T00:00:00Z`) - 400 * DAY_MS).toISOString().slice(0, 10);

  const [bars, events, stored, follows, baskets] = await Promise.all([
    readBars(tickers, from, e.covers),
    prisma.signalEvent.findMany({ where: { day: dayDate(e.covers), strategy: { userId } }, select: { ticker: true, kind: true, reason: true, strategy: { select: { name: true } } } }),
    prisma.storedHeadline.findMany({ where: { ticker: { in: tickers }, publishedAt: istWindow(e.covers) }, orderBy: { publishedAt: "desc" } }),
    prisma.industryFollow.findMany({ where: { userId }, orderBy: { followedAt: "asc" }, select: { sectorSlug: true } }),
    basketMoves(userId, e.covers),
  ]);

  const names = new Map(saved.map((s) => [s.ticker, s]));
  const headlines: Story[] = stored.map((h) => ({
    headline: h.headline,
    source: h.source,
    url: h.url,
    publishedAt: h.publishedAt.toISOString(),
    ticker: h.ticker,
    companyName: names.get(h.ticker)?.name ?? null,
    companySlug: names.get(h.ticker)?.slug ?? null,
    sectorSlug: h.sectorSlug,
    score: 0,
  }));
  // Followed industries' moves come from the edition's own bars (D's frozen 1-day move), never the live
  // 1D return: that one moves on to the next session at its evening refresh, and on a closed day it is
  // the last session's.
  const dayMove = new Map((e.data.industries ?? []).map((i) => [i.sectorSlug, i.dayPct]));
  const followed = follows
    .filter((f) => {
      const s = getSector(f.sectorSlug);
      return s && !s.muted;
    })
    .map((f) => {
      const ret = e.marketDay ? dayMove.get(f.sectorSlug) : null;
      return { slug: f.sectorSlug, ret: ret == null ? null : round2(ret) };
    });

  return personalPart(
    {
      day: e.covers,
      marketDay: e.marketDay,
      saved,
      bars,
      signals: events.map((s) => ({ rule: s.strategy.name, ticker: s.ticker, kind: s.kind, reason: s.reason })),
      filings: [...(e.data.filings ?? []), ...(e.data.afterBell ?? [])],
      late: e.data.late ?? { filings: [], headlines: [] },
      headlines,
      follows: followed,
      baskets: baskets.rows,
      basketsAsOf: baskets.asOf,
      // The 14-day company dates stored by the build (no network here), so on an older edition they count from
      // that edition's date; an edition without them falls back to its 7 days.
      ahead: e.data.companyDates ?? e.data.ahead ?? [],
      past,
    },
    e.editionDate,
  );
}
