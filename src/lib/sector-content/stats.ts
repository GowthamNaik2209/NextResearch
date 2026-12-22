// Landing-page numbers derived straight from the authored sector content, so
// the hero stats and search index can never drift from what the product
// actually contains (no hand-typed counts).
import { listSectors, tickerForSupplier } from "./index";
import { sectorNumbers } from "./insights";
import { companySlug, sectorCompanyCounts } from "./companies";
import { listIpos } from "../ipo-content";
import { memoByFinancials } from "@/lib/financials/store";

// The builders below walk every sector on each call, so each is cached until new company figures
// are installed (memoByFinancials). Results are shared: never mutate them.
export const getPlatformStats = memoByFinancials(() => {
  const sectors = listSectors().filter((s) => !s.muted);
  const tickers = new Set<string>();
  const listedTickers = new Set<string>();
  // The companies on an industry or policy map: an index (the Nifty 500) adds a few that are on none.
  const mappedTickers = new Set<string>();
  for (const s of sectors) {
    for (const sup of Object.values(s.suppliers)) {
      const t = tickerForSupplier(sup);
      tickers.add(t);
      if (sup.listed) listedTickers.add(t);
      if (sup.listed && s.category !== "index") mappedTickers.add(t);
    }
  }
  return { sectors: sectors.filter((s) => s.category !== "index").length, companies: tickers.size, listed: listedTickers.size, mapped: mappedTickers.size };
});

export type SearchEntry = {
  kind: "sector" | "ipo" | "company";
  label: string;
  sub: string;
  href: string;
  // Lower-case short forms matched alongside the label: the ticker and the initials of the
  // name ("l&t", "m&m", "sbi"), so people can type what they would say.
  aliases?: string[];
};

// "Larsen & Toubro" -> "l&t", "State Bank of India" -> "sbi": capitalised words and "&" only.
function initials(name: string): string | null {
  const parts = name.replace(/[().,]/g, " ").split(/\s+/).filter((w) => w === "&" || /^[A-Z]/.test(w));
  const ini = parts.map((w) => (w === "&" ? "&" : w[0])).join("");
  return ini.replace(/&/g, "").length >= 2 ? ini.toLowerCase() : null;
}

/**
 * A company's place in its search row: its layer and theme when it is in one place; else its themes
 * (industries and policies), then the indices it is in, named apart from them ("2 themes: Banks,
 * Insurance · Nifty 50, Nifty 500"; an index-only company: "Capital Goods · Nifty 500, Nifty Midcap 150").
 */
export function searchWhere(zone: string, themes: string[], indices: string[]): string {
  if (themes.length + indices.length === 1) return `${zone} · ${themes[0] ?? indices[0]}`;
  const head = themes.length > 1 ? `${themes.length} themes: ${themes.join(", ")}` : themes.length === 1 ? themes[0] : zone;
  return indices.length ? `${head} · ${indices.join(", ")}` : head;
}

// One flat index shipped to the hero search box: every live sector, then every company ONCE
// (a company mapped in several sectors lists them all in its sub-line). Listed companies open
// their company page (which links to each sector's map); unlisted ones deep-link into the map. IPOs come last, with their status as of today.
export function buildSearchIndex(): SearchEntry[] {
  return [
    ...contentIndex(),
    ...listIpos().map((r): SearchEntry => ({ kind: "ipo", label: `${r.name} IPO`, sub: `IPO · ${r.status.label}`, href: `/ipos?ipo=${r.slug}`, aliases: [r.name.toLowerCase(), "ipo", "ipos"] })),
  ];
}

const contentIndex = memoByFinancials((): SearchEntry[] => {
  const sectors = listSectors().filter((x) => !x.muted);
  const out: SearchEntry[] = sectors.map((s) => ({
    kind: "sector" as const,
    label: s.name,
    sub: s.category === "policy" ? "Policy" : s.category === "index" ? "Index" : "Industry",
    href: `/sector/${s.slug}`,
  }));
  const companies = new Map<string, { name: string; listed: boolean; ticker: string; sectors: string[]; href: string; zone: string; aka: string[] }>();
  for (const s of sectors)
    for (const z of s.zones)
      for (const link of z.suppliers) {
        const key = typeof link === "string" ? link : link.key;
        const sup = s.suppliers[key];
        if (!sup) continue;
        const ticker = tickerForSupplier(sup);
        const c = companies.get(ticker);
        if (c) {
          if (!c.sectors.includes(s.name)) c.sectors.push(s.name);
          c.aka.push(...(sup.aka ?? []));
          continue;
        }
        companies.set(ticker, {
          name: sup.name,
          aka: [...(sup.aka ?? [])],
          listed: sup.listed && !!sup.f?.ticker,
          ticker,
          sectors: [s.name],
          zone: z.label,
          href:
            sup.listed && sup.f?.ticker
              ? `/company/${companySlug(sup.f.ticker)}`
              : `/sector/${s.slug}/explore?zone=${encodeURIComponent(z.id)}&company=${encodeURIComponent(key)}`,
        });
      }
  const indexNames = new Set(sectors.filter((s) => s.category === "index").map((s) => s.name));
  for (const c of companies.values()) {
    const where = searchWhere(c.zone, c.sectors.filter((n) => !indexNames.has(n)), c.sectors.filter((n) => indexNames.has(n)));
    // Lower case, as search compares them with the typed term ("LTIMindtree" finds LTM).
    const aliases = [initials(c.name), c.listed ? c.ticker.toLowerCase() : null, ...c.aka.map((a) => a.toLowerCase())].filter((a): a is string => !!a);
    out.push({
      kind: "company",
      label: c.name,
      sub: `${c.listed ? `NSE: ${c.ticker}` : "Unlisted"} · ${where}`,
      href: c.href,
      aliases: [...new Set(aliases)],
    });
  }
  return out;
});

// One card per sector for the Analysis Deep dive. ThemeCards is a Client Component, so only plain
// serializable fields cross the boundary - notably not `build`, each sector's three.js
// geometry function (see explore/page.tsx for the same constraint).
export const buildSectorCards = memoByFinancials(() =>
  listSectors().map((s) => {
    return {
      slug: s.slug,
      icon: s.icon,
      name: s.name,
      tagline: s.tagline,
      category: s.category,
      muted: s.muted,
      zones: s.zones.length,
      ...sectorCompanyCounts(s),
      ...sectorNumbers(s.slug),
    };
  }),
);
