// Pro tables, the synchronous half of each row: everything that comes from the company table (its
// fundamentals, and the price figures laid over it: returns 1D to 5Y and YTD, the 52-week range and
// the last close, all to one day), the risk statistics, the projections and the sector content. The
// technical readings, the largest falls and shareholding are added by the async builder (./build.ts),
// so those metric ids are absent here. Needs `await ensureFinancials()` and `await ensureRiskStats()`
// first (the caller's job).
import { EXPOSURE_STRENGTH_LABEL, EXPOSURE_TYPE_LABEL, getSector, parseCrore, type SupplierFinancials } from "@/lib/sector-content";
import { companySlug, getCompanyPage, primaryIndustry, sectorCompanies } from "@/lib/sector-content/companies";
import { companyRoceMeaningful } from "@/lib/sector-content/insights";
import { isReit } from "@/components/stock/merge";
import { memoByFinancials } from "@/lib/financials/store";
import { HOLDING_MARGIN_NOTE, companyKind, isBank, isHoldingCompany, isLifeInsurer, type CompanyKind } from "@/lib/financials/kinds";
import { MARGIN_MAX, PROFIT_NOTE_LABEL, keyRatios, lenderRatios, missingRatioReason, type ProfitNote } from "@/lib/financials/key-ratios";
import { riskStatsFor } from "@/lib/baskets/projection-risk-data";
import { homeIndustryOf, projectionFor } from "@/lib/baskets/projection-data";
import type { ProValue } from "./catalogue";
import { earningsYield, growthOver, growthYears, lastIndex, marginAt, marginAverage, payoutRatio, priceToSales, profitYears, sharpeOf } from "./derived";
import { MARKET, blume } from "@/lib/baskets/projection";
import { addPageRanks, type ProRow, type ProZone } from "./state";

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
const FIGURES_PENDING = "Price figures not worked out yet";
const NO_PRICES = "No price history";

/** The returns read straight from the price figures (f.priceRet), by column. 1Y, 3Y and 5Y come through f.cagr. */
const FIGURE_RETURNS = [
  ["ret1d", "1D"],
  ["ret1w", "1W"],
  ["ret1m", "1M"],
  ["ret3m", "3M"],
  ["ret6m", "6M"],
  ["retYtd", "YTD"],
] as const;

/**
 * Why a price figure is blank: none worked out yet at all (the figures' first run hasn't happened,
 * f.pricesAsOf absent), none for this stock (no price series), or the stock's history doesn't reach
 * back over the period (a recent listing).
 */
export function figureWhy(f: Pick<SupplierFinancials, "pricesAsOf" | "priceRet">): string {
  if (!f.pricesAsOf) return FIGURES_PENDING;
  return f.priceRet ? NO_HISTORY : NO_PRICES;
}

/**
 * The close against its 52-week high and low, %: the price figures' last close (f.close) against the
 * range worked out to the same day (f.range), never Screener's price. Null without both.
 */
export function fromRange52(f: Pick<SupplierFinancials, "close" | "range">): { high: number | null; low: number | null } {
  const close = f.close;
  const [low, high] = f.range ?? [];
  const ok = fin(close) && close > 0;
  return {
    high: ok && fin(high) && high > 0 ? (close / high - 1) * 100 : null,
    low: ok && fin(low) && low > 0 ? (close / low - 1) * 100 : null,
  };
}

type Cell = { v: number | null; why: string };

const LOSS_PE = "Loss in the latest year: no P/E";

/** P/E as the rest of the site reads it (baskets/industry.ts peOf): at or below zero is a loss, not a multiple. */
export function peCell(f: SupplierFinancials): Cell {
  const v = f.kpi?.[0];
  if (fin(v) && v > 0) return { v, why: "" };
  return { v: null, why: fin(v) ? LOSS_PE : missingRatioReason(f, "pe") };
}

/**
 * ROCE only where it means something (baskets/ideas.ts roceMeaningful, the screens' rule, through
 * sector-content/insights.ts companyRoceMeaningful): a loss-maker, or one with negative equity, can
 * show a huge ROCE; so can one whose latest year isn't out. A lender's or an insurer's is not
 * meaningful at all.
 */
export function roceCell(f: SupplierFinancials, kind: CompanyKind): Cell {
  if (kind === "lender") return { v: null, why: "Not meaningful for a lender" };
  if (kind === "insurer") return { v: null, why: "Not meaningful for an insurer" };
  const v = f.kpi?.[3];
  if (!fin(v)) return { v: null, why: missingRatioReason(f, "roce") };
  if (companyRoceMeaningful(f)) return { v, why: "" };
  const book = f.kpi?.[1];
  const np = f.np ?? [];
  const latest = np.length ? np[np.length - 1] : null;
  if (fin(book) && book <= 0) return { v: null, why: "Negative equity: ROCE not meaningful" };
  const pe = f.kpi?.[0];
  if (!fin(latest) && fin(pe) && pe > 0) return { v: null, why: "No latest-year profit yet: ROCE not meaningful" };
  return { v: null, why: "Loss or no P/E: ROCE not meaningful" };
}

