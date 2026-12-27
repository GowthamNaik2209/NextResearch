// The supply chains and indices a company sits in (the stock API's footprint) as the rows the pop-up
// shows: each chain's steps, the company's role there and how much of its business the link is, and
// which chain the pop-up's top row and role strip describe. Pure, and only the light `core` module
// is imported, so the pop-up never pulls the sector content into the browser.
import { EXPOSURE_TYPE_LABEL, type ExposureStrength } from "@/lib/sector-content/core";
import type { CompanyFootprint } from "@/lib/sector-content/exposure";

export type ChainRow = {
  slug: string;
  name: string;
  /** The company in this chain's 3D map (an index: on its heatmap). */
  href: string;
  /** The steps of the chain the company sits in, strongest link first. */
  steps: string[];
  /** Its roles there ("Operator"), strongest link first, each once. None where the chain has no roles written yet. */
  roles: string[];
  /** Its strongest link in the chain; null where none is written. */
  strength: ExposureStrength | null;
};

const RANK: Record<ExposureStrength, number> = { high: 3, medium: 2, low: 1 };
const rank = (s: ExposureStrength | null | undefined) => (s ? RANK[s] : 0);

/** The footprint as rows: supply chains (industries and policies) apart from indices, each in the site's own order. */
export function chainRows(fp: CompanyFootprint | null | undefined): { chains: ChainRow[]; indices: ChainRow[] } {
  const chains: ChainRow[] = [];
  const indices: ChainRow[] = [];
  for (const s of fp?.sectors ?? []) {
    // Strongest link first; equal links keep the chain's own order.
    const zones = s.zones.map((z, i) => ({ z, i })).sort((a, b) => rank(b.z.exposureStrength) - rank(a.z.exposureStrength) || a.i - b.i).map((x) => x.z);
    const row: ChainRow = {
      slug: s.sectorSlug,
      name: s.sectorName,
      href: s.href,
      steps: [...new Set(zones.map((z) => z.label))],
      // An index groups its stocks by the index's own industries: no role or share to read there.
      roles: s.isIndex ? [] : [...new Set(zones.flatMap((z) => (z.exposureType ? [EXPOSURE_TYPE_LABEL[z.exposureType]] : [])))],
      strength: s.isIndex ? null : (zones[0]?.exposureStrength ?? null),
    };
    (s.isIndex ? indices : chains).push(row);
  }
  return { chains, indices };
}

/**
 * The chain a pop-up describes at its top: the one it was opened from (`here`, a sector's slug) when
 * the company is in it, else its strongest supply chain (the first on a tie), else its first index.
 * `fromHere` says which, so the wording can say "here" only when it is true.
 */
export function homeChain(rows: { chains: ChainRow[]; indices: ChainRow[] }, here?: string | null): { row: ChainRow; fromHere: boolean; isIndex: boolean } | null {
  const opened = here ? (rows.chains.find((c) => c.slug === here) ?? rows.indices.find((c) => c.slug === here)) : undefined;
  if (opened) return { row: opened, fromHere: true, isIndex: rows.indices.includes(opened) };
  const strongest = rows.chains.reduce<ChainRow | null>((best, c) => (!best || rank(c.strength) > rank(best.strength) ? c : best), null);
  if (strongest) return { row: strongest, fromHere: false, isIndex: false };
  return rows.indices[0] ? { row: rows.indices[0], fromHere: false, isIndex: true } : null;
}

/** The sector a page belongs to, from its path ("/sector/datacenter/explore" -> "datacenter"); null elsewhere. */
export function sectorOfPath(pathname: string | null | undefined): string | null {
  return /^\/sector\/([^/]+)/.exec(pathname ?? "")?.[1] ?? null;
}
