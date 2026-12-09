// The landing page's "Top movers": the covered companies that rose and fell most over each period
// of the Baskets page's menu (periods.ts, 1D to 3Y). Pure (tested in movers.test.ts);
// landing/market-data.ts feeds it each covered company's price figures from the company table
// (f.priceRet, the price store's figures to one last close) through moverReturnsFromFigures.
import type { FigurePeriod } from "@/lib/prices/figures";
import { PERIODS, type Period } from "./periods";

/** One covered company with its return over each period (missing where its history can't say). */
export type MoverInput = {
  ticker: string;
  name: string;
  /** Its home industry's name (where the company's strongest link is). */
  industry: string;
  /** Its strongest-linked live industry (category "sector") and live policy, by name; absent when it is in none. */
  sector?: string;
  policy?: string;
  /** Why its latest results are marked one-off (./outliers.ts detectOutlier), absent when they aren't. Still
   * ranked (no covered company is left out of the movers); the row carries a "one-off" tag. */
  oneOff?: string;
  ret: Partial<Record<Period, number | null>>;
};
export type Mover = { ticker: string; name: string; industry: string; ret: number; oneOff?: string };
/** A period's lists; `ranked` is how many companies had a figure for it. */
export type PeriodMovers = { gainers: Mover[]; losers: Mover[]; ranked: number };
/** Per period its lists, or null while too few companies have a figure for it (shown as "updating"). */
export type MoversByPeriod = Record<Period, PeriodMovers | null>;

/** The landing page's All / Industries / Policies filter: which companies the movers rank. */
export type MoverFilter = "all" | "sector" | "policy";

/** Ranked per list on the server; the landing page shows the first MOVERS_SHOWN and "Show more" the rest. */
export const MOVERS_N = 20;
export const MOVERS_SHOWN = 5;
// Below this share of companies with a figure, a period's lists would rank whoever loaded, not the
// market: the period shows "updating" instead.
export const MIN_MOVER_COVERAGE = 0.6;

const finite = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);
// Equal moves: A to Z by name, then ticker, so the lists never reshuffle between renders.
const byName = (a: Mover, b: Mover) => a.name.localeCompare(b.name) || a.ticker.localeCompare(b.ticker);

/**
 * The top `n` gainers (rose, biggest first) and losers (fell, biggest fall first) for every period.
 * Every company is ranked, one-off ones too (tagged); a ticker listed twice counts once (its first entry); a company
 * with no figure for a period sits that period out; a flat 0% is neither a gainer nor a loser.
 */
export function rankMovers(rows: MoverInput[], n = MOVERS_N, minCoverage = MIN_MOVER_COVERAGE): MoversByPeriod {
  const seen = new Set<string>();
  const pool = rows.filter((r) => {
    if (seen.has(r.ticker)) return false;
    seen.add(r.ticker);
    return true;
  });
  const out = {} as MoversByPeriod;
  for (const p of PERIODS) {
    const all = pool.flatMap((r): Mover[] =>
      finite(r.ret[p]) ? [{ ticker: r.ticker, name: r.name, industry: r.industry, ret: r.ret[p]!, ...(r.oneOff ? { oneOff: r.oneOff } : {}) }] : [],
    );
    if (!pool.length || all.length < pool.length * minCoverage) {
      out[p] = null;
      continue;
    }
    const gainers = all.filter((m) => m.ret > 0).sort((a, b) => b.ret - a.ret || byName(a, b)).slice(0, n);
    const losers = all.filter((m) => m.ret < 0).sort((a, b) => a.ret - b.ret || byName(a, b)).slice(0, n);
    out[p] = { gainers, losers, ranked: all.length };
  }
  return out;
}

/**
 * The movers under each filter: "all" ranks every covered company (tagged with its home industry),
 * "sector" only those in a live industry and "policy" only those in a live policy, each row tagged
 * with its industry or policy of that kind. Coverage is counted within each filter's own companies.
 */
export function rankMoversByFilter(rows: MoverInput[], n = MOVERS_N, minCoverage = MIN_MOVER_COVERAGE): Record<MoverFilter, MoversByPeriod> {
  const only = (kind: "sector" | "policy") => rows.flatMap((r) => (r[kind] ? [{ ...r, industry: r[kind]! }] : []));
  return { all: rankMovers(rows, n, minCoverage), sector: rankMovers(only("sector"), n, minCoverage), policy: rankMovers(only("policy"), n, minCoverage) };
}

/** A stock's price figures per period as the company table carries them (SupplierFinancials.priceRet). */
export type FigureReturns = Partial<Record<FigurePeriod, number | null>>;

/**
 * A yearly rate (CAGR, %) over `years` turned into the total change over those years, %:
 * ((1 + c/100)^years − 1) × 100. Null in, null out.
 */
export function totalFromCagr(cagrPct: number | null | undefined, years: number): number | null {
  return finite(cagrPct) ? (Math.pow(1 + cagrPct / 100, years) - 1) * 100 : null;
}

/**
 * A stock's return over each period of the menu, %, from its price figures (src/lib/prices/figures.ts,
 * laid onto the company table as f.priceRet): the stock pop-up and the Pro tables read the same
 * numbers, to the same last close. 1D to 1Y are the figures as they are; the menu's 3Y is a total
 * return (as the industry heatmap's 3Y is), while the figures carry 3Y as a yearly rate, so it is
 * turned back into the change over the three years. A period the figures leave blank (a recent
 * listing, or no figures at all yet) is missing here too: it sits that period out, and with too few
 * companies left the period reads "updating". Nothing is worked out from charts or a live quote.
 */
export function moverReturnsFromFigures(ret: FigureReturns | null | undefined): Partial<Record<Period, number>> {
  const out: Partial<Record<Period, number>> = {};
  if (!ret) return out;
  for (const p of PERIODS) {
    const v = p === "3Y" ? totalFromCagr(ret["3Y"], 3) : ret[p];
    if (finite(v)) out[p] = v;
  }
  return out;
}
