// The sector registry: every sector's content, for server code, scripts and tests. Types and pure
// helpers live in ./core.ts (re-exported here); the browser explorer loads one sector at a time
// through ./sectors/load.ts instead of this file, which pulls in all of them.
import { PRODUCTS as PRODUCTS_RAW } from "./products";
import { financialsVersion, getFinancials, listFinancials } from "@/lib/financials/store";
import { isSideLink, linkWeight, companyLinkKey, type SectorDef, type SectorSupplier, type SectorWithSlug, type SupplierFinancials } from "./core";

export * from "./core";

// The sector modules are untyped authored content (see products.ts's header), so cast the whole
// registry once here rather than per call site.
const PRODUCTS = PRODUCTS_RAW as unknown as Record<string, SectorDef>;

const SECTOR_KEYS = Object.keys(PRODUCTS);

// Suppliers' figures are filled from the database (src/lib/financials/), so inside the Next server
// reading sectors before they are installed would quietly render blanks: fail loudly instead.
// Scripts and tests (no NEXT_RUNTIME) read the content without figures; the browser installs the
// slice it is handed (the 3D explorer) before reading.
function assertFiguresLoaded() {
  if (process.env.NEXT_RUNTIME && typeof window === "undefined" && financialsVersion() === 0)
    throw new Error("Company figures are not loaded: await ensureFinancials() (src/lib/financials/load.ts) first");
}

export function listSectorSlugs(): string[] {
  return [...SECTOR_KEYS];
}

export function listSectors(): SectorWithSlug[] {
  assertFiguresLoaded();
  return SECTOR_KEYS.map((slug) => ({ slug, ...PRODUCTS[slug] }));
}

export function getSector(slug: string): SectorWithSlug | null {
  assertFiguresLoaded();
  // Own keys only: "constructor" / "__proto__" are not industries.
  if (!Object.hasOwn(PRODUCTS, slug)) return null;
  return { slug, ...PRODUCTS[slug] };
}

export type Home = { slug: string; key: string; weight: number };
let homeByTicker: Map<string, Home> | null = null;

// Strongest link wins; ties keep the earlier sector (industries come before the policies that reuse
// their companies) and the earlier zone. The Nifty 50 is a company's home only where no industry or
// policy maps it in the chain itself - it beats a side link (HDFC Bank as a home-loan lender to real
// estate), never a direct one. The broad indices (Nifty 500, Midcap 150, Smallcap 250) never take a
// home from any live sector, side links included: they home only a company no live sector lists and
// the Nifty 50 doesn't hold, the smallest index first. Muted sectors only count for a company found
// nowhere else; a listed supplier linked from no zone resolves to its first record.
export const INDEX_HOME_RANK: Record<string, number> = { nifty50: 0, niftymidcap150: 1, niftysmallcap250: 1, nifty500: 2 };
const homePenalty = (slug: string, s: SectorDef) => {
  const rank = s.category === "index" ? (INDEX_HOME_RANK[slug] ?? 0) : 0;
  return s.muted ? 100 + rank : s.category === "index" ? 50 + rank : 0;
};

// Homes the strongest-link rule gets wrong, set by hand (owner, 13 Dec 2026). The rule ties often
// (V-Guard is as strong in Real Estate as in Consumer Brands) and then the earlier page wins, and a
// policy page can outrank the company's own industry (Tata Power on the solar scheme page). Each
// target must be a page that already lists the company: its pop-up shows that page's record.
export const HOME_OVERRIDES: Record<string, string> = {
  // Power producers and their EPC arms: Energy Generation, not the solar-module scheme page.
  ACMESOLAR: "energy", NTPCGREEN: "energy", TATAPOWER: "energy", CLEANMAX: "energy", JNPR: "energy", SWSOLAR: "energy", WAAREERTL: "energy",
  // Towers, switchgear and line hardware.
  KARAMTARA: "transmission", SCHNEIDER: "transmission", SALASAR: "transmission",
  // Auto components and two-wheelers.
  SUNDRMFAST: "autos", CRAFTSMAN: "autos", PRICOLLTD: "autos", MSUMI: "autos", BHARATFORG: "autos", OLAELEC: "autos",
  // Appliances and air conditioners.
  VGUARD: "consumerbrands", "BOSCH-HCIL": "consumerbrands", VOLTAS: "consumerbrands",
  APLAPOLLO: "metals",
  CGPOWER: "machinery", NRBBEARING: "machinery",
  // Refiners, oil producers and specialty chemicals.
  RELIANCE: "chemicals", BPCL: "chemicals", OIL: "chemicals", NEOGEN: "chemicals",
  MEDIASSIST: "insurance",
  DIXON: "ecms",
  // An EPC conglomerate: medium in railways, real estate and transmission alike. Railways, so its P/E
  // peers are contractors, not property developers (primaryIndustry in ./companies).
  LT: "railways",
};

