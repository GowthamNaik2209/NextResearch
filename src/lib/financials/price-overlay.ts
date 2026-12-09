// The company table as the site shows it: Screener's fundamentals and valuation, with every
// price-based figure taken from the price store's figures (src/lib/prices/figures.ts) to one day,
// the Nifty 50's last stored close. Screener's own 1Y/3Y/5Y returns and 52-week range are replaced,
// not mixed in: a company the store has no figures for shows them blank. The trend percentile is
// ranked over the replaced 1Y returns and "1Y vs Nifty" runs both returns to the same day.
//
// Only the site's copy (query.ts readPublishedTable) is overlaid. The company refresh reads the raw
// table (query.ts readCompanyTable) and writes Screener's figures back, so no store figure ever lands
// in a Screener column. Pure: no I/O.
import type { SupplierFinancials } from "@/lib/sector-content";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import type { StoredFigures } from "@/lib/prices/figures-read";
import { withTrend } from "./trend";

export function withPriceFigures(
  table: Record<string, SupplierFinancials>,
  figures: { day: string; byKey: Map<string, StoredFigures> } | null,
): Record<string, SupplierFinancials> {
  // No finished day yet (the tables just created): Screener's figures stay, as before.
  if (!figures) return table;
  const nifty = figures.byKey.get(BENCHMARKS.nifty50.symbol);
  const out = Object.fromEntries(
    Object.entries(table).map(([k, f]) => {
      const s = figures.byKey.get(k) ?? null;
      const r1 = s?.ret["1Y"] ?? null;
      const row: SupplierFinancials = {
        ...f,
        cagr: [r1, s?.ret["3Y"] ?? null, s?.ret["5Y"] ?? null],
        range: [s?.low52 ?? null, s?.high52 ?? null],
        close: s?.close ?? null,
        closeDay: s?.closeDay ?? null,
        priceRet: s ? s.ret : null,
        pricesAsOf: figures.day,
        nifty1y: nifty?.ret["1Y"] ?? null,
        nifty1yDay: figures.day,
        ret1yMatched: r1,
      };
      return [k, row];
    }),
  );
  return withTrend(out);
}
