// Pure shaping for the Intelligence tab: stored rows in, the payload's sections out. No database here
// (load.ts reads; this file is unit tested on plain rows).
import type { DealView } from "@/lib/flows/query";
import type { FilingType } from "@/lib/filings/classify";
import { IST_OFFSET_MS } from "@/lib/ist";
import type { DealGroup, SectorPoint, StakeQuarter, StakeTrend, TimelineItem } from "./types";

const DAY_MS = 86_400_000;
// Changes smaller than this are rounding in the filings, not a move (as on /updates).
const FLAT_PP = 0.01;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const istYmd = (d: Date) => ymd(new Date(d.getTime() + IST_OFFSET_MS));
const round2 = (v: number) => Math.round(v * 100) / 100;
// An unchanged holding is 0, never "−0.00".
const diff = (a: number | null, b: number | null) => (a != null && b != null ? round2(a - b) || 0 : null);

// ---------------------------------------------------------------- shareholding

type HoldingRow = { quarter: Date; promoters: number | null; fii: number | null; dii: number | null; public?: number | null };

function streakOf(qs: HoldingRow[], key: "promoters" | "fii" | "dii"): number {
  // Counts back from the latest change while each step moves the same way and the filings are
  // consecutive quarters (a gap of more than ~a quarter ends it).
  let n = 0;
  let sign = 0;
  for (let i = qs.length - 1; i > 0; i--) {
    if (qs[i].quarter.getTime() - qs[i - 1].quarter.getTime() > 100 * DAY_MS) break;
    const a = qs[i - 1][key];
    const b = qs[i][key];
    if (a == null || b == null) break;
    const d = b - a;
    const s = Math.abs(d) < FLAT_PP ? 0 : Math.sign(d);
    if (s === 0 || (sign !== 0 && s !== sign)) break;
    sign = s;
    n++;
  }
  return n * sign;
}

/** The company's stake history: quarter ends only (a filing after a corporate action is left out), oldest first. */
export function stakeTrend(rows: HoldingRow[], max = 8): StakeTrend | null {
  const qs = rows.filter((r) => [2, 5, 8, 11].includes(r.quarter.getUTCMonth())).sort((a, b) => a.quarter.getTime() - b.quarter.getTime());
  if (qs.length === 0) return null;
  const toQ = (r: HoldingRow): StakeQuarter => ({ quarter: ymd(r.quarter), promoters: r.promoters, fii: r.fii, dii: r.dii, public: r.public ?? null });
  const last = qs[qs.length - 1];
  const prev = qs.length > 1 && last.quarter.getTime() - qs[qs.length - 2].quarter.getTime() <= 100 * DAY_MS ? qs[qs.length - 2] : null;
  return {
    quarters: qs.slice(-max).map(toQ),
    latest: toQ(last),
    change: {
      promoters: prev ? diff(last.promoters, prev.promoters) : null,
      fii: prev ? diff(last.fii, prev.fii) : null,
      dii: prev ? diff(last.dii, prev.dii) : null,
      public: prev ? diff(last.public ?? null, prev.public ?? null) : null,
    },
    streak: { promoters: streakOf(qs, "promoters"), fii: streakOf(qs, "fii"), dii: streakOf(qs, "dii") },
  };
}

// ---------------------------------------------------------------- deals

/** One line per day, side and party (a block deal NSE lists across nine funds reads as one trade). */
export function groupDeals(deals: DealView[]): DealGroup[] {
  const by = new Map<string, DealGroup & { qty: number }>();
  for (const x of deals) {
    if (x.party === "OTHER") continue;
    const day = ymd(x.day);
    const k = `${day}|${x.side}|${x.party}`;
    const g = by.get(k) ?? { day, side: x.side, party: x.party, block: false, names: [], valueCr: 0, price: 0, qty: 0 };
    g.block ||= x.kind === "BLOCK";
    if (!g.names.includes(x.client)) g.names.push(x.client);
    g.valueCr += x.valueCr;
    g.qty += x.quantity;
    by.set(k, g);
  }
  return [...by.values()]
    .map(({ qty, ...g }) => ({ ...g, valueCr: round2(g.valueCr), price: qty > 0 ? round2((g.valueCr * 1e7) / qty) : 0 }))
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : b.valueCr - a.valueCr));
}

