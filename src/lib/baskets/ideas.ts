// Basket ideas: ready-made stock lists, re-ranked from the latest prices and the maps. The pure
// rules live here (tested in ideas.test.ts); ideas-data.ts feeds them each stock's price figures (the
// company table's f.priceRet, the same returns the stock pop-up shows) and its stored closes (for
// what the figures don't carry: the 2-year return and the listing day).
import { fmtMonth, signedPct } from "@/lib/format";
import type { ChartRange } from "@/lib/live/yahoo";
import { kpiScreens, type KpiStock } from "./kpi-screens";
import { totalFromCagr, type FigureReturns } from "./movers";
import { ONE_OFF_NOTE } from "./outliers";

const DAY = 86_400_000;

/**
 * Lookbacks the "Top performers" idea ranks over, each opening the basket chart on that range.
 * `figure`: the price figure the return is (6M and 1Y as they are; 3Y and 5Y are yearly rates there,
 * turned back into the change over the years), so a stock's figure here is the one its pop-up shows.
 * The figures have no 2-year return: 2Y is measured on the stock's stored closes, to the same day.
 */
export const TOP_PERIODS = [
  { id: "6M", days: 183, long: "6 months", figure: "6M", years: 0 },
  { id: "1Y", days: 365, long: "year", figure: "1Y", years: 0 },
  { id: "2Y", days: 730, long: "2 years", figure: null, years: 0 },
  { id: "3Y", days: 1095, long: "3 years", figure: "3Y", years: 3 },
  { id: "5Y", days: 1826, long: "5 years", figure: "5Y", years: 5 },
] as const satisfies readonly { id: ChartRange; days: number; long: string; figure: keyof FigureReturns | null; years: number }[];
export type TopPeriod = (typeof TOP_PERIODS)[number]["id"];

/**
 * One stock's price facts for the day: when its stored history starts (null with no closes read), its
 * return over each lookback (missing where it has none), and its change since its first close.
 */
export type PriceStat = { first: string | null; ret: Partial<Record<TopPeriod, number>>; sinceFirst: number | null };
export type PriceSnapshot = { asOf: string; stats: Record<string, PriceStat> };

// A history reaching back to within this many days of a lookback's start still covers it (weekly
// bars, holidays, and the 5-year fetch starting a few days short of 5 years).
const COVER_SLACK_DAYS = 14;

const finite = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

/**
 * A stock's price facts to the day `now` falls on: the lookbacks the price figures carry read from
 * `figures` (f.priceRet: 6M and 1Y as they are, 3Y and 5Y from yearly rates to totals; blank stays
 * blank, never worked out again from the closes), and from its stored closes (oldest first; any after
 * the day left out) the 2-year return, measured from the last close on or before its first day, its
 * first close and the change since it. Null with neither.
 */
export function priceStat(points: { t: string; c: number }[] | null | undefined, now: number, figures?: FigureReturns | null): PriceStat | null {
  const day = new Date(now).toISOString().slice(0, 10);
  const pts = (points ?? []).filter((p) => p.t.slice(0, 10) <= day);
  const ret: PriceStat["ret"] = {};
  for (const p of TOP_PERIODS) {
    if (!p.figure) continue;
    const v = p.years ? totalFromCagr(figures?.[p.figure], p.years) : figures?.[p.figure];
    if (finite(v)) ret[p.id] = v;
  }
  if (pts.length < 2) return Object.keys(ret).length ? { first: null, ret, sinceFirst: null } : null;
  const last = pts[pts.length - 1].c;
  const first = pts[0];
  for (const p of TOP_PERIODS) {
    if (p.figure) continue;
    const start = now - p.days * DAY;
    if (Date.parse(first.t) > start + COVER_SLACK_DAYS * DAY) continue;
    let base = first.c;
    for (const pt of pts) {
      if (Date.parse(pt.t) > start) break;
      base = pt.c;
    }
    if (base > 0) ret[p.id] = (last / base - 1) * 100;
  }
  return { first: first.t, ret, sinceFirst: first.c > 0 ? (last / first.c - 1) * 100 : null };
}

