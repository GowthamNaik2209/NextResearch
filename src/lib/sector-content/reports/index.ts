// Research decks for the reading list: joins each sector's authored report
// (./<slug>.ts) with that sector's live content — zone labels, and the seed
// financials of every company it names — into one plain `Deck` object that can
// cross the server/client boundary to the slide viewer (components/research).
import { getSector, parseCrore, type SectorSupplier } from "../index";
import { memoByFinancials } from "@/lib/financials/store";
import { cagrOf } from "@/lib/math";
import type { SectorReport } from "./types";
import { ev4w } from "./ev4w";
import { semiconductors } from "./semiconductors";
import { datacenter } from "./datacenter";
import { railways } from "./railways";
import { naval } from "./naval";
import { aerospace } from "./aerospace";
import { telecom5g } from "./telecom5g";
import { solarmodules } from "./solarmodules";
import { energy } from "./energy";
import { realestate } from "./realestate";
import { pharma } from "./pharma";
import { semicon2 } from "./semicon2";
import { rareearth } from "./rareearth";
import { defenceproc } from "./defenceproc";
import { ecms } from "./ecms";
import { hospitals } from "./hospitals";
import { capmarkets } from "./capmarkets";
import { transmission } from "./transmission";
import { consumerinternet } from "./consumerinternet";
import { banks } from "./banks";
import { insurance } from "./insurance";
import { hotels } from "./hotels";
import { itservices } from "./itservices";
import { autos } from "./autos";
import { chemicals } from "./chemicals";
import { fmcg } from "./fmcg";
import { consumerbrands } from "./consumerbrands";
import { machinery } from "./machinery";
import { metals } from "./metals";
import { pliacc } from "./pliacc";
import { greenh2 } from "./greenh2";
import type { SectorCategory } from "@/lib/sector-content/core";
import { companyKind, type CompanyKind } from "@/lib/financials/kinds";

export type { SectorReport, Tone } from "./types";

const REPORTS: Record<string, SectorReport> = {
  ev4w,
  semiconductors,
  datacenter,
  railways,
  naval,
  aerospace,
  telecom5g,
  solarmodules,
  energy,
  realestate,
  pharma,
  hospitals,
  capmarkets,
  transmission,
  consumerinternet,
  banks,
  insurance,
  hotels,
  itservices,
  autos,
  chemicals,
  fmcg,
  consumerbrands,
  machinery,
  metals,
  semicon2,
  rareearth,
  defenceproc,
  ecms,
  pliacc,
  greenh2,
};

export function getReport(slug: string): SectorReport | null {
  return Object.hasOwn(REPORTS, slug) ? REPORTS[slug] : null;
}

export type DeckCompany = {
  key: string;
  name: string;
  ticker: string;
  role: string;
  supplier: SectorSupplier;
  tier?: "core" | "direct" | "indirect";
  why?: string;
  mcap: string | null;
  mcapCr: number | null;
  revCr: number | null; // latest fiscal year in the seed data
  revYear: string | null; // e.g. "FY26"
  revCagr: number | null; // % a year, first to latest reported year
  revStart: number | null; // revenue in the CAGR's first year (flags small-base effects)
  cagrSpan: string | null; // e.g. "FY22-26"
  cagrNote: string | null; // why revCagr is missing despite reported revenue (history under 3 years)
  npMargin: number | null; // %, latest year; null for a lender or an insurer (not meaningful, see kind)
  pe: number | null;
  kind: CompanyKind;
  roce: number | null;
};

export type DeckNews = SectorReport["companyNews"][number] & { company: DeckCompany };

export type Deck = {
  slug: string;
  name: string;
  icon: string;
  category: SectorCategory;
  report: Omit<SectorReport, "beneficiaries" | "companyNews">;
  zoneLabels: Record<string, { label: string; companies: number }>;
  companies: DeckCompany[];
  news: DeckNews[];
};

// Seed financials hold five fiscal years, FY22..FY26 (see SupplierFinancials).
const FIRST_FY = 22;
const MIN_CAGR_YEARS = 3;
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function toCompany(key: string, sup: SectorSupplier): DeckCompany {
  const f = sup.f;
  const kind = f ? (f.kind ?? companyKind(f.ticker)) : "operating";
  const rev = (f?.rev ?? []).map(num);
  const np = (f?.np ?? []).map(num);
  const reported = rev.map((v, i) => (v != null && v > 0 ? i : -1)).filter((i) => i >= 0);
  const first = reported[0];
  const last = reported[reported.length - 1];
  const span = first != null && last != null ? last - first : 0;
  // A growth rate over one or two years (e.g. a 2024 listing) is not comparable with the
  // four-year CAGRs beside it on the scorecard, so it is left out and the row says why.
  const cagrOk = span >= MIN_CAGR_YEARS;
  const revLast = last != null ? rev[last] : null;
  const npLast = last != null ? np[last] : null;
  return {
    key,
    name: sup.name,
    ticker: f?.ticker ?? "",
    role: sup.role,
    supplier: sup,
    mcap: f?.mcap ?? null,
    mcapCr: parseCrore(f?.mcap),
    revCr: revLast,
    revYear: last != null ? `FY${FIRST_FY + last}` : null,
    revCagr: cagrOk ? (cagrOf(rev[first], revLast, span) ?? NaN) * 100 : null,
    revStart: cagrOk ? rev[first]! : null,
    cagrSpan: span > 0 ? `FY${FIRST_FY + first}-${FIRST_FY + last}` : null,
    cagrNote: span > 0 && !cagrOk ? `only ${span + 1} years reported` : null,
    npMargin: kind === "operating" && revLast && npLast != null ? (npLast / revLast) * 100 : null,
    pe: num(f?.kpi?.[0]),
    kind,
    roce: num(f?.kpi?.[3]),
  };
}

// Rebuilt only when new company figures are installed. The result is shared: never mutate it.
const deckCache = memoByFinancials(() => new Map<string, Deck | null>());
export function buildDeck(slug: string): Deck | null {
  const m = deckCache();
  if (!m.has(slug)) m.set(slug, makeDeck(slug));
  return m.get(slug)!;
}

function makeDeck(slug: string): Deck | null {
  const report = getReport(slug);
  const sector = getSector(slug);
  if (!report || !sector) return null;
  const { beneficiaries, companyNews, ...rest } = report;

  const zoneLabels: Deck["zoneLabels"] = {};
  for (const z of sector.zones) zoneLabels[z.id] = { label: z.label, companies: z.suppliers.length };

  const companies = beneficiaries.flatMap((b) => {
    const sup = sector.suppliers[b.key];
    return sup ? [{ ...toCompany(b.key, sup), tier: b.tier, why: b.why }] : [];
  });
  const news = companyNews.flatMap((n) => {
    const sup = sector.suppliers[n.key];
    return sup ? [{ ...n, company: companies.find((c) => c.key === n.key) ?? toCompany(n.key, sup) }] : [];
  });

  return {
    slug,
    name: sector.name,
    icon: sector.icon,
    category: sector.category ?? "sector",
    report: rest,
    zoneLabels,
    companies,
    news,
  };
}
