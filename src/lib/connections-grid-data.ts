// Builds the Connections grid from the authored sector content (server only: it reads every sector).
// The same companies, chains and exposure score as listConnectedCompanies and footprintScore; each
// step keeps its own deep link, and the columns are the industries those companies earn in.

import { EXPOSURE_TYPE_LABEL, companyLinkKey, listSectors, strengthPoints, tickerForSupplier, type ExposureType } from "@/lib/sector-content";
import { footprintScore, listConnectedCompanies } from "@/lib/sector-content/exposure";
import { shortName } from "@/lib/daily/short-names";
import type { GridCompany, GridData, GridIndustry, ShareLevel } from "@/lib/connections-grid";

export function buildConnectionsGrid(): GridData {
  const companies = listConnectedCompanies();
  const sectors = new Map(listSectors().map((s) => [s.slug, s]));

  // Columns: every industry or policy a connected company earns in, the fullest first.
  const counts = new Map<string, { name: string; count: number }>();
  for (const c of companies)
    for (const s of c.sectors) {
      const e = counts.get(s.sectorSlug);
      if (e) e.count++;
      else counts.set(s.sectorSlug, { name: s.sectorName, count: 1 });
    }
  const industries: GridIndustry[] = [...counts]
    .map(([slug, e]) => ({ slug, name: e.name, short: shortName(slug, e.name).bar, category: sectors.get(slug)?.category ?? "sector", count: e.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const column = new Map(industries.map((x, i) => [x.slug, i]));

  // The key a company goes by in one layer of one sector (it can differ between layers).
  const keys = new Map<string, string>();
  for (const s of sectors.values())
    for (const z of s.zones)
      for (const link of z.suppliers) {
        const key = companyLinkKey(link);
        const sup = s.suppliers[key];
        if (!sup?.listed) continue;
        const id = `${s.slug}|${z.id}|${tickerForSupplier(sup)}`;
        if (!keys.has(id)) keys.set(id, key);
      }

  const roles: string[] = [];
  const roleIndex = (type: ExposureType | undefined) => {
    if (!type) return -1;
    const label = EXPOSURE_TYPE_LABEL[type];
    const at = roles.indexOf(label);
    return at >= 0 ? at : roles.push(label) - 1;
  };

  const rows: GridCompany[] = companies.map((c) => ({
    ticker: c.ticker,
    name: c.name,
    score: footprintScore(c),
    steps: c.sectors.flatMap((s) => {
      // The sector's own link names the company's first key there: the fallback for a layer with none found.
      const first = new URLSearchParams(s.href.split("?")[1] ?? "").get("company") ?? "";
      return s.zones.map((z) => ({
        i: column.get(s.sectorSlug)!,
        zone: z.id,
        label: z.label,
        role: roleIndex(z.exposureType),
        lv: strengthPoints(z.exposureStrength) as ShareLevel,
        key: keys.get(`${s.sectorSlug}|${z.id}|${c.ticker}`) ?? first,
      }));
    }),
  }));

  return { industries, roles, companies: rows };
}
