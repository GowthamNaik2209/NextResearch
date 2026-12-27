// The Connections grid: covered companies in more than one supply chain down the side, the
// industries they earn in across the top. Shared by the page (server) and the grid (client), so
// nothing here may import the sector content itself: connections-grid-data.ts builds the data.

import { EXPOSURE_STRENGTH_LABEL, type ExposureStrength, type SectorCategory } from "@/lib/sector-content/core";
import type { ConnectionsSearchEntry } from "@/lib/connections-search";

/** How many companies the grid opens on, before "Show all". */
export const CONNECTIONS_FIRST = 16;

/** A company's share of business at a step: 1 low, 2 medium, 3 high (the exposure strength's points). */
export type ShareLevel = 1 | 2 | 3;

const STRENGTH: Record<ShareLevel, ExposureStrength> = { 1: "low", 2: "medium", 3: "high" };
/** "Low" | "Medium" | "High": the words the rest of the site uses for an exposure strength. */
export const shareWord = (lv: ShareLevel) => EXPOSURE_STRENGTH_LABEL[STRENGTH[lv]];

export type GridIndustry = {
  slug: string;
  name: string;
  /** The short name a column header has room for. */
  short: string;
  category: SectorCategory;
  /** Connected companies that earn in it. */
  count: number;
};

/** One step (layer) of an industry's chain a company sits at. */
export type GridStep = {
  /** Index into GridData.industries. */
  i: number;
  zone: string;
  label: string;
  /** Index into GridData.roles ("Direct supplier"...), -1 when the step has none. */
  role: number;
  lv: ShareLevel;
  /** The company's key in that industry, for the deep link into its explorer. */
  key: string;
};

export type GridCompany = {
  ticker: string;
  name: string;
  /** Exposure score: the points of every step it sits at, added up. */
  score: number;
  steps: GridStep[];
};

export type GridData = {
  /** Columns, the industry with the most connected companies first. */
  industries: GridIndustry[];
  roles: string[];
  /** Most chains first. */
  companies: GridCompany[];
};

export type GridRow = GridCompany & {
  /** Industries it earns in. */
  chains: number;
  /** One per column: its strongest step in that industry, 0 where it has none. */
  cells: (0 | ShareLevel)[];
  /** Its strongest step anywhere. */
  top: ShareLevel;
};

export function gridRows(data: GridData): GridRow[] {
  return data.companies.map((c) => {
    const cells: (0 | ShareLevel)[] = data.industries.map(() => 0);
    for (const s of c.steps) if (s.lv > cells[s.i]) cells[s.i] = s.lv;
    const held = cells.filter((x) => x > 0);
    return { ...c, cells, chains: held.length, top: Math.max(1, ...held) as ShareLevel };
  });
}

export type GridSort = "chains" | "score";

/**
 * The rows a view shows, in order. `industry` (a column index) keeps the companies that earn there;
 * `min` keeps a share of at least that level: in the picked industry when there is one, else anywhere.
 */
export function selectRows(rows: GridRow[], view: { sort: GridSort; min: ShareLevel; industry: number | null }): GridRow[] {
  const { sort, min, industry } = view;
  const kept = rows.filter((r) => (industry == null ? r.top >= min : r.cells[industry] >= min));
  const byName = (a: GridRow, b: GridRow) => a.name.localeCompare(b.name);
  return kept.sort(
    sort === "chains"
      ? (a, b) => b.chains - a.chains || b.score - a.score || byName(a, b)
      : (a, b) => b.score - a.score || b.chains - a.chains || byName(a, b),
  );
}

/** The step in its industry's explorer, with the company picked. */
export const stepHref = (industry: GridIndustry, step: GridStep) =>
  `/sector/${industry.slug}/explore?zone=${encodeURIComponent(step.zone)}&company=${encodeURIComponent(step.key)}`;

/** The words behind one square: "High share: Packaging and test, Semiconductors". */
export function squareText(row: GridRow, i: number, data: GridData): string {
  const lv = row.cells[i];
  if (!lv) return "";
  const here = row.steps.filter((s) => s.i === i);
  const top = here.filter((s) => s.lv === lv).map((s) => s.label);
  const rest = here.length - top.length;
  const more = rest ? ` (and ${rest} more ${rest === 1 ? "step" : "steps"} at a lower share)` : "";
  return `${shareWord(lv)} share: ${top.join("; ")}${more}, ${data.industries[i].name}`;
}

/** A company's industries by share, strongest first: [3, [..]], [2, [..]], [1, [..]] (empty levels left out). */
export function industriesByShare(row: GridRow, data: GridData): [ShareLevel, GridIndustry[]][] {
  return ([3, 2, 1] as const)
    .map((lv): [ShareLevel, GridIndustry[]] => [lv, data.industries.filter((_, i) => row.cells[i] === lv)])
    .filter(([, list]) => list.length > 0);
}

/** The same as one sentence per level: "High share: Defence Procurement. Medium share: Railways, Real Estate." */
export const shareSentence = (row: GridRow, data: GridData) =>
  industriesByShare(row, data)
    .map(([lv, list]) => `${shareWord(lv)} share: ${list.map((x) => x.name).join(", ")}.`)
    .join(" ");

/** What the page's search box looks through: every company in the grid and every industry column. */
export function searchEntries(data: GridData): ConnectionsSearchEntry[] {
  return [
    ...data.companies.map((c) => ({
      kind: "company" as const,
      key: `c:${c.ticker}`,
      label: c.name,
      ticker: c.ticker,
      sub: `${c.ticker} · ${[...new Set(c.steps.map((s) => s.i))].map((i) => data.industries[i].name).join(", ")}`,
    })),
    ...data.industries.map((x) => ({
      kind: "sector" as const,
      key: `s:${x.slug}`,
      label: x.name,
      href: `/sector/${x.slug}`,
      category: x.category,
      sub: `${x.count} connected ${x.count === 1 ? "company" : "companies"}`,
    })),
  ];
}