// Upper-case fund names as NSE prints them, in a readable case ("SOCIETE GENERALE - ODI" -> "Societe Generale - ODI").
const KEEP_UPPER = new Set(["MF", "ODI", "LLC", "LLP", "LP", "PLC", "PTE", "SICAV", "FPI", "ETF", "AG", "SA", "NV", "BV", "II", "III", "IV", "UTI", "SBI", "SVF", "HDFC", "ICICI", "LIC", "DSP", "PPFAS", "UBS", "BNP", "HSBC", "JP", "GQG", "AIF", "UK", "US", "USA"]);
export function readableName(s: string): string {
  // Exchanges spell one fund both "Meerkat (De) LLC" and "Meerkat De LLC": brackets dropped, one name.
  return s
    .replace(/[()]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(/(\s+|-|\/|\(|\))/)
    .map((w) => (KEEP_UPPER.has(w.toUpperCase()) ? w.toUpperCase() : w.length > 0 ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
    .join("");
}

export function croreText(v: number): string {
  const a = Math.abs(v);
  // A no-break space keeps "₹1,321 cr" on one line.
  return `₹${a >= 100 ? Math.round(a).toLocaleString("en-IN") : a >= 10 ? a.toFixed(0) : a.toFixed(1)}\u00a0cr`;
}

function dealText(g: DealGroup): string {
  const who = g.names.length === 1 ? readableName(g.names[0]) : `${g.names.length} ${g.party === "FII" ? "foreign" : "domestic"} funds`;
  return `${who} ${g.side === "BUY" ? "bought" : "sold"} ${croreText(g.valueCr)} in a ${g.block ? "block" : "bulk"} deal at ₹${g.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// ---------------------------------------------------------------- timeline

export type FilingRow = { type: string; subject: string; summary: string; url: string; filedAt: Date; valueCr: number | null };

const ABBREV = new Set(["mr", "mrs", "ms", "dr", "prof", "shri", "smt", "ltd", "pvt", "co", "inc", "no", "nos", "rs", "st", "sr", "jr", "vs", "viz", "approx", "govt", "dept"]);

/** The summary's first sentence, cut to fit one or two lines. */
function firstSentence(summary: string, fallback: string): string {
  const s = summary.trim();
  if (!s) return fallback;
  // A sentence ends at . ! or ? before a capital, but not after a title or an abbreviation ("Mr.", "Ltd.").
  const re = /[.!?](?=\s+[A-Z(]|$)/g;
  let end = s.length;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    const word = s.slice(0, m.index).split(/\s+/).at(-1) ?? "";
    if (m[0] === "." && (ABBREV.has(word.toLowerCase()) || /^[A-Z]$/.test(word))) continue;
    end = m.index + 1;
    break;
  }
  const one = s.slice(0, end).trim();
  return one.length > 260 ? `${one.slice(0, 257).replace(/\s+\S*$/, "")}…` : one;
}

const pts = (v: number) => `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(2)} pts`;
const quarterLabel = (ymdStr: string) => `${MONTHS[Number(ymdStr.slice(5, 7)) - 1]} ${ymdStr.slice(0, 4)} quarter`;

function stakeText(t: StakeTrend): { text: string; tone?: "up" | "down" } | null {
  const parts: string[] = [];
  const say = (who: string, key: "fii" | "dii" | "promoters", first: boolean) => {
    const c = t.change[key];
    const v = t.latest[key];
    if (c == null || v == null || Math.abs(c) < FLAT_PP) return;
    parts.push(first || parts.length === 0 ? `${who} ${c > 0 ? "raised" : "cut"} their stake to ${v.toFixed(2)}% (${pts(c)})` : `${who} ${c > 0 ? "raised" : "cut"} theirs to ${v.toFixed(2)}% (${pts(c)})`);
  };
  say("FIIs", "fii", true);
  say("DIIs", "dii", false);
  if (Math.abs(t.change.promoters ?? 0) >= 0.25) say("Promoters", "promoters", false);
  if (parts.length === 0) return null;
  const net = (t.change.fii ?? 0) + (t.change.dii ?? 0);
  const text = `${parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0]} in the ${quarterLabel(t.latest.quarter)}`;
  return { text, tone: net > 0 ? "up" : net < 0 ? "down" : undefined };
}

/** Filings (bar "other"), FII / DII deals and the latest stake change in the last `days`, newest first. */
export function timeline(input: { filings: FilingRow[]; deals: DealGroup[]; stake: StakeTrend | null; now: Date }, days = 90): TimelineItem[] {
  const from = ymd(new Date(input.now.getTime() - days * DAY_MS));
  const items: TimelineItem[] = [];
  for (const g of input.deals) items.push({ day: g.day, kind: "deal", text: dealText(g), tone: g.side === "BUY" ? "up" : "down" });
  for (const f of input.filings) {
    if (f.type === "other") continue;
    const base = firstSentence(f.summary, f.subject);
    const text = f.type === "orders" && f.valueCr != null && f.valueCr > 0 ? `${base} · ${croreText(f.valueCr)}` : base;
    items.push({ day: istYmd(f.filedAt), kind: f.type as FilingType, text, url: f.url });
  }
  if (input.stake) {
    const s = stakeText(input.stake);
    if (s) items.push({ day: input.stake.latest.quarter, kind: "stake", text: s.text, ...(s.tone ? { tone: s.tone } : {}) });
  }
  // A stable sort keeps the input order (deals, filings, stake) within a day.
  return items.filter((i) => i.day >= from).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
}

// ---------------------------------------------------------------- sector flows

/** The last `n` fortnights of the sector's FPI net equity flow, oldest first. */
export function sectorSeries(rows: { periodEnd: Date; netEquityCr: number }[], n = 6): SectorPoint[] {
  return [...rows]
    .sort((a, b) => a.periodEnd.getTime() - b.periodEnd.getTime())
    .slice(-n)
    .map((r) => {
      const day = r.periodEnd.getUTCDate();
      const mon = MONTHS[r.periodEnd.getUTCMonth()];
      // Word joiner after the dash and a no-break space: "16–30 Nov" never splits across lines.
      return { periodEnd: ymd(r.periodEnd), label: day <= 15 ? `1–\u206015\u00a0${mon}` : `16–\u2060${day}\u00a0${mon}`, netCr: r.netEquityCr };
    });
}
