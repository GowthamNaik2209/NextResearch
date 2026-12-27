// Quotes, price history and a fallback set of fundamentals from Yahoo Finance via
// the `yahoo-finance2` library (handles Yahoo's cookie/crumb auth and response
// validation, which our own fetch calls didn't). NSE prices on Yahoo are ~15 min
// delayed. Degrades to Screener's price chart if Yahoo has no data for a symbol.
import YahooFinance from "yahoo-finance2";
import { cached } from "./cache";
import { isFreshQuote, MAX_QUOTE_AGE_DAYS } from "./freshness";
import { getFundamentals, type Fundamentals } from "./screener-company";
import { samePeriod, type BarInterval, type OhlcBar } from "./ohlc-format";
import { adjustDemergers } from "./demergers";
import { startsInside } from "@/lib/prices/bars";
import { istIsoDate } from "@/lib/ist";
import { SCRAPE_UA } from "@/lib/scrape-ua";

const yf = new YahooFinance({ suppressNotices: ["yahooSurvey"], validation: { logErrors: false } });
// Yahoo occasionally returns a shape the library's schema rejects (symbol-specific);
// the fields we read are all individually optional, so don't fail the whole call.
const LENIENT = { validateResult: false } as const;
// ...which also makes the library return `unknown`, so type just what we read.
type Split = { date?: Date | string; numerator?: number; denominator?: number };
type Num = number | null | undefined;
type ChartRes = { quotes: { date: Date; open?: Num; high?: Num; low?: Num; close?: Num; volume?: Num }[]; events?: { splits?: Split[] } };
type SummaryRes = { assetProfile?: { sector?: string; industry?: string }; financialData?: { returnOnEquity?: number } };

export type ChartRange = "1M" | "6M" | "1Y" | "2Y" | "3Y" | "5Y" | "MAX";
export type PricePoint = { t: string; c: number }; // t = YYYY-MM-DD (IST)
export type Exchange = "NSE" | "BSE";
export type Quote = {
  price: number;
  prevClose: number | null;
  change: number | null;
  changePct: number | null;
  currency: string;
  asOf: string;
  delayedMin: number | null;
  /** The Yahoo symbol that answered (e.g. EMBASSY-RR.NS) and its exchange, for the label. */
  symbol: string;
  exchange: Exchange;
};
export type ChartData = { range: ChartRange; points: PricePoint[]; source: "yahoo" | "screener"; exchange?: Exchange };
export type { OhlcBar, BarInterval };
/**
 * Candles + volume (Yahoo only: Screener's fallback has closes alone). `points` are the same
 * closing prices /chart serves for this symbol, so a line can be drawn from this one response;
 * `bars` are the candles, with a period's in-progress rows folded into one bar.
 */
export type OhlcData = { range: ChartRange; interval: BarInterval; bars: OhlcBar[]; points: PricePoint[]; source: "yahoo"; exchange: Exchange };
// One Yahoo fetch, read both ways.
type Series = { range: ChartRange; interval: BarInterval; points: PricePoint[]; bars: OhlcBar[]; exchange: Exchange };

// yahoo-finance2 calls have no deadline of their own, and a hung one would sit in cache.ts's
// in-flight map forever, hanging every later request for that ticker (seen with TEJASNET).
const TIMEOUT_MS = 8000;
function withTimeout<T>(p: Promise<T>, ms = TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("yahoo timeout")), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

const DAY = 86_400_000;

// Interval chosen so each range lands at a few hundred points: enough detail,
// small payload. (MAX uses monthly: decades of daily bars aren't useful here.) A history starting
// inside a weekly/monthly range is fetched daily instead (yahooSeries).
const PARAMS: Record<ChartRange, { days: number | null; interval: "1d" | "1wk" | "1mo" }> = {
  "1M": { days: 31, interval: "1d" },
  "6M": { days: 183, interval: "1d" },
  "1Y": { days: 366, interval: "1d" },
  "2Y": { days: 731, interval: "1d" },
  "3Y": { days: 1100, interval: "1wk" },
  "5Y": { days: 1830, interval: "1wk" },
  MAX: { days: null, interval: "1mo" },
};