/** A REIT's or InvIT's profit-based figures, blank as in the stock pop-up's "n/m" (stock/merge.ts REIT_NOTE). */
export const TRUST_NOT_MEANINGFUL = ["pe", "roe", "divYield", "netMargin", "profitGrowth", "profitGrowth3", "peg3", "profitGrowth4", "earningsYield", "payout", "marginChange", "margin3", "profitYears"] as const;
export const TRUST_NM = "Not meaningful for a REIT or InvIT";

/** Blanks a trust's profit-based figures, with the reason. Changes `values` and `why` in place. */
export function blankTrustFigures(values: Record<string, ProValue>, why: Record<string, string>) {
  for (const id of TRUST_NOT_MEANINGFUL) {
    values[id] = null;
    why[id] = TRUST_NM;
  }
}

/** How a latest-year profit compares with the year before when the two can't make a growth rate. */
function profitNoteOf(p0: number, p: number): ProfitNote | null {
  if (p0 <= 0 && p > 0) return "from a loss";
  if (p0 > 0 && p <= 0) return "to a loss";
  if (p0 <= 0 && p <= 0) return p >= p0 ? "loss narrowed" : "loss widened";
  return null;
}

/** A net margin as shown: blank for a holding company (its note) or beyond ±100% (profit or loss bigger than revenue). */
function marginCell(v: number | null, holding: string | null, missing: string): { v: number | null; why: string } {
  if (holding) return { v: null, why: holding };
  if (v == null) return { v: null, why: missing };
  if (Math.abs(v) > MARGIN_MAX) return { v: null, why: v < 0 ? "Loss bigger than revenue" : "Profit bigger than revenue" };
  return { v, why: "" };
}