/** `stat`: a few words on why the stock is in the list, short enough for a card's row. */
export type IdeaStock = { ticker: string; stat: string };
export type Idea = {
  id: string;
  title: string;
  /** One line for the card. */
  blurb: string;
  /** How the list is chosen, in one short line for the idea's page. */
  rule: string;
  /** The range the idea's chart opens on. */
  range: ChartRange;
  stocks: IdeaStock[];
  /** The list's equal-weight return over `retLabel`: the average here, then the page's own backtest for the cards (withBacktestReturns). */
  ret: number | null;
  retLabel: string;
  /**
   * Each stock is backtested from its own listing day (Recent listings): one listed during the
   * range joins the basket on its first trading day at an equal share of the basket then, the others
   * sold down in proportion to pay for it (backtest.ts, JoinOptions), instead of being left out.
   */
  joinAtListing?: boolean;
};

/** What the rules need about each listed stock, from the maps and the company table. */
export type IdeaStockInfo = KpiStock & {
  ticker: string;
  name: string;
  mcapCr: number | null;
  roce: number | null;
  /** Book value per share from the company table (negative when the company owes more than it owns). */
  book?: number | null;
  /** Industry maps the company is in (policy maps not counted). */
  industries: number;
  /** Policy maps (PLI, ALMM…) it is also in: with the industries, the "chains" /connections counts. */
  policies?: number;
  /** Its price history starts at a listing that wasn't an IPO (a REIT or InvIT, or a demerger). */
  notIpo?: boolean;
  /** Its strongest place in a layer few listed companies supply (null if none). */
  scarce: { listed: number; strength: number; layer: string; industry: string } | null;
};

/**
 * How many industry and policy maps a company is in, as /connections counts them: a policy map
 * (PLI, ALMM) isn't another industry it sells into, and the Nifty 50 (an index) is neither.
 */
export function themeFootprint(
  slugs: readonly string[],
  categoryOf: (slug: string) => "sector" | "policy" | "index" | undefined,
): { industries: number; policies: number } {
  let industries = 0;
  let policies = 0;
  for (const slug of slugs) {
    const c = categoryOf(slug) ?? "sector";
    if (c === "policy") policies++;
    else if (c === "sector") industries++;
  }
  return { industries, policies };
}

const TOP_N = 10;
const LIST_N = 12;
const QUALITY_MIN_MCAP_CR = 1000;
const IPO_WINDOW_DAYS = 730;
// The chart ranges a Recent listings backtest can open on, shortest first, with the days each
// covers: the shortest one reaching back to the earliest listing in the list is used.
const SINCE_RANGES = [
  { id: "1M", days: 28 },
  { id: "6M", days: 180 },
  { id: "1Y", days: 362 },
  { id: "2Y", days: IPO_WINDOW_DAYS },
] as const satisfies readonly { id: ChartRange; days: number }[];

/** The shortest chart range whose first day is on or before `first` (the earliest listing). */
export function sinceRange(first: string, now: number): ChartRange {
  const age = (now - Date.parse(first)) / DAY;
  return (SINCE_RANGES.find((r) => r.days >= age) ?? SINCE_RANGES[SINCE_RANGES.length - 1]).id;
}

/** The Recent listings method, in the words its "i" and page use. */
export const SINCE_LISTING_NOTE =
  "Each stock is counted from its first trading day: its equal share of the money is set aside on the first day and waits in cash until it lists, so it adds its share times its return since listing.";

/** What the ROCE rule reads: the company table's ROCE, P/E, book value per share, yearly net profit (fiscal-year columns) and kind. */
export type RoceInput = {
  roce: number | null | undefined;
  pe?: number | null;
  book?: number | null;
  np?: readonly (number | null)[] | null;
  kind?: IdeaStockInfo["kind"];
};

/**
 * ROCE means something only for a company that earns a profit on positive equity: on negative or
 * near-zero equity (a loss-making company that owes more than it owns) the ratio can read as 50%+
 * while the business loses money. So it needs a positive P/E, a profit in the latest year and a
 * book value that isn't negative. And an operating company: a lender's or an insurer's ROCE means
 * nothing (financials/kinds.ts; the company table empties it for them anyway). The one rule for
 * every ROCE the site ranks or shows: Highest ROCE here, the landing's stock screens and sector
 * medians (sector-content/insights.ts), and the Pro tables column.
 */
export function roceMeaningful(s: RoceInput): boolean {
  // The latest column must be there too: a company with no figures for the latest fiscal year (a new
  // listing, a year-end change) can't show its profit is real.
  const np = s.np?.length ? s.np[s.np.length - 1] : null;
  return (s.kind ?? "operating") === "operating" && s.roce != null && s.pe != null && s.pe > 0 && np != null && np > 0 && !(s.book != null && s.book <= 0);
}

