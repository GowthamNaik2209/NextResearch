// Pro tables: the Excel download. The table as shown (visible columns in chip order, rows after the
// filters and the sort) under its header lines: the industry, the as-of dates, a note when some prices
// were still loading, the filters in use, the not-advice line and, with a projection column, the
// projection disclaimer. Numbers stay numbers (percent figures in percent, crore figures in ₹ crore, as the column
// header says) and a blank is an empty cell. Pure: built in the browser, tested here.
import { PROJECTION_DISCLAIMER } from "@/components/baskets/projection-view";
import { fmtDay } from "@/lib/format";
import type { Cell, Sheet } from "@/lib/xlsx";
import type { ProFormat, ProMetric, ProValue } from "./catalogue";
import type { ProRow } from "./state";

export type ProAsOf = { figures: string; prices: string | null; holdings: string | null };

export const NOT_ADVICE = "For information only, not investment advice.";
export const STILL_LOADING_NOTE = "Some prices were still loading when this file was made.";

/** Whether any shown column is a projection (Bear / Base / Bull), which then carries PROJECTION_DISCLAIMER. */
export const hasProjection = (columns: ProMetric[]) => columns.some((m) => m.group === "proj");

const UNIT: Partial<Record<ProFormat, string>> = {
  signedPct: " (%)",
  signedPts: " (pts)",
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

export function proTableSheets(x: {
  name: string;
  asOf: ProAsOf;
  columns: ProMetric[];
  rows: ProRow[];
  filters: ProMetric[];
  /** The answer was part-loaded (some prices still loading): the file says so. */
  partial?: boolean;
}): Sheet[] {
  const lines: Cell[][] = [
    [x.name],
    [asOfLine(x.asOf)],
    ...(x.partial ? [[STILL_LOADING_NOTE]] : []),
    [x.filters.length ? `Filters: ${x.filters.map((m) => m.label).join(" + ")}` : "No filters"],
    [NOT_ADVICE],
    ...(hasProjection(x.columns) ? [[PROJECTION_DISCLAIMER]] : []),
  ];
  const headRow = lines.length;
  // Figures from a latest year the site flags (shown ⚠ on the page): a Note column says which and why.
  const noteOf = (r: ProRow): string | null => {
    const ids = x.columns.filter((m) => r.values[m.id] != null && r.flag?.[m.id]);
    return ids.length ? `${ids.map((m) => m.label).join(", ")}: ${r.flag![ids[0].id]}` : null;
  };
  const notes = x.rows.map(noteOf);
  const withNotes = notes.some((n) => n);
  const rows: Cell[][] = [
    ...lines,
    ["Company", "Ticker", "Layer", ...x.columns.map(heading), ...(withNotes ? ["Note"] : [])],
    ...x.rows.map((r, i): Cell[] => [r.name, r.ticker, r.layer, ...x.columns.map((m) => cell(m, r.values[m.id])), ...(withNotes ? [notes[i]] : [])]),
  ];
  return [
    {
      name: "Pro table",
      rows,
      bold: [0, headRow],
      widths: [34, 14, 28, ...x.columns.map((m) => Math.max(12, Math.min(28, heading(m).length + 2))), ...(withNotes ? [60] : [])],
      // Through the column-label row (the header lines and the labels).
      freezeRows: headRow + 1,
    },
  ];
}

/** pro-table-<slug>-<YYYY-MM-DD>.xlsx, on the visitor's own calendar day. */
export function proTableFileName(slug: string, now: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `pro-table-${slug}-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.xlsx`;
}
