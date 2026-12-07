// The Results section: which filings count as "reported", and one scorecard row per company from
// Screener's quarterly table. Pure; the build fetches the table (getQuarters) and the stock's move.
import type { Filing } from "@/lib/filings/classify";
import type { Quarters } from "@/lib/live/screener-company";
import type { ResultRow } from "./types";

/** A results filing that is the results themselves: not a clarification request, not a resubmission. */
export function isReported(f: Pick<Filing, "type" | "subject" | "summary">): boolean {
  if (f.type !== "results") return false;
  return !/clarification/i.test(f.subject) && !/re-?submi(t|tted|ssion)/i.test(`${f.subject} ${f.summary}`);
}

const round1 = (v: number) => Math.round(v * 10) / 10;

/** Percent change on a base that is positive; a change off zero or a loss means nothing, so null. */
function yoyPct(now: number | null, before: number | null): number | null {
  return now == null || before == null || before <= 0 ? null : round1(((now - before) / before) * 100);
}

export type ResultMove = {
  companyName: string;
  slug: string;
  stockPct: number | null;
  volumeMultiple: number | null;
  /** The quarter the filing is for ("Sep 2026"); when Screener's latest column is another one, the figures are not ready. */
  expectedQuarter?: string;
};

/** The column of the same quarter a year before `label` ("Sep 2026" -> "Sep 2025"), matched by label; -1 when absent. */
export function yearAgoIndex(quarters: string[], label: string): number {
  const m = /^([A-Za-z]{3}) (\d{4})$/.exec(label.trim());
  if (!m) return -1;
  const want = `${m[1]} ${Number(m[2]) - 1}`.toLowerCase();
  return quarters.findIndex((q) => q.trim().toLowerCase() === want);
}

/**
 * The latest quarter against the same quarter a year earlier, found by its label (a gap in Screener's
 * columns must not compare the wrong quarter; with no year-ago column the changes are null). With no table, or a table that has not reached the filed quarter, the row carries only
 * the move and `figuresReady` is false.
 */
export function resultRow(q: Quarters | null, ticker: string, move: ResultMove): ResultRow {
  const base = { ticker, companyName: move.companyName, slug: move.slug, stockPct: move.stockPct, volumeMultiple: move.volumeMultiple, lateOn: null };
  const last = q ? q.quarters.length - 1 : -1;
  if (!q || last < 0 || (move.expectedQuarter && q.quarters[last] !== move.expectedQuarter)) {
    return { ...base, quarter: move.expectedQuarter ?? "", revenue: null, revenueYoyPct: null, opMarginPct: null, opMarginYoyPts: null, netProfit: null, netProfitYoyPct: null, figuresReady: false };
  }
  const prev = yearAgoIndex(q.quarters, q.quarters[last]);
  const at = (v: (number | null)[], i: number) => (i >= 0 ? (v[i] ?? null) : null);
  const opm = at(q.opm, last);
  const opmBefore = at(q.opm, prev);
  return {
    ...base,
    quarter: q.quarters[last],
    revenue: at(q.sales, last),
    revenueYoyPct: yoyPct(at(q.sales, last), at(q.sales, prev)),
    opMarginPct: opm,
    opMarginYoyPts: opm != null && opmBefore != null ? round1(opm - opmBefore) : null,
    netProfit: at(q.netProfit, last),
    netProfitYoyPct: yoyPct(at(q.netProfit, last), at(q.netProfit, prev)),
    figuresReady: true,
  };
}