const pctTxt = (v: number) => signedPct(v);
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const monthYear = (t: string) => fmtMonth(t);

/**
 * Every idea for the day. An idea with no stocks (no price data yet, say) is left out. Companies
 * with a one-off year (outlier, ./outliers.ts) are in none of them: a ranking on distorted figures
 * (or a price move on a one-off) mostly ranks the one-off. Users can still add them to their own baskets.
 */
export function buildIdeas(all: IdeaStockInfo[], snap: PriceSnapshot, now: number, keepEmpty = false): Idea[] {
  const stocks = all.filter((s) => !s.outlier);
  const stat = (t: string) => snap.stats[t];
  const ret1y = (list: string[]) => mean(list.map((t) => stat(t)?.ret["1Y"]).filter((v): v is number => v != null));
  const ideas: Idea[] = [];

  for (const p of TOP_PERIODS) {
    const ranked = stocks
      .filter((s) => stat(s.ticker)?.ret[p.id] != null)
      .sort((a, b) => stat(b.ticker).ret[p.id]! - stat(a.ticker).ret[p.id]! || a.name.localeCompare(b.name))
      .slice(0, TOP_N);
    ideas.push({
      id: `top-${p.id.toLowerCase()}`,
      title: `Biggest gainers · ${p.id}`,
      blurb: `The ${TOP_N} covered stocks that rose most over the past ${p.long}.`,
      rule: `The ${TOP_N} biggest gainers over the past ${p.long} across covered companies, re-ranked daily. ${ONE_OFF_NOTE} Past returns, not a recommendation.`,
      range: p.id,
      stocks: ranked.map((s) => ({ ticker: s.ticker, stat: pctTxt(stat(s.ticker).ret[p.id]!) })),
      ret: mean(ranked.map((s) => stat(s.ticker).ret[p.id]!)),
      retLabel: p.id,
    });
  }

  const quality = stocks
    .filter((s) => roceMeaningful(s) && (s.mcapCr ?? 0) >= QUALITY_MIN_MCAP_CR)
    .sort((a, b) => b.roce! - a.roce! || a.name.localeCompare(b.name))
    .slice(0, LIST_N);
  ideas.push({
    id: "quality",
    title: "Highest ROCE",
    blurb: "The highest return on capital employed, lenders and insurers aside: Quality lenders and Insurer value rank them.",
    rule: `Highest ROCE among covered companies, among profitable companies (a P/E and a profit in the latest year) with positive book value, worth ₹${QUALITY_MIN_MCAP_CR.toLocaleString("en-IN")} Cr or more: ROCE on a loss or negative equity isn't meaningful. Lenders and insurers are left out, as ROCE means nothing for them: Quality lenders and Insurer value rank them. ${ONE_OFF_NOTE}`,
    range: "1Y",
    stocks: quality.map((s) => ({ ticker: s.ticker, stat: `ROCE ${s.roce!.toFixed(0)}%` })),
    ret: ret1y(quality.map((s) => s.ticker)),
    retLabel: "1Y",
  });

  const scarce = stocks
    .filter((s) => s.scarce)
    .sort((a, b) => a.scarce!.listed - b.scarce!.listed || b.scarce!.strength - a.scarce!.strength || (b.mcapCr ?? -1) - (a.mcapCr ?? -1))
    .slice(0, LIST_N);
  ideas.push({
    id: "bottlenecks",
    title: "Scarce suppliers",
    blurb: "Listed companies in supply-chain layers that only one or two listed names supply.",
    rule: `Companies in supply-chain layers that only one or two listed companies supply, scarcest first. ${ONE_OFF_NOTE}`,
    range: "1Y",
    stocks: scarce.map((s) => ({ ticker: s.ticker, stat: s.scarce!.listed === 1 ? "sole listed name" : "1 of 2 listed" })),
    ret: ret1y(scarce.map((s) => s.ticker)),
    retLabel: "1Y",
  });

  const cross = stocks
    .filter((s) => s.industries >= 3)
    .sort((a, b) => b.industries - a.industries || (b.mcapCr ?? -1) - (a.mcapCr ?? -1))
    .slice(0, 15);
  ideas.push({
    id: "cross-industry",
    title: "In 3+ industries",
    blurb: "Companies that turn up in three or more industry maps (policy maps not counted).",
    rule: `Companies in three or more industry maps, widest reach first. ${ONE_OFF_NOTE}`,
    range: "1Y",
    stocks: cross.map((s) => ({ ticker: s.ticker, stat: s.policies ? `${s.industries} industries + ${s.policies} ${s.policies === 1 ? "policy" : "policies"}` : `${s.industries} industries` })),
    ret: ret1y(cross.map((s) => s.ticker)),
    retLabel: "1Y",
  });

  // The listing day is the stock's first stored close: one with no closes read can't be placed.
  const listed = (t: string) => stat(t)?.first ?? null;
  const ipos = stocks
    .filter((s) => {
      const first = listed(s.ticker);
      return first != null && !s.notIpo && Date.parse(first) > now - IPO_WINDOW_DAYS * DAY;
    })
    // Every one of them: the rule says "the past two years", so no cap leaves listings out.
    .sort((a, b) => Date.parse(listed(b.ticker)!) - Date.parse(listed(a.ticker)!) || a.name.localeCompare(b.name));
  const earliest = ipos.reduce<string | null>((m, s) => (!m || listed(s.ticker)! < m ? listed(s.ticker) : m), null);
  ideas.push({
    id: "recent-ipos",
    title: "Recent listings",
    blurb: "Covered companies that listed in the past two years, each counted from its listing day.",
    rule: `Every covered company listed in the past two years, newest first; REITs, InvITs and demergers left out. ${ONE_OFF_NOTE} ${SINCE_LISTING_NOTE}`,
    range: earliest ? sinceRange(earliest, now) : "1Y",
    stocks: ipos.map((s) => ({ ticker: s.ticker, stat: `listed ${monthYear(listed(s.ticker)!)}` })),
    ret: mean(ipos.map((s) => stat(s.ticker).sinceFirst).filter(finite)),
    retLabel: "since listing",
    joinAtListing: true,
  });

  // Screens on the company table's figures (kpi-screens.ts): today's list, backtested over the past year.
  for (const k of kpiScreens(stocks)) {
    ideas.push({ ...k, range: "1Y", ret: ret1y(k.stocks.map((s) => s.ticker)), retLabel: "1Y" });
  }

  return keepEmpty ? ideas : ideas.filter((i) => i.stocks.length > 0);
}