export function isChartRange(v: string | null): v is ChartRange {
  return v === "1M" || v === "6M" || v === "1Y" || v === "2Y" || v === "3Y" || v === "5Y" || v === "MAX";
}

// Yahoo symbols to try for an NSE ticker, best first. Yahoo keeps serving a *frozen* quote for
// some delisted-and-relisted series: every Indian REIT's plain `.NS` symbol answers with a July
// 2024 price (the units moved to NSE's "RR" series, which Yahoo lists as `<T>-RR.NS`), and newer
// REITs (KRT, BAGMANE) have no plain `.NS` symbol at all. NSE Emerge (SME) stocks have the same
// problem with their "SM" series (`<T>-SM.NS`). So a quote is only accepted when it is fresh
// (see isFreshQuote), and otherwise we fall through to those series and then to BSE.
// Charts try the same symbols in the same order, so a REIT's chart comes from the RR series its
// quote does whenever that series covers the range. The RR symbols lack older history (they start
// at the series switch), so for longer ranges yahooSeries keeps one only as a fallback and moves
// on to `.BO`; the chart footnote then names the other exchange.
// (Checked against every listed ticker in the content, Oct 2026 - see the audit in the PR notes.)
// Content tickers that aren't the company's exchange symbol: ADC India (formerly Krone
// Communications) is BSE-only as ADCINDIA; Screener still resolves the content ticker. NSE itself
// is listed only on BSE (Sep 2026), and Yahoo has no NSE.NS to fall through from.
const YAHOO_ALIAS: Record<string, string> = { KRONECOMM: "ADCINDIA.BO", NSE: "NSE.BO" };
const withAlias = (ticker: string, list: string[]) => (YAHOO_ALIAS[ticker] ? [YAHOO_ALIAS[ticker], ...list] : list);
const quoteSymbols = (ticker: string) => withAlias(ticker, [`${ticker}.NS`, `${ticker}-RR.NS`, `${ticker}-SM.NS`, `${ticker}.BO`]);
const chartSymbols = quoteSymbols;
const exchangeOf = (symbol: string): Exchange => (symbol.endsWith(".BO") ? "BSE" : "NSE");
// The symbol that last gave a fresh quote/chart, tried first next time so a REIT doesn't cost
// three upstream calls per refresh. Per server instance; a miss just re-walks the list.
const resolved = new Map<string, string>();
const ordered = (ticker: string, kind: "q" | "c", list: string[]) => {
  const hit = resolved.get(`${kind}:${ticker}`);
  return hit && list.includes(hit) ? [hit, ...list.filter((s) => s !== hit)] : list;
};

// Exchange-local (IST) calendar day, so a bar never lands on the previous date.
const istDay = (d: Date) => istIsoDate(d.getTime());

// A timeout, rate limit or outage, as opposed to Yahoo answering that it has no such symbol.
const upstreamDown = (e: unknown) => /yahoo timeout|too many requests|\b429\b|\b50[234]\b|fetch failed|ECONNRESET|ETIMEDOUT/i.test(e instanceof Error ? e.message : String(e));

/** `dayOf`: the calendar day a bar is filed under; IST unless a caller needs the exchange's own day. */
type Fetch = { days: number | null; interval: BarInterval; dayOf?: (d: Date) => string };

async function yahooSeries(ticker: string, range: ChartRange, p: Fetch = PARAMS[range]): Promise<Series | null> {
  const got = await yahooSeriesWalk(ticker, range, p);
  if (!got || p.interval === "1d") return got?.data ?? null;
  // A history starting inside a weekly/monthly range (a recent listing, or HISTORY_FROM's cut):
  // its first bar would be dated before the listing and close days after it, so the range is
  // fetched daily and starts on the first trading day's close, as the shorter ranges do. Kept as is
  // when that fetch fails.
  const from = HISTORY_FROM[ticker];
  const first = got.data.points[0].t;
  const inside = from && from > first ? startsInside(range, from, "1d", Date.now()) : startsInside(range, first, p.interval, Date.now());
  if (!inside) return got.data;
  return (await yahooSeriesFor(got.symbol, range, { days: p.days, interval: "1d" }).catch(() => null)) ?? got.data;
}

