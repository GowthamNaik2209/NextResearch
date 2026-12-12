// The industry a company's filings and news are listed under in the Daily: its home industry
// (primarySector, the one rule every page uses), when that is a live industry or policy page; none
// ("Other covered companies") for a company the industries name only in passing (a ports company
// that appears only as a minor side link in Chemicals). Shared by the edition build and by After
// the bell at render time, so editions published before a home changed are grouped the new way too.
import { coveredOnlyInPassing, listSectors, primarySector } from "@/lib/sector-content";

let live: Set<string> | null = null;
const liveSlugs = () => (live ??= new Set(listSectors().filter((s) => !s.muted && s.category !== "index").map((s) => s.slug)));

/**
 * `fallback`: the slug to use when the company's home is not a live page (an index or muted sector),
 * e.g. the company table's sector. Returns null for a company covered only in passing.
 */
export function dailyHome(ticker: string, fallback: string | null): string | null {
  if (coveredOnlyInPassing(ticker)) return null;
  const home = primarySector(ticker);
  if (home && liveSlugs().has(home)) return home;
  return fallback && liveSlugs().has(fallback) ? fallback : null;
}
