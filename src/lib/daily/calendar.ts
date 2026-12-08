// The Week ahead section: IPO dates, market-wide dates, and covered companies' results dates,
// ex-dividend and record dates (NSE's corporate-actions and board-meetings feeds). The parsers are
// pure; weekAhead does the fetching, each source in its own try so one failure keeps the rest.
import { fetchText } from "@/lib/flows/nse";
import { keyDates } from "@/lib/brief/key-dates";
import { listIpos } from "@/lib/ipo-content";
import { parseDay } from "@/lib/ipo-content/status";
import { readJson } from "@/lib/live/filings";
import { listCompanyMetrics } from "@/lib/sector-content/insights";
import type { AheadItem } from "./types";

const DAY_MS = 86_400_000;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** NSE's "10-Dec-2026" as "2026-12-10"; null for "-" or anything else. */
function nseDay(s: unknown): string | null {
  const m = typeof s === "string" ? s.trim().match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/) : null;
  const mon = m ? MONTHS.indexOf(m[2].toLowerCase()) : -1;
  return m && mon >= 0 ? `${m[3]}-${String(mon + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
}

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const plainName = (n: string) => n.replace(/\s+(limited|ltd\.?)$/i, "");
const rowsOf = (json: unknown): Record<string, unknown>[] => (Array.isArray(json) ? json.filter((r): r is Record<string, unknown> => !!r && typeof r === "object") : []);

/** Ex-dividend and record dates of dividends for covered companies (all companies when `covered` is not given). */
export function parseCorporateActions(json: unknown, covered?: Set<string>): AheadItem[] {
  const out: AheadItem[] = [];
  for (const r of rowsOf(json)) {
    const ticker = text(r.symbol);
    if (!ticker || (covered && !covered.has(ticker)) || !/dividend/i.test(text(r.subject))) continue;
    const name = plainName(text(r.comp) || ticker);
    const ex = nseDay(r.exDate);
    const rec = nseDay(r.recDate);
    if (ex) out.push({ day: ex, kind: "dividend", label: `${name} ex-dividend`, ticker, slug: null });
    // NSE usually sets the record date on the ex date; it is its own line only when it differs.
    if (rec && rec !== ex) out.push({ day: rec, kind: "record", label: `${name} record date`, ticker, slug: null });
  }
  return out;
}

/** Board meetings to consider financial results, one per company and day. */
export function parseBoardMeetings(json: unknown, covered?: Set<string>): AheadItem[] {
  const seen = new Set<string>();
  const out: AheadItem[] = [];
  for (const r of rowsOf(json)) {
    const ticker = text(r.bm_symbol);
    const day = nseDay(r.bm_date);
    if (!ticker || !day || (covered && !covered.has(ticker))) continue;
    if (!/financial results/i.test(text(r.bm_purpose)) && !/financial results/i.test(text(r.bm_desc))) continue;
    if (seen.has(`${ticker}|${day}`)) continue;
    seen.add(`${ticker}|${day}`);
    out.push({ day, kind: "results", label: `${plainName(text(r.sm_name) || ticker)} results`, ticker, slug: null });
  }
  return out;
}

/** The items inside [from, from + days), soonest first. */
export function windowAhead(items: AheadItem[], from: string, days: number): AheadItem[] {
  const end = new Date(Date.parse(`${from}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
  return items.filter((i) => i.day >= from && i.day < end).sort((a, b) => a.day.localeCompare(b.day) || a.label.localeCompare(b.label));
}

type IpoLike = { name: string; slug: string; timeline: { date: string; event: string }[] };
const IPO_EVENTS: [RegExp, string][] = [
  [/^issue open(s|ed)?\b/i, "opens"],
  [/^issue clos(e|es|ed)\b/i, "closes"],
  [/^(listing|listed)\b/i, "lists"],
];

/** IPO issue dates (opens, closes, listing): one item per dated timeline event. Events with a range or month-only date are skipped. */
export function ipoItemsFrom(ipos: IpoLike[]): AheadItem[] {
  const out: AheadItem[] = [];
  for (const r of ipos) {
    for (const t of r.timeline) {
      const what = IPO_EVENTS.find(([re]) => re.test(t.event))?.[1];
      const at = what ? parseDay(t.date) : null;
      if (what && at != null) out.push({ day: new Date(at).toISOString().slice(0, 10), kind: "ipo", label: `${r.name} IPO ${what}`, ticker: null, slug: r.slug });
    }
  }
  return out;
}

async function nseRows(feed: string, from: string, days: number): Promise<unknown> {
  const dmy = (iso: string) => iso.split("-").reverse().join("-");
  const to = new Date(Date.parse(`${from}T00:00:00Z`) + (days - 1) * DAY_MS).toISOString().slice(0, 10);
  const body = await fetchText(`https://www.nseindia.com/api/${feed}?index=equities&from_date=${dmy(from)}&to_date=${dmy(to)}`, "application/json");
  const json = readJson(body);
  if (!Array.isArray(json)) throw new Error(`NSE ${feed} gave no data`);
  return json;
}

/** The next `days` days from `from` ("YYYY-MM-DD"): IPOs, market-wide dates, covered companies' results and dividend dates. */
export async function weekAhead(from: string, days: 7 | 14): Promise<AheadItem[]> {
  const items: AheadItem[] = [];
  const warn = (what: string, e: unknown) => console.warn(`[daily] week ahead, ${what}:`, e instanceof Error ? e.message : e);
  try {
    items.push(...ipoItemsFrom(listIpos()));
  } catch (e) {
    warn("IPOs", e);
  }
  try {
    items.push(...keyDates(from, { horizonDays: days, max: 50 }).map((k): AheadItem => ({ day: k.day, kind: "market", label: k.what, ticker: null, slug: null })));
  } catch (e) {
    warn("key dates", e);
  }
  let covered: Set<string> | null = null;
  try {
    covered = new Set(listCompanyMetrics().map((c) => c.ticker));
  } catch (e) {
    warn("covered companies", e);
  }
  if (covered) {
    const set = covered;
    try {
      items.push(...parseCorporateActions(await nseRows("corporates-corporateActions", from, days), set));
    } catch (e) {
      warn("corporate actions", e);
    }
    try {
      items.push(...parseBoardMeetings(await nseRows("corporate-board-meetings", from, days), set));
    } catch (e) {
      warn("board meetings", e);
    }
  }
  return windowAhead(items, from, days);
}
