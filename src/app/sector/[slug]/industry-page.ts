// What the industry page shows, worked out from the authored sector content and the company table:
// the short write-up, the four figures under the title, the steps table, the listed companies table
// and the bottlenecks. Pure (no React), so the page stays markup and a test can read the same rows.
// Needs ensureFinancials() first for the figures, like every read of the company table.
import { industryPools } from "@/lib/baskets/pools-data";
import { distinctLayerColors, layerPools, layerShares } from "@/lib/baskets/pools";
import { poolFmt } from "@/components/charts/pool-format";
import {
  companyLinkExposure,
  companyLinkKey,
  parseCrore,
  strengthPoints,
  tickerForSupplier,
  type ExposureStrength,
  type SectorWithSlug,
} from "@/lib/sector-content";
import { sectorCompanies } from "@/lib/sector-content/companies";
import { companyRoceMeaningful, sectorNumbers } from "@/lib/sector-content/insights";
import type { Deck } from "@/lib/sector-content/reports";
import { companyKind, notMeaningfulNote, type CompanyKind } from "@/lib/financials/kinds";
import { keyRatios, lenderRatios, missingRatioReason } from "@/lib/financials/key-ratios";
import { croreShort, signedPct } from "@/lib/format";
import { sentence } from "@/lib/faq";

const fin = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

// ---- The short write-up ----

/** How many of the opening points show before "Read more". */
export const SHORT_POINTS = 3;

export type InShort = { lead: string[]; more: string[]; whyNow: string[]; watch: string[] };

/**
 * The industry's own text, split for the page: its opening points show, the rest (further points,
 * why now, what to watch) sit behind "Read more". Nothing is rewritten; each point ends as a sentence.
 */
export function inShort(sector: Pick<SectorWithSlug, "thesisSummary" | "whyNow" | "featuredSignals">): InShort {
  const thesis = (sector.thesisSummary ?? []).map(sentence);
  const whyNow = (sector.whyNow ?? []).map(sentence);
  const watch = sector.featuredSignals ?? [];
  // No thesis points: the why-now points open the page instead.
  if (!thesis.length) return { lead: whyNow.slice(0, SHORT_POINTS), more: whyNow.slice(SHORT_POINTS), whyNow: [], watch };
  return { lead: thesis.slice(0, SHORT_POINTS), more: thesis.slice(SHORT_POINTS), whyNow, watch };
}

/** True when "Read more" has something to open. */
export const hasMore = (s: InShort) => s.more.length + s.whyNow.length + s.watch.length > 0;

// ---- The four figures under the title ----

export type HeaderStat = { value: string; label: string; source: string | null };

/**
 * The industry report's four headline figures, each with its source; a page with no report (an
 * index) shows four figures worked out from its covered companies instead, dated to the snapshot.
 */
export function headerStats(sector: SectorWithSlug, deck: Deck | null, asOf: string): HeaderStat[] {
  if (deck?.report.keyStats.length) return deck.report.keyStats.slice(0, 4).map((s) => ({ value: s.value, label: s.label, source: s.sub ?? null }));
  const rows = listedRows(sector);
  const n = sectorNumbers(sector.slug);
  const caps = rows.flatMap((r) => (r.mcapCr != null ? [r.mcapCr] : []));
  const dated = asOf ? `Company figures as of ${asOf}` : null;
  const out: HeaderStat[] = [];
  if (rows.length) out.push({ value: String(rows.length), label: "Listed companies", source: `In ${sector.zones.length} ${sector.category === "index" ? "industries" : "steps"}` });
  if (caps.length) out.push({ value: croreShort(caps.reduce((a, b) => a + b, 0)), label: "Combined market value", source: dated });
  if (n.medianPe != null) out.push({ value: `${n.medianPe.toFixed(1)}x`, label: "Median P/E", source: "Trailing, companies with a profit" });
  if (n.medianGrowthPct != null) out.push({ value: signedPct(n.medianGrowthPct), label: "Median revenue growth, latest year", source: "Across the listed companies" });
  return out;
}

// ---- Who earns at each step ----

/** How many company names a step lists before "and N more". */
export const STEP_COMPANIES = 8;

export type StepCompany = { key: string; name: string; ticker: string | null; listed: boolean; strength: ExposureStrength | null };
export type Step = { id: string; label: string; desc: string; companies: StepCompany[]; hidden: number };
/** The steps of one area of the map (its title and description), or of no area (title null). */
export type StepGroup = { id: string; title: string | null; description: string | null; steps: Step[] };

