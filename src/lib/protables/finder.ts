// The Pro tables page's list (/pro-tables): every industry, policy and index with a Pro table, and how
// many companies its table holds; and the Industry pools page's (/industry-pools), the same for pools. Needs ensureFinancials() first, like every figure read.
import { getSector } from "@/lib/sector-content";
import { sectorCompanies } from "@/lib/sector-content/companies";
import { industryViewOptions } from "@/lib/baskets/industry-views";
import { industryPools } from "@/lib/baskets/pools-data";
import { memoByFinancials } from "@/lib/financials/store";
import type { FinderGroup } from "./finder-search";

const LABELS = [
  ["industry", "Industries"],
  ["policy", "Policies"],
  ["index", "Indices"],
] as const;

/** Everyday words for an entry whose name doesn't hold them, for the page's search. */
const ALSO: Record<string, string> = {
  ev4w: "ev electric vehicle car",
  semiconductors: "chip",
  datacenter: "data centre cloud server",
  railways: "train coach",
  naval: "ship defense navy",
  aerospace: "aircraft plane defence defense",
  telecom5g: "telecommunications mobile network",
  solarmodules: "panel renewable",
  energy: "power electricity renewable wind solar",
  realestate: "property housing",
  pharma: "medicine drug",
  hospitals: "health diagnostics",
  capmarkets: "broker exchange amc mutual fund",
  transmission: "electricity cable",
  consumerinternet: "online app ecommerce",
  banks: "nbfc lender loan finance",
  insurance: "life insurer",
  hotels: "tourism airline",
  itservices: "software technology",
  autos: "car bike two wheeler vehicle tractor",
  chemicals: "fertiliser fertilizer pesticide",
  fmcg: "consumer goods food",
  consumerbrands: "shop fashion jewellery",
  machinery: "capital goods engineering",
  metals: "aluminium copper",
  semicon2: "chip smartphone electronics",
  rareearth: "lithium mining magnet",
  defenceproc: "defense military weapon",
  ecms: "pcb",
  pliacc: "ev cell lithium",
};

/** The companies in a sector's Pro table: one per listed ticker, as proTableCompanies lists them. */
export function tableTickers(slug: string): string[] {
  const sector = getSector(slug);
  if (!sector) return [];
  return [...new Set(sectorCompanies(sector).flatMap((c) => (c.supplier.listed && c.supplier.f?.ticker ? [c.supplier.f.ticker] : [])))];
}

/** Industries, policies, then indices, each A to Z: those with the view, and how many companies it holds. */
const groupsWith = (view: "pro" | "pools", count: (slug: string) => number): FinderGroup[] => {
  const options = industryViewOptions().filter((o) => o[view]);
  return LABELS.map(([id, label]) => ({
    label,
    items: options.filter((o) => o.group === id).map((o) => ({ slug: o.slug, name: o.name, count: count(o.slug), also: ALSO[o.slug] })),
  })).filter((g) => g.items.length > 0);
};
export const proTableGroups = memoByFinancials(() => groupsWith("pro", (slug) => tableTickers(slug).length));
export const poolGroups = memoByFinancials(() => groupsWith("pools", (slug) => industryPools(slug)?.companies.length ?? 0));
