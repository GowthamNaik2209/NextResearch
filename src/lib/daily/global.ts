// The global strip (Brent, USD/INR, gold, US 10-year, US and UK indices, RBI repo) and India VIX.
// The night's build reads the strip once (globalStrip). After the edition is published the strip is read
// again every hour (liveStrip, called by global-refresh.ts), so the US close, which comes at about
// 2:30 am IST, and the day's oil, gold and rupee moves reach the page.
import type { GlobalRow } from "./types";
import { istDay } from "./dates";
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

type GlobalSymbol = (typeof GLOBAL_SYMBOLS)[number];

/** A symbol's row from its bar and the one before; null values when there is no such pair. */
function rowFrom(s: GlobalSymbol, l: ReturnType<typeof lastCompleted>): GlobalRow {
  if (!l) return { key: s.key, label: s.label, value: null, change: null, day: null, unit: s.unit };
  return { key: s.key, label: s.label, value: l.close, change: moveBetween(l.close, l.prev, s.points), day: l.day, unit: s.unit };
}

const repoRow = (): GlobalRow => ({ key: "repo", label: "RBI repo rate", value: MARKET.rf * 100, change: null, day: null, unit: "%" });

/** One symbol's row as of `buildDay`, fetched from Yahoo; null values when Yahoo fails or has too few bars. */
export async function globalRow(s: GlobalSymbol, buildDay: string): Promise<GlobalRow> {
  const h = await yahooDailyFor(s.symbol, 15).catch(() => null);
  return rowFrom(s, h ? lastCompleted(h.points, buildDay, !!s.us) : null);
}

/** The strip's rows, in order. A symbol Yahoo fails on is shown with null values rather than dropped. */
export async function globalStrip(buildDay: string): Promise<GlobalRow[]> {
  const rows = await Promise.all(GLOBAL_SYMBOLS.map((s) => globalRow(s, buildDay)));
  rows.push(repoRow());
  return rows;
}

const NEW_YORK = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
/** New York minutes after midnight from which that day's US session counts as closed (4:15 pm; the bell is at 4:00 pm). */
const US_CLOSED_FROM = 16 * 60 + 15;

/**
 * The last day whose US session has closed at `now`: New York's own date from 4:15 pm there, else the day
 * before. New York's clock is used, so summer time needs no handling. A weekend or holiday date simply has no bar.
 */
export function usThrough(now: Date): string {
  const p = Object.fromEntries(NEW_YORK.formatToParts(now).map((x) => [x.type, x.value]));
  const today = `${p.year}-${p.month}-${p.day}`;
  if (Number(p.hour) * 60 + Number(p.minute) >= US_CLOSED_FROM) return today;
  return new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
}

/**
 * New York's calendar day of an instant. The hourly re-read files US bars under it: Yahoo stamps a session's
 * bar at its open (9:30 am New York) once settled, but at the last trade (4:00 pm, already the next day
 * in IST) just after the bell. Both are the same New York day.
 */
export function nyDay(d: Date): string {
  const p = Object.fromEntries(NEW_YORK.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/**
 * The strip as it stands at `now`, for the hourly re-read: US rows show the last session that has closed,
 * the others (oil, gold, the rupee, the FTSE) their latest bar, which is the price being traded while
 * that market is open.
 */
export async function liveStrip(now: Date): Promise<GlobalRow[]> {
  const us = usThrough(now);
  const today = istDay(now.getTime());
  const rows = await Promise.all(
    GLOBAL_SYMBOLS.map(async (s) => {
      const h = await yahooDailyFor(s.symbol, 15, s.us ? nyDay : undefined).catch(() => null);
      return rowFrom(s, h ? lastCompleted(h.points, s.us ? us : today, false) : null);
    }),
  );
  rows.push(repoRow());
  return rows;
}

/**
 * Whether an edition carries the strip at all. The build puts it on a market day's edition only; a closed
 * day's edition (a weekend, a holiday) has none, and the hourly re-read does not add one.
 */
export function carriesStrip(marketDay: boolean, stored: GlobalRow[] | undefined): boolean {
  return marketDay || !!stored?.length;
}

const sameRow = (a: GlobalRow | undefined, b: GlobalRow) => !!a && a.value === b.value && a.change === b.change && a.day === b.day;

/**
 * The stored strip with the new readings laid over it, or null when there is nothing to write: Yahoo gave
 * no row a value, or every row reads as stored. A row Yahoo failed on this time keeps its stored reading,
 * and so does one where Yahoo only repeats the stored figure as a newer bar with no move to show.
 */
export function refreshedStrip(stored: GlobalRow[], fresh: GlobalRow[]): GlobalRow[] | null {
  if (!fresh.some((r) => r.key !== "repo" && r.value != null)) return null;
  const old = new Map(stored.map((r) => [r.key, r]));
  const repeats = (r: GlobalRow, o: GlobalRow | undefined) => !!o && r.change == null && o.change != null && r.value === o.value;
  const next = fresh.map((r) => (r.value == null || repeats(r, old.get(r.key)) ? (old.get(r.key) ?? r) : r));
  return next.length === stored.length && next.every((r) => sameRow(old.get(r.key), r)) ? null : next;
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