/**
 * Every step (zone) of the map with what happens there and its companies: listed first, the most
 * strongly tied first among them, then unlisted ones. Steps are grouped under the map's areas, in
 * the areas' order; a sector with no areas is one untitled group.
 */
export function stepGroups(sector: SectorWithSlug): StepGroup[] {
  const steps = new Map<string, Step>();
  for (const z of sector.zones) {
    const seen = new Set<string>();
    const all: StepCompany[] = [];
    for (const link of z.suppliers) {
      const key = companyLinkKey(link);
      const sup = sector.suppliers[key];
      if (!sup) continue;
      const id = tickerForSupplier(sup);
      if (seen.has(id)) continue;
      seen.add(id);
      all.push({ key, name: sup.name, ticker: sup.listed ? (sup.f?.ticker ?? null) : null, listed: sup.listed, strength: companyLinkExposure(link).exposureStrength ?? null });
    }
    // Stable: equal strengths keep the authored order.
    const ranked = all
      .map((c, i) => ({ c, i }))
      .sort((a, b) => Number(b.c.listed) - Number(a.c.listed) || strengthPoints(b.c.strength ?? undefined) - strengthPoints(a.c.strength ?? undefined) || a.i - b.i)
      .map((x) => x.c);
    steps.set(z.id, { id: z.id, label: z.label, desc: z.desc, companies: ranked.slice(0, STEP_COMPANIES), hidden: Math.max(0, ranked.length - STEP_COMPANIES) });
  }
  const domains = sector.domains ?? [];
  const groups: StepGroup[] = domains
    .map((d) => ({ id: d.id, title: d.title, description: d.description, steps: sector.zones.filter((z) => z.domainId === d.id).map((z) => steps.get(z.id)!) }))
    .filter((g) => g.steps.length > 0);
  const grouped = new Set(groups.flatMap((g) => g.steps.map((s) => s.id)));
  const loose = sector.zones.filter((z) => !grouped.has(z.id)).map((z) => steps.get(z.id)!);
  if (loose.length) groups.push({ id: "other", title: null, description: null, steps: loose });
  return groups;
}

// ---- The listed companies ----

/** How many listed companies the short table shows. */
export const SHORT_LIST = 7;

export type ListedRow = {
  key: string;
  ticker: string;
  name: string;
  /** The step the company is most strongly tied to (its first on ties). */
  step: string;
  kind: CompanyKind;
  mcapCr: number | null;
  pe: number | null;
  pb: number | null;
  roce: number | null;
  /** Latest-year revenue growth, %, and the year it is for ("FY26"). */
  revGrowth: number | null;
  fy: string | null;
  /** 1-year price return minus the Nifty 50's, points. */
  vsNifty: number | null;
  /** Lenders only. */
  roa: number | null;
  gnpa: number | null;
  /** Why a figure is missing, for the dash's title. */
  why: Partial<Record<"pe" | "pb" | "roce" | "revGrowth" | "vsNifty" | "roa" | "gnpa", string>>;
};

/** Every listed company of the sector with figures, largest market value first (no figure: last, A to Z). */
export function listedRows(sector: SectorWithSlug): ListedRow[] {
  const rows: ListedRow[] = [];
  for (const c of sectorCompanies(sector)) {
    const f = c.supplier.f;
    if (!c.supplier.listed || !f?.ticker) continue;
    const kind = f.kind ?? companyKind(f.ticker);
    const k = keyRatios(f);
    const lend = lenderRatios(f);
    const roce = companyRoceMeaningful(f) && fin(f.kpi?.[3]) ? f.kpi![3]! : null;
    const pe = fin(f.kpi?.[0]) ? f.kpi![0]! : null;
    const home = c.zones.reduce<(typeof c.zones)[number] | null>((best, z) => (!best || strengthPoints(z.exposureStrength) > strengthPoints(best.exposureStrength) ? z : best), null);
    const why: ListedRow["why"] = {};
    if (pe == null) why.pe = missingRatioReason(f, "pe");
    if (k.pb == null) why.pb = k.pbNote ?? "No book value";
    if (roce == null) why.roce = notMeaningfulNote(kind) ?? missingRatioReason(f, "roce");
    if (k.revGrowth == null) why.revGrowth = k.caution ? "The latest year has a note: see the company" : (k.noFigures ?? (k.noPrior ? `No ${k.noPrior} figure to compare with` : "No figure"));
    if (k.vsNifty == null) why.vsNifty = k.vsNiftyNote ?? "No figure";
    if (kind !== "lender") why.roa = why.gnpa = "Lenders only";
    rows.push({
      key: c.key,
      ticker: f.ticker,
      name: c.supplier.name,
      step: home?.zoneLabel ?? "",
      kind,
      mcapCr: parseCrore(f.mcap),
      pe,
      pb: k.pb,
      roce,
      revGrowth: k.revGrowth,
      fy: k.fy,
      vsNifty: k.vsNifty,
      roa: lend?.roa ?? null,
      gnpa: lend?.gnpa ?? null,
      why,
    });
  }
  return rows.sort((a, b) => (b.mcapCr ?? -1) - (a.mcapCr ?? -1) || a.name.localeCompare(b.name));
}

