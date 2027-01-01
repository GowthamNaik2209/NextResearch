// A mix's Pro table: the companies of several picks (lib/mix) in one table, each once. An industry
// picked whole brings its own table (built or kept as its page's is). A company picked another way
// comes from its main industry's table when that is already kept today, and is read on its own
// otherwise. Every row then reads as its main industry has it (industry, layer, exposure, strength),
// whichever pick it came from, and the two figures that compare it with the table (share of revenue,
// size rank) are worked out over the companies showing. Needs ensureFinancials() and ensureRiskStats()
// first (the route's job).
import { isoDay } from "@/lib/financials/rows";
import { dataAsOf } from "@/lib/sector-content/insights";
import { figuresDay } from "@/lib/baskets/ideas-data";
import { riskStatsLoading } from "@/lib/baskets/projection-risk-data";
import { mixName } from "@/lib/mix/mix";
import type { ResolvedPick } from "@/lib/mix/resolve";
import { PRO_DEPS, buildProTable, fillMarket, isPartial, keptProTable, type ProDeps } from "./build";
import { homeRows, mainSector } from "./companies";
import { addPageRanks, type ProRow, type ProTableData } from "./state";

/** What a row takes from the company's main industry rather than from the pick it came with. An industry can carry its own note on a company's latest year, which decides the ⚠ marks (`flag`) and blanks the PEG. */
const HOME_IDS = ["industry", "layer", "exposure", "strength", "peg3"];

/** A table's row as the company's main industry has it: the same figures, its place read there. */
export function asAtHome(row: ProRow, home: ProRow): ProRow {
  const values = { ...row.values };
  const why = { ...row.why };
  for (const id of HOME_IDS) {
    values[id] = home.values[id] ?? null;
    delete why[id];
    if (home.why[id]) why[id] = home.why[id];
  }
  const out: ProRow = { ...row, name: home.name, layer: home.layer, zones: home.zones, values, why };
  delete out.flag;
  return home.flag ? { ...out, flag: home.flag } : out;
}

export type MixDeps = { table: (slug: string) => Promise<ProTableData | null>; kept: (slug: string) => Promise<ProTableData | null>; market: ProDeps };
const DEPS: MixDeps = { table: buildProTable, kept: keptProTable, market: PRO_DEPS };

const latest = (days: (string | null)[]) => days.reduce((a, b) => (b && (!a || b > a) ? b : a), null);

export async function buildMixTable(picks: ResolvedPick[], tickers: string[], deps: MixDeps = DEPS): Promise<ProTableData> {
  const whole = picks.filter((p) => p.id.startsWith("industry:") && !p.problem);
  const inWhole = new Set(whole.flatMap((p) => p.tickers));
  const single = tickers.filter((t) => !inWhole.has(t));
  const home = new Map(homeRows(tickers).map((r) => [r.ticker, r]));
  const found = new Map<string, ProRow>();
  const take = (rows: ProRow[]) => rows.forEach((r) => found.has(r.ticker) || found.set(r.ticker, r));

  const readSingles = async () => {
    // Industries only: an index's table is hundreds of rows to read for one company.
    const homes = [...new Set(single.flatMap((t) => mainSector(t) ?? []))].filter((s) => !s.category).map((s) => s.slug);
    const wanted = new Set(single);
    const kept = (await Promise.all(homes.map(deps.kept))).flatMap((t) => (t ? [{ ...t, rows: t.rows.filter((r) => wanted.has(r.ticker)) }] : []));
    const have = new Set(kept.flatMap((t) => t.rows.map((r) => r.ticker)));
    return { kept, loose: await fillMarket(single.flatMap((t) => (have.has(t) ? [] : (home.get(t) ?? []))), deps.market) };
  };
  const [industries, { kept, loose }] = await Promise.all([Promise.all(whole.map((p) => deps.table(p.id.slice("industry:".length)))), readSingles()]);
  const tables = [...industries.flatMap((t) => t ?? []), ...kept];
  // A company in two of the tables: its main industry's row where that is one of them, else the first.
  // So the order the picks were added in never changes a figure that is in its own industry's table.
  for (const t of tables) take(t.rows.filter((r) => mainSector(r.ticker)?.slug === t.slug));
  for (const t of tables) take(t.rows);
  take(loose.rows);

  const rows = tickers.flatMap((t) => {
    const r = found.get(t);
    const h = home.get(t);
    return r && h ? [asAtHome(r, h)] : [];
  });
  addPageRanks(rows);
  const shown = new Set(rows.map((r) => r.ticker));
  const figures = dataAsOf();
  return {
    slug: "mix",
    name: mixName(picks.filter((p) => !p.problem).map((p) => p.name)),
    asOf: {
      figures: isoDay(figures) ?? figures,
      prices: figuresDay() ?? latest([loose.asOf.prices, ...tables.map((t) => t.asOf.prices)]),
      holdings: latest([loose.asOf.holdings, ...tables.map((t) => t.asOf.holdings)]),
    },
    rows,
    pending: [...new Set([...tables.flatMap((t) => t.pending), ...loose.pending])].filter((t) => shown.has(t)),
    partial: tables.some((t) => t.partial) || (loose.rows.length > 0 && isPartial(loose, riskStatsLoading())),
  };
}