async function yahooSeriesWalk(ticker: string, range: ChartRange, p: Fetch = PARAMS[range], onDown?: () => void): Promise<{ symbol: string; data: Series } | null> {
  // An up-to-date symbol can still hold only weeks of history (SIKA/TANAA/SPELS on `.NS` start
  // Aug 2026 while `.BO` goes back years), so a short one is kept as a fallback and the next
  // symbol is tried for the full range.
  // "All" has no fixed start; a series under three years old is treated as short there too.
  const days = p.days ?? 1100;
  let best: { symbol: string; data: Series } | null = null;
  for (const symbol of ordered(ticker, "c", chartSymbols(ticker))) {
    let down = false;
    const data = await yahooSeriesFor(symbol, range, p).catch((e: unknown) => {
      down = upstreamDown(e);
      return null;
    });
    // Yahoo itself is failing (timing out or rate-limiting), not this symbol: the next symbols
    // would fail the same way, 8s each, so stop here (the caller falls back to Screener).
    if (down) {
      onDown?.();
      break;
    }
    // A frozen symbol's history ends where it froze. Weekly/monthly bars are dated at the start
    // of their period, so allow that much extra slack for 3Y/MAX.
    const lastT = data?.points[data.points.length - 1]?.t;
    const slackDays = MAX_QUOTE_AGE_DAYS + (p.interval === "1mo" ? 31 : p.interval === "1wk" ? 7 : 0);
    if (!data || !lastT || Date.now() - Date.parse(lastT) > slackDays * DAY) continue;
    const firstT = data.points[0].t;
    if (Date.parse(firstT) - (Date.now() - days * DAY) <= 45 * DAY) {
      resolved.set(`c:${ticker}`, symbol);
      return { symbol, data };
    }
    if (!best || firstT < best.data.points[0].t) best = { symbol, data };
  }
  if (best) resolved.set(`c:${ticker}`, best.symbol);
  return best;
}

// Yahoo lists some Indian splits without adjusting the prices before them (BONDADA 5:1,
// PARAS 2:1), and dates the event up to ~6 months away from the actual drop. So for each
// listed split, find the bar-to-bar fall near its date that matches its ratio and scale
// everything before it. No matching fall means Yahoo already adjusted, and nothing changes.
// Weekly/monthly bars mix pre- and post-split days, so they get a looser match.
const SPLIT_WINDOW_DAYS = 240;
// Returns the dates the price series was cut at (bars before each were divided by its ratio),
// so the candles can be scaled the same way.
function adjustSplits(points: PricePoint[], splits: Split[], coarse: boolean): { before: string; r: number }[] {
  const tolerance = coarse ? 0.3 : 0.15;
  const cuts: { before: string; r: number }[] = [];
  for (const sp of splits) {
    const r = (sp.numerator ?? 0) / (sp.denominator || 1);
    const on = sp.date ? new Date(sp.date).getTime() : NaN;
    if (!Number.isFinite(r) || r <= 0 || r === 1 || !Number.isFinite(on)) continue;
    let at = -1;
    let miss = Infinity;
    for (let i = 1; i < points.length; i++) {
      if (Math.abs(Date.parse(points[i].t) - on) > SPLIT_WINDOW_DAYS * DAY) continue;
      const m = Math.abs((points[i].c / points[i - 1].c) * r - 1);
      if (m < miss) [at, miss] = [i, m];
    }
    if (at > 0 && miss < tolerance) {
      for (let i = 0; i < at; i++) points[i].c /= r;
      cuts.push({ before: points[at].t, r });
    }
  }
  return cuts;
}

const fin = (v: Num): v is number => v != null && Number.isFinite(v);

