// Pro tables: the Excel download. The table as shown (visible columns in chip order, rows after the
// filters and the sort) under three header lines: the industry, the as-of dates and the filters in
// use. Numbers stay numbers (percent figures in percent, crore figures in ₹ crore, as the column
// header says) and a blank is an empty cell. Pure: built in the browser, tested here.
import { fmtDay } from "@/lib/format";
import type { Cell, Sheet } from "@/lib/xlsx";
import type { ProFormat, ProMetric, ProValue } from "./catalogue";
import type { ProRow } from "./state";

export type ProAsOf = { figures: string; prices: string | null; holdings: string | null };

const UNIT: Partial<Record<ProFormat, string>> = {
  signedPct: " (%)",
  pct: " (%)",
  pct2: " (%)",
  crore: " (₹ Cr)",
  multiple: " (x)",
};

/** The column heading: the label, with the unit its numbers are in. */
const heading = (m: ProMetric) => `${m.label}${UNIT[m.format] ?? ""}`;

/** "Figures as of 4 Dec 2026 · prices to 4 Dec 2026 · shareholding to the quarter ended 30 Sep 2026". */
export function asOfLine(a: ProAsOf): string {
  const parts = [`Figures as of ${fmtDay(a.figures)}`];
  if (a.prices) parts.push(`prices to ${fmtDay(a.prices)}`);
  if (a.holdings) parts.push(`shareholding to the quarter ended ${fmtDay(a.holdings)}`);
  return parts.join(" · ");
}

function cell(m: ProMetric, v: ProValue | undefined): Cell {
  if (v == null) return null;
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "string") return v;
  if (!Number.isFinite(v)) return null;
  return m.format === "int" || m.format === "ordinal" ? Math.round(v) : Math.round(v * 100) / 100;
}

export function proTableSheets(x: { name: string; asOf: ProAsOf; columns: ProMetric[]; rows: ProRow[]; filters: ProMetric[] }): Sheet[] {
  const head: Cell[] = ["Company", "Ticker", "Layer", ...x.columns.map(heading)];
  const rows: Cell[][] = [
    [x.name],
    [asOfLine(x.asOf)],
    [x.filters.length ? `Filters: ${x.filters.map((m) => m.label).join(" + ")}` : "No filters"],
    head,
    ...x.rows.map((r): Cell[] => [r.name, r.ticker, r.layer, ...x.columns.map((m) => cell(m, r.values[m.id]))]),
  ];
  return [
    {
      name: "Pro table",
      rows,
      bold: [0, 3],
      widths: [34, 14, 28, ...x.columns.map((m) => Math.max(12, Math.min(28, heading(m).length + 2)))],
      // Through the column-label row (the three header lines and the labels).
      freezeRows: 4,
    },
  ];
}

/** pro-table-<slug>-<YYYY-MM-DD>.xlsx, on the visitor's own calendar day. */
export function proTableFileName(slug: string, now: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `pro-table-${slug}-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.xlsx`;
}
