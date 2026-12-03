// Pure helpers for scripts/import-index-history.ts: reading NSE's Historical Data CSV export of an
// index (columns Date, Open, High, Low, Close; dates like 14-Jan-2019) and choosing the rows to store.
// No I/O, so they are unit-tested.
// Older NSE exports are close-only: open, high and low are then null.
export type IndexBar = { t: string; o: number | null; h: number | null; l: number | null; c: number };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "14-Jan-2019" as "2019-01-14", or null. */
export function parseNseDate(s: string): string | null {
  const m = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/.exec(s.trim());
  if (!m) return null;
  const mo = MONTHS.indexOf(m[2].toLowerCase());
  if (mo < 0) return null;
  return `${m[3]}-${String(mo + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim());
}

/** The bars of an NSE history CSV, in file order; rows with a bad date or no valid close are skipped, a dash for open/high/low gives null. */
export function parseNseHistory(text: string): IndexBar[] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  const head = splitCsvLine(lines[0] ?? "").map((h) => h.toLowerCase());
  const col = (name: string) => head.indexOf(name);
  const [iD, iO, iH, iL, iC] = ["date", "open", "high", "low", "close"].map(col);
  if ([iD, iO, iH, iL, iC].some((i) => i < 0)) throw new Error("expected columns Date, Open, High, Low, Close");
  const out: IndexBar[] = [];
  for (const line of lines.slice(1)) {
    const f = splitCsvLine(line);
    const t = parseNseDate(f[iD] ?? "");
    const [o, h, l, c] = [iO, iH, iL, iC].map((i) => {
      const n = Number((f[i] ?? "").replace(/,/g, ""));
      return Number.isFinite(n) && n > 0 ? n : null;
    });
    if (!t || c === null) continue;
    out.push({ t, o, h, l, c });
  }
  return out;
}

/** The bars to insert: after 1 Jan 2000 and strictly before `keepBefore` (the day our own bars begin). */
export function rowsToImport(bars: IndexBar[], keepBefore: string): IndexBar[] {
  return bars.filter((b) => b.t > "2000-01-01" && b.t < keepBefore);
}
