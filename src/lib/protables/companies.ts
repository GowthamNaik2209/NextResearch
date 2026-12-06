// Pro tables, the synchronous half of each row: everything that comes from the company table, the
// risk statistics, the projections and the sector content. Prices, technical readings and
// shareholding are added by the async builder (Task 3), so those metric ids are absent here.
// Needs `await ensureFinancials()` and `await ensureRiskStats()` first (the caller's job).
import { EXPOSURE_STRENGTH_LABEL, EXPOSURE_TYPE_LABEL, getSector, parseCrore, type SupplierFinancials } from "@/lib/sector-content";
import { sectorCompanies } from "@/lib/sector-content/companies";
import { roceMeaningful } from "@/lib/sector-content/insights";
import { isReit } from "@/components/stock/merge";
import { memoByFinancials } from "@/lib/financials/store";
import { companyKind, isBank, isLifeInsurer, type CompanyKind } from "@/lib/financials/kinds";
import { PROFIT_NOTE_LABEL, keyRatios, lenderRatios, missingRatioReason } from "@/lib/financials/key-ratios";
import { riskStatsFor } from "@/lib/baskets/projection-risk-data";
import { homeIndustryOf, projectionFor } from "@/lib/baskets/projection-data";
import type { ProValue } from "./catalogue";
import type { ProRow, ProZone } from "./state";

/** The broad indices a company is labelled with, first match wins. */
const INDEX_ORDER = ["nifty50", "niftymidcap150", "niftysmallcap250", "nifty500"];

const indexByTicker = memoByFinancials(() => {
  const out = new Map<string, string>();
  for (const slug of INDEX_ORDER) {
    const s = getSector(slug);
    if (!s) continue;
    for (const c of sectorCompanies(s)) {
      const t = c.supplier.listed ? c.supplier.f?.ticker : undefined;
      if (t && !out.has(t)) out.set(t, s.name);
    }
  }
  return out;
});

const fin = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const NO_HISTORY = "Not enough price history yet";
const NO_FIGURE = "None stored yet";

type Cell = { v: number | null; why: string };

const LOSS_PE = "Loss in the latest year: no P/E";

/** P/E as the rest of the site reads it (baskets/industry.ts peOf): at or below zero is a loss, not a multiple. */
export function peCell(f: SupplierFinancials): Cell {
  const v = f.kpi?.[0];
  if (fin(v) && v > 0) return { v, why: "" };
  return { v: null, why: fin(v) ? LOSS_PE : missingRatioReason(f, "pe") };
}

/**
 * ROCE only where it means something (sector-content/insights.ts roceMeaningful, the screens' rule):
 * a loss-maker, or one with negative equity, can show a huge ROCE. A lender's or an insurer's is not
 * meaningful at all.
 */
export function roceCell(f: SupplierFinancials, kind: CompanyKind): Cell {
  if (kind === "lender") return { v: null, why: "Not meaningful for a lender" };
  if (kind === "insurer") return { v: null, why: "Not meaningful for an insurer" };
  const v = f.kpi?.[3];
  if (!fin(v)) return { v: null, why: missingRatioReason(f, "roce") };
  if (roceMeaningful(f)) return { v, why: "" };
  const book = f.kpi?.[1];
  return { v: null, why: fin(book) && book <= 0 ? "Negative equity: ROCE not meaningful" : "Loss or no P/E: ROCE not meaningful" };
}

/** A REIT's or InvIT's profit-based figures, blank as in the stock pop-up's "n/m" (stock/merge.ts REIT_NOTE). */
export const TRUST_NOT_MEANINGFUL = ["pe", "roe", "divYield", "netMargin", "profitGrowth", "profitGrowth3", "peg3"] as const;
export const TRUST_NM = "Not meaningful for a REIT or InvIT";

/** Blanks a trust's profit-based figures, with the reason. Changes `values` and `why` in place. */
export function blankTrustFigures(values: Record<string, ProValue>, why: Record<string, string>) {
  for (const id of TRUST_NOT_MEANINGFUL) {
    values[id] = null;
    why[id] = TRUST_NM;
  }
}