/**
 * Every rule-based basket's id, name and one line, without prices: what the sitemap and llms.txt
 * list. The same rules run on no stocks, so a new rule shows up there with nothing else to edit.
 */
export function ideaCatalog(): Pick<Idea, "id" | "title" | "blurb" | "rule">[] {
  return buildIdeas([], { asOf: "", stats: {} }, 0, true).map(({ id, title, blurb, rule }) => ({ id, title, blurb, rule }));
}

/** A rule-based basket with no stocks today because its figures aren't added yet (kpi-screens.ts screensAwaitingFigures). */
export type AwaitingIdea = Idea & { awaiting?: string };

/**
 * The day's ideas plus each screen still waiting on figures, as an empty idea carrying the line
 * that says so: the Baskets page lists it (so it isn't reachable by URL only) without reading as
 * "no company passes". In the catalog's order after the day's ideas; a screen with stocks today is
 * never marked.
 */
export function withAwaitingFigures(ideas: Idea[], awaiting: Record<string, string>): AwaitingIdea[] {
  const have = new Set(ideas.map((i) => i.id));
  const empty = buildIdeas([], { asOf: "", stats: {} }, 0, true).filter((i) => awaiting[i.id] && !have.has(i.id));
  return [...ideas, ...empty.map((i) => ({ ...i, stocks: [], ret: null, awaiting: awaiting[i.id] }))];
}

/** What a card needs from the idea's own backtest: the basket's return and each held stock's. */
export type IdeaBacktest = { ret: number; holdings: { ticker: string; ret: number }[] };

/**
 * The cards' basket figure from the same backtest the idea's page runs (bought at equal weights on
 * the first day of `range` and held; Recent listings: each stock from its listing day), so the card
 * and the page show one number for the basket. Each row keeps its own figure: a top-performers row
 * its price figure over the period (the stock pop-up's number, which the list was ranked on); a
 * Recent listings row just its listing month (the stock's return since then is the page's Return
 * column and its chart line, read from the browser's own backtest). With no backtest the basket
 * figure is left out rather than shown from a different calculation.
 */
export function withBacktestReturns(ideas: Idea[], backtests: Record<string, IdeaBacktest | null>): Idea[] {
  return ideas.map((idea) => {
    const label = idea.joinAtListing ? "since listing" : idea.range;
    const bt = backtests[idea.id];
    return { ...idea, ret: bt ? bt.ret : null, retLabel: label };
  });
}