// Candles from Yahoo's rows. Rows in one period are folded into one bar: Yahoo sends the
// in-progress week/month as a row with no close plus a separate "live" row dated today, and the
// month row then stops at yesterday. Same-day rows repeat a volume (keep the larger); a later
// day's row adds to a closed row, but not to a no-close one, whose volume already includes it.
// Rows still missing open/high/low/close are dropped.
function barsFrom(quotes: ChartRes["quotes"], interval: BarInterval, dayOf: (d: Date) => string = istDay): OhlcBar[] {
  type Acc = { t: string; o: Num; h: Num; l: Num; c: Num; v: Num };
  const acc: Acc[] = [];
  for (const q of quotes) {
    const t = dayOf(q.date);
    const row: Acc = { t, o: q.open, h: q.high, l: q.low, c: q.close, v: q.volume };
    const prev = acc[acc.length - 1];
    if (!prev || !samePeriod(prev.t, t, interval)) {
      acc.push(row);
      continue;
    }
    const pick = (a: Num, b: Num, f: (x: number, y: number) => number) => (fin(a) && fin(b) ? f(a, b) : fin(a) ? a : b);
    prev.o = fin(prev.o) ? prev.o : row.o;
    prev.h = pick(prev.h, row.h, Math.max);
    prev.l = pick(prev.l, row.l, Math.min);
    prev.v = pick(prev.v, row.v, prev.t === t || !fin(prev.c) ? Math.max : (a, b) => a + b);
    if (fin(row.c)) prev.c = row.c;
  }
  const bars: OhlcBar[] = [];
  for (const a of acc) {
    if (!fin(a.o) || !fin(a.h) || !fin(a.l) || !fin(a.c)) continue;
    // Yahoo's live row can sit outside its own high/low by a tick; keep the candle consistent.
    bars.push({ t: a.t, o: a.o, c: a.c, h: Math.max(a.h, a.o, a.c), l: Math.min(a.l, a.o, a.c), v: fin(a.v) && a.v >= 0 ? a.v : null });
  }
  return bars;
}

async function yahooSeriesFor(symbol: string, range: ChartRange, p: Fetch = PARAMS[range]): Promise<Series | null> {
  const res = (await withTimeout(
    yf.chart(symbol, { period1: p.days ? new Date(Date.now() - p.days * DAY) : new Date("1990-01-01"), interval: p.interval, events: "split" }, LENIENT),
  )) as ChartRes;
  const points: PricePoint[] = [];
  for (const q of res.quotes) {
    if (q.close == null || !Number.isFinite(q.close)) continue;
    const t = (p.dayOf ?? istDay)(q.date);
    // Weekly/monthly bars can repeat the in-progress period's date; keep the last.
    if (points.length && points[points.length - 1].t === t) points[points.length - 1].c = q.close;
    else points.push({ t, c: q.close });
  }
  const cuts = res.events?.splits?.length ? adjustSplits(points, res.events.splits, p.interval !== "1d") : [];
  const bars = barsFrom(res.quotes, p.interval, p.dayOf);
  // Same split scaling for the candles: prices divided, volume (share count) multiplied.
  for (const { before, r } of cuts) {
    let i = 0;
    for (; i < bars.length && bars[i].t < before; i++) {
      const b = bars[i];
      [b.o, b.h, b.l, b.c] = [b.o / r, b.h / r, b.l / r, b.c / r];
      if (b.v != null) b.v = Math.round(b.v * r);
    }
    // A weekly/monthly bar spanning the split opens (and usually peaks) at the old price: an
    // open nearer the unadjusted previous close than the adjusted one gets scaled, and its high
    // with it (bounded by the open/close). Its volume mixes old and new shares; left as is.
    const b = bars[i];
    const prev = bars[i - 1];
    if (b && prev && Math.abs(Math.log(b.o / (prev.c * r))) < Math.abs(Math.log(b.o / prev.c))) {
      b.o /= r;
      b.h = Math.max(b.h / r, b.o, b.c);
      b.l = Math.min(b.l, b.o, b.c);
    }
  }
  return points.length >= 2 ? { range, interval: p.interval, points, bars, exchange: exchangeOf(symbol) } : null;
}