/** Every listed ticker's home, computed from a registry (the real one below; tests pass variants), then `overrides`. */
export function homesFor(products: Record<string, SectorDef>, overrides: Record<string, string> = {}): Map<string, Home> {
  const best = new Map<string, Home>();
  // Companies an industry or policy maps in the chain itself (not only as a lender or enabler beside it).
  const direct = new Set<string>();
  const ordered = Object.keys(products).sort((a, b) => homePenalty(a, products[a]) - homePenalty(b, products[b]));
  for (const slug of ordered) {
    const sector = products[slug];
    const penalty = homePenalty(slug, sector);
    for (const z of sector.zones)
      for (const link of z.suppliers) {
        const key = companyLinkKey(link);
        const sup = sector.suppliers[key];
        const t = sup?.f?.ticker;
        if (!sup?.listed || !t) continue;
        const weight = linkWeight(link) - penalty;
        const prev = best.get(t);
        const live = !sector.muted && sector.category !== "index";
        if (live && !isSideLink(link)) direct.add(t);
        // Ordered live sectors first, so by the Nifty 50's turn `direct` is complete.
        const overSide = slug === "nifty50" && !sector.muted && !!prev && prev.weight > -penalty && !direct.has(t);
        if (!prev || weight > prev.weight || overSide) best.set(t, { slug, key, weight: overSide ? Infinity : weight });
      }
  }
  for (const slug of ordered)
    for (const [key, sup] of Object.entries(products[slug].suppliers)) {
      const t = sup.f?.ticker;
      if (sup.listed && t && !best.has(t)) best.set(t, { slug, key, weight: -Infinity });
    }
  for (const [t, slug] of Object.entries(overrides)) {
    let pick: Home | null = null;
    for (const z of products[slug]?.zones ?? [])
      for (const link of z.suppliers) {
        const key = companyLinkKey(link);
        const sup = products[slug].suppliers[key];
        if (sup?.listed && sup.f?.ticker === t && (!pick || linkWeight(link) > pick.weight)) pick = { slug, key, weight: linkWeight(link) };
      }
    if (pick) best.set(t, pick);
  }
  return best;
}
const homes = () => (homeByTicker ??= homesFor(PRODUCTS, HOME_OVERRIDES));

/**
 * Listed companies a live industry or policy names only in passing: as a lender, enabler or minor
 * supplier beside the chain (a side link), never above medium strength there, and with no hand-set
 * home. JSW Infrastructure (ports) appears only as a low side link in Chemicals; listing its news
 * under Chemicals would misread it. RITES, a high side link in Railways, is not one of them.
 */
export function coveredInPassingFor(products: Record<string, SectorDef>, overrides: Record<string, string> = {}): Set<string> {
  const direct = new Set<string>();
  const strongest = new Map<string, number>();
  for (const sector of Object.values(products)) {
    if (sector.muted || sector.category === "index") continue;
    for (const z of sector.zones)
      for (const link of z.suppliers) {
        const sup = sector.suppliers[companyLinkKey(link)];
        const t = sup?.f?.ticker;
        if (!sup?.listed || !t) continue;
        if (!isSideLink(link)) direct.add(t);
        strongest.set(t, Math.max(strongest.get(t) ?? -Infinity, linkWeight(link)));
      }
  }
  const out = new Set<string>();
  for (const [t, w] of strongest) if (!direct.has(t) && w < 2 /* a high side link weighs 2.5, a medium one 1.5 */ && !(t in overrides)) out.add(t);
  return out;
}
let passing: Set<string> | null = null;
/** True when the site's industries name this company only in passing (coveredInPassingFor). */
export const coveredOnlyInPassing = (ticker: string) => (passing ??= coveredInPassingFor(PRODUCTS, HOME_OVERRIDES)).has(ticker);

/** The sector (slug) and supplier key that describe a listed company everywhere it is shown once. */
export function primaryLink(ticker: string): { slug: string; key: string } | null {
  const h = homes().get(ticker);
  return h ? { slug: h.slug, key: h.key } : null;
}

/** The sector or policy slug a listed company is shown under when it is shown once. */
export function primarySector(ticker: string): string | null {
  return homes().get(ticker)?.slug ?? null;
}

// Listed ticker -> its home supplier record (plain data). Used wherever a company is shown outside
// the 3D explorer (watchlist, stock pop-up) and as the allowlist for the live stock API routes,
// which proxy third-party sites and so must only serve tickers we cover.
export function findSupplierByTicker(ticker: string): SectorSupplier | null {
  assertFiguresLoaded();
  const h = homes().get(ticker);
  return h ? PRODUCTS[h.slug].suppliers[h.key] : null;
}

// The one record of a listed company's figures (the company table in the database, loaded by
// src/lib/financials/load.ts): every sector, policy and IPO peer table reads a company from here,
// so the same ticker shows the same numbers everywhere.
export function companyFinancials(ticker: string): SupplierFinancials | null {
  return getFinancials(ticker);
}

export function listCompanyFinancials(): SupplierFinancials[] {
  return listFinancials();
}