/**
 * Which figures the table carries. ROCE means nothing for a lender or an insurer, so a page that is
 * mostly lenders (Banks) shows return on assets and gross NPA, and one that is mostly lenders and
 * insurers together (Insurance) shows P/B, in ROCE's place.
 */
export type TableLayout = "operating" | "lender" | "financial";
export function tableLayout(rows: Pick<ListedRow, "kind">[]): TableLayout {
  const lenders = rows.filter((r) => r.kind === "lender").length;
  const insurers = rows.filter((r) => r.kind === "insurer").length;
  return lenders * 2 > rows.length ? "lender" : (lenders + insurers) * 2 > rows.length ? "financial" : "operating";
}

/** The year the growth column is for when every row agrees ("FY26"), else null (the heading says "latest year"). */
export function sharedYear(rows: Pick<ListedRow, "fy" | "revGrowth">[]): string | null {
  const years = new Set(rows.filter((r) => r.revGrowth != null).map((r) => r.fy));
  const [only] = [...years];
  return years.size === 1 && only ? only : null;
}

// ---- Bottlenecks ----

/** How many bottlenecks show before "More bottlenecks". */
export const TOP_BOTTLENECKS = 4;

export type Bottlenecks = {
  /** The first bottleneck of each of the first steps that have any. */
  top: { zoneId: string; step: string; text: string }[];
  /** Everything else, by step. */
  rest: { zoneId: string; step: string; items: string[] }[];
  restCount: number;
};

/** The steps' bottlenecks, each text once (its first step keeps it), split into the few shown and the rest. */
export function bottleneckSplit(sector: Pick<SectorWithSlug, "zones">): Bottlenecks {
  const seen = new Set<string>();
  const byStep = sector.zones
    .map((z) => ({
      zoneId: z.id,
      step: z.label,
      items: (z.bottlenecks ?? []).filter((t) => {
        if (seen.has(t)) return false;
        seen.add(t);
        return true;
      }),
    }))
    .filter((s) => s.items.length > 0);
  const top = byStep.slice(0, TOP_BOTTLENECKS).map((s) => ({ zoneId: s.zoneId, step: s.step, text: s.items[0] }));
  const rest = byStep.map((s, i) => ({ ...s, items: i < TOP_BOTTLENECKS ? s.items.slice(1) : s.items })).filter((s) => s.items.length > 0);
  return { top, rest, restCount: rest.reduce((n, s) => n + s.items.length, 0) };
}

/** One step's slice of the industry's revenue, for the bar above the steps table. */
export type StepPoolSlice = { zone: string; label: string; color: string; share: number; value: string };

/**
 * How the covered companies' latest-year revenue splits across the steps: the same figures and rules
 * as Industry pools (low-exposure groups left out). Null when fewer than two steps have revenue,
 * where a bar would say nothing.
 */
export function stepPool(sector: SectorWithSlug): { year: string; slices: StepPoolSlice[] } | null {
  const pools = industryPools(sector.slug);
  if (!pools) return null;
  const labels = new Map(sector.zones.map((z) => [z.id, z.label]));
  const slices = layerShares(distinctLayerColors(layerPools(pools, new Set())), "rev")
    .filter((s) => s.share != null && s.item.zone && labels.has(s.item.zone))
    .map((s) => ({ zone: s.item.zone!, label: labels.get(s.item.zone!)!, color: s.item.color, share: s.share!, value: poolFmt("rev", s.value) }));
  return slices.length >= 2 ? { year: pools.year, slices } : null;
}