/** Why a `years`-year profit growth is blank: too few years, no figure at the start, or not a profit at both ends. */
function startWhy(np: (number | null)[], last: number, years: number): string {
  if (last < years) return `Under ${years} years of figures`;
  if (!fin(np[last - years]) || !fin(np[last])) return `No profit figure ${years} years back`;
  return "Needs a profit in both years";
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
  set("roe", f.kpi?.[4], missingRatioReason(f, "roe"));

  // Growth and margins, worked out from the company table's yearly revenue and profit. A latest year the
  // site flags as a one-off (keyRatios' caution: a note, a screened-out row or a detected outlier) is
  // still shown, marked ⚠ with that note (`flag`), not left blank: one-offs stay out of the screens, but
  // a table of figures shows them with the note.
  const rev = f.rev ?? [], np = f.np ?? [];
  const last = lastIndex(rev);
  const caution = k.caution;
  const flag: Record<string, string> = {};
  const shown = (id: string, v: number | null, reason: string) => {
    set(id, v, reason);
    if (caution && fin(v)) flag[id] = caution;
  };
  const growthWhy = k.noFigures ?? (k.noPrior ? `No ${k.noPrior} figures` : "No annual figures yet");
  const g1 = growthOver(rev, last, 1);
  const g3 = growthOver(rev, last, 3);
  shown("revGrowth", g1, growthWhy);
  const pBoth = last >= 1 && fin(np[last]) && fin(np[last - 1]);
  const profitTurn = pBoth ? profitNoteOf(np[last - 1] as number, np[last] as number) : null;
  shown("profitGrowth", growthOver(np, last, 1), profitTurn ? PROFIT_NOTE_LABEL[profitTurn] : growthWhy);
  shown("revGrowth3", g3, "Under 3 years of figures");
  const pg3 = growthOver(np, last, 3);
  shown("profitGrowth3", pg3, startWhy(np, last, 3));
  shown("revGrowth4", growthOver(rev, last, 4), "Under 4 years of figures");
  shown("profitGrowth4", growthOver(np, last, 4), startWhy(np, last, 4));
  shown("growthYears", growthYears(rev, last), "Needs all 5 years of revenue");
  shown("growthAccel", g1 != null && g3 != null ? g1 - g3 : null, "Needs 1- and 3-year revenue growth");
  set("peg3", !caution && pe.v != null && pg3 != null && pg3 > 0 ? pe.v / pg3 : null, caution ? `Left out for a year with a note: ${caution}` : "Needs a P/E and 3-year profit growth");
  shown("profitYears", profitYears(np, last), "Needs all 5 years of profit");
  set("revenue", last >= 0 ? rev[last] : null, "No annual figures yet");
  set("netProfit", last >= 0 ? np[last] : null, "No annual figures yet");

  if (nm) {
    for (const id of ["netMargin", "marginChange", "margin3"]) {
      values[id] = null;
      why[id] = nm;
    }
  } else {
    const holding = isHoldingCompany(t) ? HOLDING_MARGIN_NOTE : null;
    const now = marginCell(marginAt(rev, np, last), holding, k.noFigures ?? "No revenue reported");
    shown("netMargin", now.v, now.why);
    const before = marginCell(marginAt(rev, np, last - 1), holding, "");
    shown("marginChange", now.v != null && before.v != null ? now.v - before.v : null, now.v == null ? now.why : before.why ? `Year before: ${before.why.toLowerCase()}` : "No figures for the year before");
    const years = [2, 1, 0].map((back) => marginCell(marginAt(rev, np, last - back), null, ""));
    const off = years.find((y) => y.v == null && y.why);
    const avg = marginCell(off ? null : marginAverage(rev, np, last, 3), holding, off ? `A year in the 3: ${off.why.toLowerCase()}` : "Under 3 years of figures");
    shown("margin3", avg.v, avg.why);
  }

  // Valuation from the price: works for a loss-maker (price to sales) or needs a positive P/E.
  set("ps", priceToSales(mcap, last >= 0 ? rev[last] : null), mcap == null ? missingRatioReason(f, "price") : "No revenue reported");
  set("earningsYield", earningsYield(pe.v), pe.why ?? "No P/E");
  set("payout", payoutRatio(f.kpi?.[2], pe.v), pe.v == null ? (pe.why ?? "No P/E") : "No dividend yield");
  if (isReit(t)) blankTrustFigures(values, why);
  for (const id of Object.keys(flag)) if (values[id] == null) delete flag[id];

  // Returns and risk, all from the price figures the company table carries (the price store's, to one
  // last close: the stock pop-up's and the landing movers' numbers). 1D to 6M and YTD as the figures
  // have them; 1Y, 3Y and 5Y through f.cagr (the same figures), the 1-year one being what 1Y vs Nifty
  // 50, Sharpe 1Y and the Trend percentile are worked out from, so the row's 1-year figures share one
  // return and one date.
  const blankWhy = figureWhy(f);
  for (const [id, p] of FIGURE_RETURNS) set(id, f.priceRet?.[p], blankWhy);
  set("ret1y", f.cagr?.[0], k.vsNiftyNote ?? "Listed under a year");
  set("ret3y", f.cagr?.[1], "Not enough history");
  set("ret5y", f.cagr?.[2], "Not enough history");
  set("vsNifty", k.vsNifty, k.vsNiftyNote ?? "No reading");
  const r52 = fromRange52(f);
  const rangeWhy = !f.pricesAsOf ? FIGURES_PENDING : fin(f.close) ? "No 52-week range" : NO_PRICES;
  set("fromHigh52", r52.high, rangeWhy);
  set("fromLow52", r52.low, rangeWhy);
  values.near52High = values.fromHigh52;
  if (why.fromHigh52) why.near52High = why.fromHigh52;
  set("trendPct", f.trend, "Not enough history");
  const risk = riskStatsFor(t);
  set("vol", fin(risk?.vol) ? risk!.vol * 100 : null, NO_HISTORY);
  // The beta the projections use: 2 years of weekly returns, Blume-adjusted (projection.ts blume).
  set("beta", fin(risk?.beta) ? blume(risk!.beta) : null, NO_HISTORY);
  // The company table's 1-year return (as 1Y vs Nifty 50 uses) above the repo rate, over the 1-year volatility.
  const vol = fin(risk?.vol) ? risk!.vol * 100 : null;
  set("sharpe1y", sharpeOf(f.cagr?.[0], vol, MARKET.rf * 100), vol == null ? NO_HISTORY : "No 1-year return");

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

  return { ticker: t, name: c.supplier.name, layer: first?.zoneLabel ?? "", values, why, zones, ...(Object.keys(flag).length ? { flag } : {}) };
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
  addPageRanks(out);
  return out;
}

/** The page that best describes a company: its main industry, or the policy or index it is covered through. */
export function mainSector(ticker: string): ReturnType<typeof getSector> {
  const page = getCompanyPage(companySlug(ticker));
  return page ? getSector(primaryIndustry(page).sectorSlug) : null;
}

/**
 * Companies picked one by one or from several pages (a mix, ./mix.ts), each as a row from its own main
 * industry: that industry's name in `industry`, and the layer, exposure and strength it has there. A
 * company covered only through a policy or an index has no industry. Unknown tickers are left out.
 */
export function homeRows(tickers: string[]): ProRow[] {
  const idx = indexByTicker();
  const bySector = new Map<string, Map<string, ReturnType<typeof sectorCompanies>[number]>>();
  const out: ProRow[] = [];
  for (const t of tickers) {
    const sector = mainSector(t);
    if (!sector) continue;
    let here = bySector.get(sector.slug);
    if (!here) {
      here = new Map();
      for (const c of sectorCompanies(sector)) {
        const ticker = c.supplier.listed ? c.supplier.f?.ticker : undefined;
        if (ticker && !here.has(ticker)) here.set(ticker, c);
      }
      bySector.set(sector.slug, here);
    }
    const c = here.get(t);
    if (!c?.supplier.f) continue;
    const row = buildRow(c, c.supplier.f, idx.get(t));
    row.values.industry = sector.category ? null : sector.name;
    if (sector.category) row.why.industry = "Covered through a policy or an index only";
    out.push(row);
  }
  return out;
}
