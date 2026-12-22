// The arithmetic behind every figure worked out from a list of numbers or a price line: median,
// mean, sample standard deviation, volatility, beta, Sharpe, Sortino and the yearly growth rate
// (CAGR). One definition of each, so the same figure reads the same on every page. Pure and
// dependency-free (client-safe).
//
// Conventions, the ones the basket page's stats grid (baskets/stats.ts) shows:
// - Returns are simple bar returns: close ÷ previous close − 1 (not log returns).
// - Volatility is the sample standard deviation of those returns (mean removed, divided by n − 1),
//   annualised by √(bars a year): 252 for daily bars, 52 weekly, 12 monthly.
// - Beta is the slope of a line's bar returns on its benchmark's: their covariance over the
//   benchmark's variance.
// - Sharpe and Sortino measure each bar's return above the risk-free rate (the RBI repo rate,
//   MARKET.rf in baskets/projection.ts) spread evenly over the year's bars; Sortino's downside
//   deviation counts only the bars below that rate.
// - CAGR is given only over MIN_CAGR_YEARS or longer: over a few months it misleads (+25% in four
//   months reads +95% a year), and over one year it is the return itself, re-scaled by a calendar
//   a few days off. Under it, the plain return is shown instead.

/** Trading days a year on NSE, the bars a year of daily prices count as. */
export const TRADING_DAYS = 252;

/** The shortest span, in years, a yearly growth rate (CAGR) is given for. */
export const MIN_CAGR_YEARS = 1.1;

const DAY_MS = 86_400_000;

/** The change from one price to another, %; null when either is missing. */
export const changePct = (from: number | null | undefined, to: number | null | undefined): number | null => (from && to != null && from > 0 ? (to / from - 1) * 100 : null);

/** The middle value of a list (the mean of the two middle ones for an even count); null when empty. */
export function median(xs: readonly number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * The upper median: the middle value for an odd count, the higher of the two middle ones for an
 * even count (never an average, so it is always one of the values); null when empty. The heatmaps
 * size their tiles against it.
 */
export function upperMedian(xs: readonly number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[s.length >> 1];
}

/** The average; null when empty. */
export function mean(xs: readonly number[]): number | null {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

/** Sample standard deviation (mean removed, n − 1); null under two values. */
export function sampleSd(xs: readonly number[]): number | null {
  if (xs.length < 2) return null;
  const m = mean(xs)!;
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
}

/** Simple returns from one close to the next (fractions), oldest first. */
export function barReturns(closes: readonly number[]): number[] {
  return closes.slice(1).map((c, i) => c / closes[i] - 1);
}

/** Annualised volatility (a fraction) of bar returns taken `perYear` times a year; null under two returns. */
export function annualVol(returns: readonly number[], perYear: number): number | null {
  const sd = sampleSd(returns);
  return sd == null ? null : sd * Math.sqrt(perYear);
}

/**
 * Beta: the slope of `ys` (a line's bar returns) on `xs` (the benchmark's, same bars), their
 * covariance over the variance of `xs`. Null under two pairs or when the benchmark never moves.
 */
export function slope(ys: readonly number[], xs: readonly number[]): number | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return null;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += xs[i];
    my += ys[i];
  }
  mx /= n;
  my /= n;
  let cov = 0;
  let vx = 0;
  for (let i = 0; i < n; i++) {
    cov += (xs[i] - mx) * (ys[i] - my);
    vx += (xs[i] - mx) ** 2;
  }
  return vx > 0 ? cov / vx : null;
}

// A line whose bar returns spread less than this never moved (a signal that stayed in cash): it has
// no risk to measure a return against.
const FLAT = 1e-9;

/** Each bar's return above the risk-free rate `rf` (a yearly fraction) spread evenly over `perYear` bars. */
const excess = (returns: readonly number[], perYear: number, rf: number) => returns.map((r) => r - rf / perYear);

/** Sharpe ratio, annualised: the mean bar return above `rf` over the bars' standard deviation. Null for a flat line. */
export function sharpe(returns: readonly number[], perYear: number, rf: number): number | null {
  const sd = sampleSd(returns);
  if (sd == null || sd <= FLAT) return null;
  return (mean(excess(returns, perYear, rf))! / sd) * Math.sqrt(perYear);
}

/**
 * Sortino ratio, annualised: the mean bar return above `rf` over the downside deviation (the root
 * mean square of the shortfalls below `rf`, every bar counted). Null for a flat line or one never
 * below `rf`.
 */
export function sortino(returns: readonly number[], perYear: number, rf: number): number | null {
  const sd = sampleSd(returns);
  if (sd == null || sd <= FLAT) return null;
  const ex = excess(returns, perYear, rf);
  const down = Math.sqrt(ex.reduce((a, x) => a + Math.min(0, x) ** 2, 0) / ex.length);
  return down > 0 ? (mean(ex)! / down) * Math.sqrt(perYear) : null;
}

/** Years from one ISO day to another, by the calendar (365.25 days a year). */
export function yearsBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / (365.25 * DAY_MS);
}

/**
 * The yearly growth rate (a fraction) that takes `start` to `end` over `years`: (end ÷ start)^(1/years) − 1.
 * Null unless both ends are positive and `years` is.
 */
export function cagrOf(start: number | null | undefined, end: number | null | undefined, years: number): number | null {
  if (start == null || end == null || !Number.isFinite(start) || !Number.isFinite(end) || !(start > 0) || !(end > 0) || !(years > 0)) return null;
  return Math.pow(end / start, 1 / years) - 1;
}
