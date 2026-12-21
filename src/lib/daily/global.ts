// The global strip (Brent, USD/INR, gold, US 10-year, US and UK indices, RBI repo) and India VIX.
import type { GlobalRow } from "./types";
import type { PricePoint } from "@/lib/live/yahoo";
import { yahooDailyFor } from "@/lib/live/yahoo";
import { fetchText, parseCsv } from "@/lib/flows/nse";
import { MARKET } from "@/lib/baskets/projection";

export const GLOBAL_SYMBOLS: { symbol: string; key: string; label: string; unit: string; us?: boolean; points?: boolean }[] = [
  { symbol: "BZ=F", key: "brent", label: "Brent crude", unit: "$/bbl" },
  { symbol: "INR=X", key: "usdinr", label: "USD/INR", unit: "₹" },
  { symbol: "GC=F", key: "gold", label: "Gold", unit: "$/oz" },
  { symbol: "^TNX", key: "us10y", label: "US 10-year yield", unit: "%", us: true, points: true },
  { symbol: "^GSPC", key: "sp500", label: "S&P 500", unit: "", us: true },
  { symbol: "^IXIC", key: "nasdaq", label: "Nasdaq", unit: "", us: true },
  { symbol: "^FTSE", key: "ftse", label: "FTSE 100", unit: "" },
];

/**
 * The bar to show and the one before it. A US session dated on `buildDay` is still being traded at
 * build time (11:15 pm IST), so US symbols take the last session before `buildDay`; others the last
 * one on or before it.
 */
export function lastCompleted(points: PricePoint[], buildDay: string, us: boolean): { day: string; close: number; prev: number } | null {
  const ok = points.filter((p) => (us ? p.t < buildDay : p.t <= buildDay));
  if (ok.length < 2) return null;
  const last = ok[ok.length - 1];
  return { day: last.t, close: last.c, prev: ok[ok.length - 2].c };
}

/**
 * A move between two closes, or null when it cannot be told. Identical closes are treated as missing, never as a
 * flat 0: a source that repeats the stale bar (a holiday, a late feed) would otherwise print a false "0.00%".
 * `points`: the change in points (a yield), else in percent.
 */
export function moveBetween(close: number, prev: number, points = false): number | null {
  if (!Number.isFinite(close) || !Number.isFinite(prev) || close === prev) return null;
  if (points) return close - prev;
  return prev > 0 ? (close / prev - 1) * 100 : null;
}

/** One symbol's row as of `buildDay`, fetched from Yahoo; null values when Yahoo fails or has too few bars. */
export async function globalRow(s: (typeof GLOBAL_SYMBOLS)[number], buildDay: string): Promise<GlobalRow> {
  const h = await yahooDailyFor(s.symbol, 15).catch(() => null);
  const l = h ? lastCompleted(h.points, buildDay, !!s.us) : null;
  if (!l) return { key: s.key, label: s.label, value: null, change: null, day: null, unit: s.unit };
  const change = moveBetween(l.close, l.prev, s.points);
  return { key: s.key, label: s.label, value: l.close, change, day: l.day, unit: s.unit };
}

/** The strip's rows, in order. A symbol Yahoo fails on is shown with null values rather than dropped. */
export async function globalStrip(buildDay: string): Promise<GlobalRow[]> {
  const rows = await Promise.all(GLOBAL_SYMBOLS.map((s) => globalRow(s, buildDay)));
  rows.push({ key: "repo", label: "RBI repo rate", value: MARKET.rf * 100, change: null, day: null, unit: "%" });
  return rows;
}

/**
 * India VIX from NSE's daily index close file (ind_close_all_DDMMYYYY.csv). The file has no previous
 * close column, so it is the close less the points change.
 */
export function parseIndiaVix(csv: string, day?: string): { close: number; prev: number } | null {
  const rows = parseCsv(csv);
  const head = rows[0]?.map((h) => h.trim().toLowerCase());
  if (!head) return null;
  const col = (name: string) => head.indexOf(name.toLowerCase());
  const iName = col("Index Name");
  const iClose = col("Closing Index Value");
  const iChange = col("Points Change");
  if (iName < 0 || iClose < 0 || iChange < 0) return null;
  const row = rows.find((r) => r[iName]?.trim().toLowerCase() === "india vix");
  if (!row) return null;
  // With `day`, the row must be dated that day ("04-12-2026"): a file for another session is not this day's VIX.
  if (day) {
    const iDate = col("Index Date");
    const [d, m, y] = (iDate < 0 ? "" : (row[iDate] ?? "").trim()).split("-");
    if (`${y}-${m}-${d}` !== day) return null;
  }
  const close = parseFloat(row[iClose]);
  const change = parseFloat(row[iChange]);
  if (!Number.isFinite(close) || !Number.isFinite(change)) return null;
  return { close, prev: Math.round((close - change) * 1e4) / 1e4 };
}

/** India VIX for the IST day "YYYY-MM-DD", or null when NSE has not posted the file. */
export async function fetchIndiaVix(day: string): Promise<{ close: number; prev: number } | null> {
  const [y, m, d] = day.split("-");
  const csv = await fetchText(`https://nsearchives.nseindia.com/content/indices/ind_close_all_${d}${m}${y}.csv`, "text/csv,*/*");
  return csv ? parseIndiaVix(csv, day) : null;
}