/** The latest index with a revenue figure, and the yearly rate over `years` back from it (both ends positive). */
function cagr(series: (number | null)[] | undefined, last: number, years: number): number | null {
  if (last < years || !series) return null;
  const a = series[last - years], b = series[last];
  return fin(a) && fin(b) && a > 0 && b > 0 ? ((b / a) ** (1 / years) - 1) * 100 : null;
}

function buildRow(c: ReturnType<typeof sectorCompanies>[number], f: SupplierFinancials, indexName: string | undefined): ProRow {
  const t = f.ticker;
  const values: Record<string, ProValue> = {};
  const why: Record<string, string> = {};
  const set = (id: string, v: number | null | undefined, reason: string) => {
    if (fin(v)) values[id] = v;
    else {
      values[id] = null;
      why[id] = reason;
    }
  };
  const kind = f.kind ?? companyKind(t);
  const k = keyRatios(f);
  const price = parseCrore(f.price);

  // Fundamentals
  const mcap = parseCrore(f.mcap);
  set("mcap", mcap, missingRatioReason(f, "price"));
  const pe = peCell(f);
  set("pe", pe.v, pe.why);
  set("pb", k.pb, k.pbNote ?? (price == null ? missingRatioReason(f, "price") : "No book value"));
  set("divYield", f.kpi?.[2], missingRatioReason(f, "price"));
  const roce = roceCell(f, kind);
  set("roce", roce.v, roce.why);
  const nm = kind === "lender" ? "Not meaningful for a lender" : kind === "insurer" ? "Not meaningful for an insurer" : null;
  if (nm) {
    values.netMargin = null;
    why.netMargin = nm;
  } else set("netMargin", k.netMargin, k.marginNote ?? (k.caution ? "See note" : (k.noFigures ?? "No revenue reported")));
  set("roe", f.kpi?.[4], missingRatioReason(f, "roe"));
  const growthWhy = k.caution ? "See note" : (k.noFigures ?? (k.noPrior ? `No ${k.noPrior} figures` : "No annual figures yet"));
  set("revGrowth", k.revGrowth, growthWhy);
  set("profitGrowth", k.profitGrowth, k.caution ? "See note" : k.profitNote ? PROFIT_NOTE_LABEL[k.profitNote] : growthWhy);

  const rev = f.rev ?? [], np = f.np ?? [];
  let last = rev.length - 1;
  while (last >= 0 && !fin(rev[last])) last--;
  const g3why = k.caution ? "See note" : "Under 3 years of figures";
  set("revGrowth3", k.caution ? null : cagr(rev, last, 3), g3why);
  const pg3 = k.caution ? null : cagr(np, last, 3);
  set("profitGrowth3", pg3, k.caution ? "See note" : "Needs a profit in both years");
  set("peg3", pe.v != null && pg3 != null && pg3 > 0 ? pe.v / pg3 : null, "Needs a P/E and 3-year profit growth");
  set("revenue", last >= 0 ? rev[last] : null, "No annual figures yet");
  set("netProfit", last >= 0 ? np[last] : null, "No annual figures yet");
  if (isReit(t)) blankTrustFigures(values, why);

  // Returns and risk
  set("ret3y", f.cagr?.[1], "Not enough history");
  set("ret5y", f.cagr?.[2], "Not enough history");
  set("vsNifty", k.vsNifty, k.vsNiftyNote ?? "No reading");
  const [low, high] = f.range ?? [];
  set("fromHigh52", price != null && fin(high) && high > 0 ? (price / high - 1) * 100 : null, "No 52-week range");
  set("fromLow52", price != null && fin(low) && low > 0 ? (price / low - 1) * 100 : null, "No 52-week range");
  values.near52High = values.fromHigh52;
  if (why.fromHigh52) why.near52High = why.fromHigh52;
  set("trendPct", f.trend, "Not enough history");
  const risk = riskStatsFor(t);
  set("vol", fin(risk?.vol) ? risk!.vol * 100 : null, NO_HISTORY);
  set("beta", risk?.beta, NO_HISTORY);

  // Projections
  const p = projectionFor(t, homeIndustryOf(t));
  const pr = (id: string, v: number | undefined) => set(id, p.ok && fin(v) ? v * 100 : null, p.ok ? "No projection" : p.reason);
  pr("bear1", p.ok ? p.ret["1"][0] : undefined);
  pr("base1", p.ok ? p.ret["1"][1] : undefined);
  pr("bull1", p.ok ? p.ret["1"][2] : undefined);
  pr("base2", p.ok ? p.ret["2"][1] : undefined);

  // Lenders and insurers
  const lend = lenderRatios(f);
  const lenderOnly = (id: "gnpa" | "nnpa" | "finMargin" | "roa" | "bsGrowth") => set(id, lend?.[id], kind === "lender" ? NO_FIGURE : "Lenders only");
  lenderOnly("gnpa");
  lenderOnly("nnpa");
  lenderOnly("finMargin");
  lenderOnly("roa");
  lenderOnly("bsGrowth");
  set("depositGrowth", isBank(t) ? lend?.depositGrowth : null, isBank(t) ? NO_FIGURE : "Banks only");
  const ins = kind === "insurer" ? f.insurer : null;
  const life = isLifeInsurer(t);
  const insWhy = (own: boolean, only: string) => (kind !== "insurer" ? "Insurers only" : own ? NO_FIGURE : only);
  set("vnbMargin", life ? ins?.vnbMargin : null, insWhy(life, "Life insurers only"));
  set("pev", life ? ins?.pev : null, insWhy(life, "Life insurers only"));
  set("combinedRatio", !life ? ins?.combinedRatio : null, insWhy(!life, "General and health insurers only"));
  set("solvency", ins?.solvency, insWhy(true, ""));

  // Industry
  const first = c.zones[0];
  const withExp = c.zones.find((z) => z.exposureType) ?? null;
  const withStr = c.zones.find((z) => z.exposureStrength) ?? null;
  values.layer = c.zones.length ? c.zones.map((z) => z.zoneLabel).join(" · ") : "";
  values.exposure = withExp ? EXPOSURE_TYPE_LABEL[withExp.exposureType!] : null;
  if (!withExp) why.exposure = "Not classified here";
  values.strength = withStr ? EXPOSURE_STRENGTH_LABEL[withStr.exposureStrength!] : null;
  if (!withStr) why.strength = "Not classified here";
  values.kind = kind === "lender" ? "Lender" : kind === "insurer" ? "Insurer" : isReit(t) ? "Trust (REIT/InvIT)" : "Operating company";
  values.index = indexName ?? null;
  if (!indexName) why.index = "Not in a broad index";

  const zones: Record<string, ProZone> = {};
  for (const z of c.zones)
    zones[z.zoneId] = {
      label: z.zoneLabel,
      exposure: z.exposureType ? EXPOSURE_TYPE_LABEL[z.exposureType] : null,
      strength: z.exposureStrength ? EXPOSURE_STRENGTH_LABEL[z.exposureStrength] : null,
    };

  return { ticker: t, name: c.supplier.name, layer: first?.zoneLabel ?? "", values, why, zones };
}

/** Every listed covered company of an industry, policy or index as a row of company-table figures; null for an unknown or muted sector. */
export function proTableCompanies(slug: string): ProRow[] | null {
  const sector = getSector(slug);
  if (!sector || sector.muted) return null;
  const idx = indexByTicker();
  const out: ProRow[] = [];
  const seen = new Set<string>();
  for (const c of sectorCompanies(sector)) {
    const f = c.supplier.f;
    if (!c.supplier.listed || !f?.ticker || seen.has(f.ticker)) continue;
    seen.add(f.ticker);
    out.push(buildRow(c, f, idx.get(f.ticker)));
  }
  return out;
}
