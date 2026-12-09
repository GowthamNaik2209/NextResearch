// Pro tables: how one cell reads. The site's own formatters (src/lib/format.ts) so a figure reads the
// same here as in the basket table and the pop-ups. Pure: safe in the browser and in tests.
import { NA, croreShort, inr, pct, signedPct } from "@/lib/format";
import { ordinal } from "@/lib/financials/trend";
import type { ProMetric, ProValue } from "./catalogue";

export type CellTone = "up" | "down" | "soft" | null;

function text(m: ProMetric, v: number | boolean | string): string {
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "string") return v;
  switch (m.format) {
    case "signedPct":
      return signedPct(v);
    // A gap between two returns: percentage points, as the company page and pop-up write "1Y vs Nifty".
    case "signedPts":
      return signedPct(v).replace(/%$/, " pts");
    case "pct":
      return pct(v, 1);
    case "pct2":
      return pct(v, 2);
    case "multiple":
      return `${v.toFixed(1)}x`;
    case "crore":
      return croreShort(v);
    case "num":
      return v.toFixed(1);
    case "num2":
      return v.toFixed(2);
    case "int":
      return inr(v);
    case "ordinal":
      return ordinal(Math.round(v));
    case "yesNo":
      return v ? "Yes" : "No";
    case "text":
      return String(v);
  }
}

/**
 * One cell: the text and its tint. Signed percents are green up / red down (by the rounded figure, so
 * "0.0%" is never red). A filter's column is tinted by the filter instead: "up" when the company
 * passes, "soft" when not. A missing figure is "—" in the soft tone.
 */
export function formatCell(m: ProMetric, v: ProValue): { text: string; tone: CellTone } {
  if (v == null || (typeof v === "number" && !Number.isFinite(v))) return { text: NA, tone: "soft" };
  const t = text(m, v);
  if (m.pass) return { text: t, tone: m.pass(v) ? "up" : "soft" };
  if ((m.format === "signedPct" || m.format === "signedPts") && typeof v === "number") {
    const r = Number(v.toFixed(Math.abs(v) >= 100 ? 0 : 1));
    return { text: t, tone: r > 0 ? "up" : r < 0 ? "down" : null };
  }
  return { text: t, tone: null };
}
