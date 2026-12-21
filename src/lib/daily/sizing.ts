// Filing sizes in ₹ crore and against the company's own figures. A size the filing does not state is
// never estimated: every number returned is finite or null.
import type { FilingType } from "@/lib/filings/classify";
import type { SizedFiling } from "./types";

type FilingIn = { type: FilingType; subject: string; summary: string; valueCr: number | null };
type CompanyIn = { revenueCr: number | null; netProfitCr: number | null; mcapCr: number | null; close: number | null; fy: number };
export type SizeFields = Pick<SizedFiling, "sizePct" | "sizeBasis" | "premiumPct" | "relatedParty">;

const AMOUNT = /(?:\bINR|\bRs\.?|₹)\s*([\d,]+(?:\.\d+)?)\s*(crores?|cr\b|millions?|mn\b|lakhs?|lacs?|billions?|bn\b)(?!\s*per\s)/gi;
const UNIT_CR: [RegExp, number][] = [
  [/^cr/, 1],
  [/^m/, 0.1],
  [/^(lakh|lac)/, 0.01],
  [/^b/, 100],
];

const finite = (n: number) => (Number.isFinite(n) ? n : null);
const num = (s: string) => Number(s.replace(/,/g, ""));

/** The one total amount a filing states, in ₹ crore; null when none or several different ones. */
export function parseValueCr(summary: string): number | null {
  const totals = new Set<number>();
  for (const m of summary.matchAll(AMOUNT)) {
    const unit = m[2].toLowerCase();
    const mult = UNIT_CR.find(([re]) => re.test(unit))?.[1];
    const v = mult === undefined ? NaN : Math.round(num(m[1]) * mult * 1e6) / 1e6;
    if (Number.isFinite(v)) totals.add(v);
  }
  return totals.size === 1 ? [...totals][0] : null;
}

const isCapex = (f: FilingIn) => /capital expenditure|capacity addition/i.test(`${f.subject} ${f.summary}`);
const isBuyback = (f: FilingIn) => f.type === "payouts" && /buy-?back/i.test(f.summary);
const isRelatedParty = (f: FilingIn) => /from (the )?promoter|promoter group|related[- ]party/i.test(f.summary);

function pct(part: number | null, whole: number | null): number | null {
  if (part === null || whole === null || !(whole > 0)) return null;
  return finite((part / whole) * 100);
}

export function sizeOf(f: FilingIn, co: CompanyIn): SizeFields {
  const out: SizeFields = { sizePct: null, sizeBasis: null, premiumPct: null, relatedParty: f.type === "deals" && isRelatedParty(f) };
  if (isBuyback(f)) {
    out.sizePct = pct(f.valueCr, co.mcapCr);
    if (out.sizePct !== null) out.sizeBasis = "marketCap";
    const m = f.summary.match(/at\s+(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d+)?)\s*per\s+(?:equity\s+)?share/i);
    if (m) {
      const p = pct(num(m[1]) - (co.close ?? NaN), co.close);
      out.premiumPct = p;
    }
  } else if (f.type === "orders" && isCapex(f)) {
    out.sizePct = pct(f.valueCr, co.netProfitCr);
    if (out.sizePct !== null) out.sizeBasis = "netProfit";
  } else if (f.type === "orders") {
    out.sizePct = pct(f.valueCr, co.revenueCr);
    if (out.sizePct !== null) out.sizeBasis = "revenue";
  }
  return out;
}

const fmtPct = (v: number) => `${Math.abs(v) >= 10 ? Math.round(Math.abs(v)) : Math.abs(v).toFixed(1)}%`;
const BASIS_TEXT = { revenue: (fy: number) => `of FY${String(fy).slice(-2)} revenue`, netProfit: (fy: number) => `of FY${String(fy).slice(-2)} net profit`, marketCap: () => "of market value" };

export function sizeLine(f: FilingIn, co: CompanyIn): string | null {
  const s = sizeOf(f, co);
  const parts: string[] = [];
  if (s.premiumPct !== null) parts.push(`${fmtPct(s.premiumPct)} ${s.premiumPct >= 0 ? "above" : "below"} the day's close`);
  if (s.sizePct !== null && s.sizeBasis) parts.push(`${fmtPct(s.sizePct)} ${BASIS_TEXT[s.sizeBasis](co.fy)}`);
  if (s.relatedParty) parts.push("related-party deal");
  // Several different amounts leave valueCr null, but the filing does state them: "not stated" only when it names none.
  const statesNone = !new RegExp(AMOUNT.source, "i").test(f.summary);
  if (f.valueCr === null && statesNone && (parts.length || f.type === "deals" || f.type === "orders")) parts.unshift("Value not stated");
  return parts.length ? parts.join(" · ") : null;
}
