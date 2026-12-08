// Pro tables: figures worked out from the company table's own yearly revenue and profit (its
// fiscal-year columns) and its price, P/E and dividend yield. Pure: no second source, so every
// figure agrees with the company table's snapshot (one snapshot date). Each returns null when its
// inputs aren't all there.
import { cagrOf } from "@/lib/math";

const fin = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
type Series = readonly (number | null | undefined)[];

/** The latest index with a revenue figure; -1 with none. */
export function lastIndex(rev: Series): number {
  let i = rev.length - 1;
  while (i >= 0 && !fin(rev[i])) i--;
  return i;
}

/** The yearly rate (%) over `years` back from index `last` (lib/math.ts cagrOf); both ends must be positive. */
export function growthOver(series: Series, last: number, years: number): number | null {
  if (last < years) return null;
  const g = cagrOf(series[last - years], series[last], years);
  return g == null ? null : g * 100;
}

/** All five years from `last` back are figures. */
function fiveYears(series: Series, last: number): number[] | null {
  if (last < 4) return null;
  const out = series.slice(last - 4, last + 1);
  return out.every(fin) ? (out as number[]) : null;
}

/** In how many of the last 4 years revenue grew (0 to 4); needs all five years. */
export function growthYears(rev: Series, last: number): number | null {
  const y = fiveYears(rev, last);
  return y && y.slice(1).filter((v, i) => v > y[i]).length;
}

/** In how many of the last 5 years there was a net profit (0 to 5); needs all five years. */
export function profitYears(np: Series, last: number): number | null {
  const y = fiveYears(np, last);
  return y && y.filter((v) => v > 0).length;
}

/** Net margin (%) in year `i`: profit over revenue, revenue positive. */
export function marginAt(rev: Series, np: Series, i: number): number | null {
  const r = rev[i], p = np[i];
  return i >= 0 && fin(r) && r > 0 && fin(p) ? (p / r) * 100 : null;
}

/** The average net margin (%) over the `n` years to `last`; needs every one of them. */
export function marginAverage(rev: Series, np: Series, last: number, n: number): number | null {
  if (last < n - 1) return null;
  let sum = 0;
  for (let i = last - n + 1; i <= last; i++) {
    const m = marginAt(rev, np, i);
    if (m == null) return null;
    sum += m;
  }
  return sum / n;
}

/** Market cap over the latest year's revenue (both ₹ crore). */
export function priceToSales(mcap: number | null | undefined, revenue: number | null | undefined): number | null {
  return fin(mcap) && fin(revenue) && revenue > 0 ? mcap / revenue : null;
}

/** Earnings over price (%): 100 ÷ P/E, for a positive P/E. */
export function earningsYield(pe: number | null | undefined): number | null {
  return fin(pe) && pe > 0 ? 100 / pe : null;
}

/** The share of profit paid out as dividends (%): dividend yield × P/E (dividend per share over earnings per share). */
export function payoutRatio(divYield: number | null | undefined, pe: number | null | undefined): number | null {
  return fin(divYield) && divYield >= 0 && fin(pe) && pe > 0 ? divYield * pe : null;
}

/** Return above the risk-free rate per unit of volatility (Sharpe); all three in % a year. */
export function sharpeOf(ret1y: number | null | undefined, vol: number | null | undefined, rfPct: number): number | null {
  return fin(ret1y) && fin(vol) && vol > 0 ? (ret1y - rfPct) / vol : null;
}