const toChart = (s: Series | null): ChartData | null => (s ? { range: s.range, points: s.points, source: "yahoo", exchange: s.exchange } : null);
const yahooChartFor = async (symbol: string, range: ChartRange) => toChart(await yahooSeriesFor(symbol, range));

const SCREENER_DAYS: Record<ChartRange, number> = { "1M": 31, "6M": 183, "1Y": 366, "2Y": 731, "3Y": 1100, "5Y": 1830, MAX: 3650 };

async function screenerChart(companyId: string, range: ChartRange): Promise<ChartData | null> {
  const url = `https://www.screener.in/api/company/${companyId}/chart/?q=Price&days=${SCREENER_DAYS[range]}&consolidated=true`;
  const res = await fetch(url, { headers: { "User-Agent": SCRAPE_UA }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) return null;
  const json = await res.json();
  const values: [string, string][] | undefined = json?.datasets?.find((d: { metric: string }) => d.metric === "Price")?.values;
  const points = (values ?? []).map(([t, c]) => ({ t, c: parseFloat(c) })).filter((p) => Number.isFinite(p.c));
  return points.length > 1 ? { range, points, source: "screener" } : null;
}

const chartTtl = (range: ChartRange) => (range === "MAX" || range === "3Y" || range === "5Y" ? 60 * 60 * 1000 : 5 * 60 * 1000);

/** History for one fixed Yahoo symbol (an index such as ^NSEI, or an ETF standing in for one). */
export async function getSymbolChart(symbol: string, range: ChartRange): Promise<ChartData | null> {
  return cached(`symchart4:${symbol}:${range}`, chartTtl(range), () => yahooChartFor(symbol, range).catch(() => null));
}

// Corporate actions that make earlier prices a different security: history starts after them.
// Both the closes (/chart) and the candles (/ohlc) read this, so a pop-up showing both costs one
// upstream walk. Null (Yahoo has nothing up to date) is held only briefly by cached().
// Demergers Yahoo left unadjusted are scaled here (./demergers.ts), as the price store's reads are.
const getYahooSeries = (ticker: string, range: ChartRange) =>
  cached(`yseries2:${ticker}:${range}`, chartTtl(range), () =>
    yahooSeries(ticker, range)
      .then((s) => s && { ...s, points: adjustDemergers(ticker, s.points, s.interval), bars: adjustDemergers(ticker, s.bars, s.interval) })
      .catch(() => null),
  );

// Tata Motors' demerger (14 Oct 2025) split off the commercial-vehicle arm; the listed
// passenger-vehicle company (TMPV) is not comparable with the pre-demerger stock.
export const HISTORY_FROM: Record<string, string> = {
  TMPV: "2025-10-14",
  // Relisted after insolvency: the stored closes before are the old shares' (DIACABS ~100x Screener's,
  // MICEL a third of its relisting price), so returns over longer periods would be meaningless.
  DIACABS: "2023-09-18",
  MICEL: "2021-12-21",
  // The stored closes before 6 Mar 2023 don't follow Screener's at all (ratio drifting 3.5-9.6x).
  POCL: "2023-03-06",
};

export async function getChart(ticker: string, range: ChartRange, screenerCompanyId?: string | null): Promise<ChartData | null> {
  const data = await getRawChart(ticker, range, screenerCompanyId);
  const from = HISTORY_FROM[ticker];
  if (!data || !from) return data;
  const points = data.points.filter((p) => p.t >= from);
  return points.length >= 2 ? { ...data, points } : null;
}

/**
 * getChart, retried on Screener's chart when Yahoo has nothing (thin SME listings, Yahoo outages).
 * The stock pop-up and the basket backtest both use it, so a stock never has prices in one and
 * "no price data" in the other.
 */
export async function getChartWithFallback(ticker: string, range: ChartRange): Promise<ChartData | null> {
  const data = await getChart(ticker, range);
  if (data) return data;
  const f = await getFundamentals(ticker).catch(() => null);
  return f?.companyId ? getChart(ticker, range, f.companyId) : null;
}

async function getRawChart(ticker: string, range: ChartRange, screenerCompanyId?: string | null): Promise<ChartData | null> {
  // 5 min for short ranges (they show recent movement), longer for coarse ones.
  const ttl = chartTtl(range);
  // The Screener fallback gets its own key: the plain key may hold a (briefly cached) null
  // from Yahoo, which would otherwise short-circuit the retry with a Screener id.
  return cached(`chart4:${ticker}:${range}:${screenerCompanyId ?? "yahoo"}`, ttl, async () => {
    try {
      const y = toChart(await getYahooSeries(ticker, range));
      if (y) return y;
    } catch {}
    try {
      if (screenerCompanyId) return await screenerChart(screenerCompanyId, range);
    } catch {}
    return null;
  });
}

// ---------------------------------------------------------------- daily bars for the price store

/** Daily candles and closes (split-adjusted as the charts are), and the Yahoo symbol they came from. */
export type DailyHistory = { symbol: string; exchange: Exchange; bars: OhlcBar[]; points: PricePoint[] };

const daily = (days: number): Fetch => ({ days, interval: "1d" });
const toDaily = (symbol: string, s: Series | null): DailyHistory | null => (s ? { symbol, exchange: s.exchange, bars: s.bars, points: s.points } : null);

/**
 * A stock's daily bars for the last `days`, choosing its Yahoo symbol as the charts do; null when
 * Yahoo has none. Throws when Yahoo is failing (timeout, rate limit), so "Yahoo is down" is never
 * taken for "Yahoo has no prices for this stock". Not cached.
 */
export async function yahooDailyHistory(ticker: string, days: number): Promise<DailyHistory | null> {
  let down = false;
  const got = await yahooSeriesWalk(ticker, "5Y", daily(days), () => (down = true));
  if (down && !got) throw new Error("yahoo down");
  return got ? toDaily(got.symbol, got.data) : null;
}

/**
 * Daily bars for the last `days` from one known Yahoo symbol (an index, or a stock's resolved symbol). Throws when Yahoo fails. Not cached.
 * Bars are filed under their IST day unless `dayOf` says otherwise (a US index read by its New York day).
 */
export async function yahooDailyFor(symbol: string, days: number, dayOf?: (d: Date) => string): Promise<DailyHistory | null> {
  return toDaily(symbol, await yahooSeriesFor(symbol, "5Y", dayOf ? { ...daily(days), dayOf } : daily(days)));
}

type ScreenerBar = PricePoint & { v: number | null };
// Screener answers every trading day only for a window of a year or less; a longer one comes back
// thinned (a point every few days), so the last year is always asked for on its own.
const SCREENER_DAILY_DAYS = 365;

async function screenerBars(companyId: string, days: number): Promise<ScreenerBar[] | null> {
  const url = `https://www.screener.in/api/company/${companyId}/chart/?q=Price-Volume&days=${days}&consolidated=true`;
  const res = await fetch(url, { headers: { "User-Agent": SCRAPE_UA }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) return null;
  const json = await res.json();
  const dataset = (metric: string): [string, string | number][] | undefined => json?.datasets?.find((d: { metric: string }) => d.metric === metric)?.values;
  const volumes = new Map((dataset("Volume") ?? []).map(([t, v]) => [t, Number(v)]));
  return (dataset("Price") ?? [])
    .map(([t, c]) => {
      const v = volumes.get(t);
      return { t, c: parseFloat(String(c)), v: v != null && Number.isFinite(v) && v >= 0 ? v : null };
    })
    .filter((p) => Number.isFinite(p.c) && p.c > 0);
}

/**
 * Screener's closes and volumes for the last `days` (stocks Yahoo has no prices for), or null.
 * Screener has no open, high or low; a day without a volume figure keeps `v: null`. Every trading
 * day over the last year; before that, the thinned points Screener gives for a long window.
 */
export async function screenerDailyCloses(ticker: string, days: number): Promise<ScreenerBar[] | null> {
  const f = await getFundamentals(ticker).catch(() => null);
  if (!f?.companyId) return null;
  const recent = await screenerBars(f.companyId, Math.min(days, SCREENER_DAILY_DAYS));
  if (!recent) return null;
  const older = days > SCREENER_DAILY_DAYS && recent.length ? await screenerBars(f.companyId, days) : null;
  const points = [...(older ?? []).filter((p) => p.t < recent[0].t), ...recent];
  return points.length > 1 ? points : null;
}

/** Candles + volume for a ticker (same symbol choice as getChart's Yahoo path), or null: no Screener fallback. */
export async function getOhlcChart(ticker: string, range: ChartRange): Promise<OhlcData | null> {
  return cached(`ohlc1:${ticker}:${range}`, chartTtl(range), async () => {
    const s = await getYahooSeries(ticker, range);
    if (!s) return null;
    const from = HISTORY_FROM[ticker];
    const bars = from ? s.bars.filter((b) => b.t >= from) : s.bars;
    const points = from ? s.points.filter((p) => p.t >= from) : s.points;
    if (bars.length < 2 || points.length < 2) return null;
    return { range, interval: s.interval, bars, points, source: "yahoo", exchange: s.exchange };
  });
}

async function quoteFor(symbol: string): Promise<Quote | null> {
  const q = await withTimeout(yf.quote(symbol, {}, LENIENT));
  // No timestamp = can't tell live from frozen, so don't claim it is live.
  if (typeof q?.regularMarketPrice !== "number" || !q.regularMarketTime) return null;
  return {
    price: q.regularMarketPrice,
    prevClose: q.regularMarketPreviousClose ?? null,
    change: q.regularMarketChange ?? null,
    changePct: q.regularMarketChangePercent ?? null,
    currency: q.currency ?? "INR",
    asOf: new Date(q.regularMarketTime).toISOString(),
    delayedMin: q.exchangeDataDelayedBy ?? null,
    symbol,
    exchange: exchangeOf(symbol),
  };
}

/** Latest fresh quote across the ticker's Yahoo symbols, or null (the UI then shows the seed price, labelled cached). */
export async function getQuote(ticker: string): Promise<Quote | null> {
  return cached(`quote:${ticker}`, 60 * 1000, async () => {
    // Only remember a fallback symbol when the ones before it answered (stale / no data), not
    // when they merely errored - a rate-limited `.NS` must not pin a stock to BSE.
    let errored = false;
    for (const symbol of ordered(ticker, "q", quoteSymbols(ticker))) {
      const q = await quoteFor(symbol).catch(() => {
        errored = true;
        return null;
      });
      if (q && isFreshQuote(q.asOf)) {
        if (!errored) resolved.set(`q:${ticker}`, symbol);
        return q;
      }
    }
    return null;
  });
}

const CR = 1e7; // Yahoo reports INR; Indian convention here is ₹ Crore
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Fallback when Screener.in is unreachable: Yahoo's headline ratios + annual
// financials. No ROCE, shareholding or industry medians (Yahoo doesn't carry them
// for Indian stocks), so those parts of the UI stay empty and say so.
export async function getYahooFundamentals(ticker: string): Promise<Fundamentals | null> {
  return cached(`yfund:${ticker}`, 6 * 60 * 60 * 1000, async () => {
    try {
      // Same symbol as the quote, so a REIT doesn't read a frozen `.NS` record.
      const live = await getQuote(ticker);
      const symbol = live?.symbol ?? `${ticker}.NS`;
      const [rawQ, profile, ts] = await Promise.all([
        withTimeout(yf.quote(symbol, {}, LENIENT)).catch(() => null),
        withTimeout(yf.quoteSummary(symbol, { modules: ["assetProfile", "financialData"] }, LENIENT) as Promise<SummaryRes>).catch(() => null),
        withTimeout(yf.fundamentalsTimeSeries(symbol, { period1: new Date(Date.now() - 6 * 365 * DAY), type: "annual", module: "all" }, LENIENT)).catch(() => []),
      ]);
      // A frozen symbol's price/market cap/52-week range are as stale as its quote.
      const q = rawQ && isFreshQuote(rawQ.regularMarketTime) ? rawQ : null;
      if (!q && !ts.length) return null;

      const rows = [...ts].sort((a, b) => +a.date - +b.date).slice(-6);
      const label = (d: Date) => `${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
      const cr = (v: number | undefined | null) => (v == null ? null : Math.round(v / CR));
      const annual: Fundamentals["annual"] = rows.length
        ? {
            years: rows.map((r) => label(r.date)),
            series: [
              { label: "Sales", values: rows.map((r) => cr(r.totalRevenue)) },
              { label: "Operating Profit", values: rows.map((r) => cr(r.operatingIncome)) },
              { label: "OPM %", values: rows.map((r) => (r.totalRevenue && r.operatingIncome != null ? +((r.operatingIncome / r.totalRevenue) * 100).toFixed(1) : null)) },
              { label: "Net Profit", values: rows.map((r) => cr(r.netIncome)) },
              { label: "EPS in Rs", values: rows.map((r) => r.dilutedEPS ?? null) },
            ],
          }
        : null;

      const roe = profile?.financialData?.returnOnEquity;
      return {
        source: "yahoo",
        basis: null,
        companyId: null,
        classification: { sector: profile?.assetProfile?.sector, industry: profile?.assetProfile?.industry },
        kpi: q
          ? {
              price: q.regularMarketPrice ?? null,
              marketCap: q.marketCap ? `Rs ${Math.round(q.marketCap / CR).toLocaleString("en-IN")} Cr` : null,
              pe: q.trailingPE ?? null,
              bookValue: q.bookValue ?? null,
              divYield: q.dividendYield ?? null, // already a percentage on Yahoo's NSE quotes
              roce: null,
              roe: roe != null ? +(roe * 100).toFixed(1) : null,
              faceValue: null,
              low52w: q.fiftyTwoWeekLow ?? null,
              high52w: q.fiftyTwoWeekHigh ?? null,
            }
          : null,
        industry: null,
        growth: [],
        shareholding: null,
        annual,
        fetchedAt: new Date().toISOString(),
      } satisfies Fundamentals;
    } catch {
      return null;
    }
  });
}

type CalendarRes = { calendarEvents?: { earnings?: { earningsDate?: (Date | string)[]; isEarningsDateEstimate?: boolean }; exDividendDate?: Date | string } };
/** A company's next dates from Yahoo, as IST days "YYYY-MM-DD": results (only when confirmed, not Yahoo's estimate) and ex-dividend. */
export type CompanyCalendar = { results: string | null; exDividend: string | null };

const istDayOrNull = (d: Date | string | undefined): string | null => {
  const t = d == null ? NaN : new Date(d).getTime();
  return Number.isFinite(t) ? istDay(new Date(t)) : null;
};

/** The morning brief's watchlist dates (src/lib/brief/events.ts). Null when Yahoo has nothing for the stock. */
export async function getCompanyCalendar(ticker: string): Promise<CompanyCalendar | null> {
  return cached(`ycal:${ticker}`, 6 * 60 * 60 * 1000, async () => {
    try {
      const live = await getQuote(ticker);
      const symbol = live?.symbol ?? `${ticker}.NS`;
      const res = (await withTimeout(yf.quoteSummary(symbol, { modules: ["calendarEvents"] }, LENIENT) as Promise<CalendarRes>)).calendarEvents;
      if (!res) return null;
      const earnings = res.earnings;
      return { results: earnings?.isEarningsDateEstimate ? null : istDayOrNull(earnings?.earningsDate?.[0]), exDividend: istDayOrNull(res.exDividendDate) };
    } catch {
      return null;
    }
  });
}
