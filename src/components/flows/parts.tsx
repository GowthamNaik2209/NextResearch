import type { ReactNode } from "react";
import { StockLink } from "@/components/stock/StockLink";

// Small pieces shared by the FII / DII view's server blocks and its sortable (client) tables.

export { NotYet } from "./FlowCard";

export type Sort<K extends string> = { key: K; desc: boolean };

/** A column heading (in a `ruled` table) that sorts its table: tap to sort by it (largest first), tap again to reverse. */
export function SortHead<K extends string>({
  label,
  k,
  sort,
  onSort,
  left = false,
  className = "",
}: {
  label: ReactNode;
  k: K;
  sort: Sort<K>;
  onSort: (k: K) => void;
  left?: boolean;
  className?: string;
}) {
  const on = sort.key === k;
  return (
    <th aria-sort={on ? (sort.desc ? "descending" : "ascending") : "none"} className={(left ? "" : "r w-px ") + className}>
      <button type="button" onClick={() => onSort(k)} className={"tap-y inline-flex items-center gap-1 font-semibold hover:text-ink " + (on ? "text-ink" : "")}>
        {label}
        <span aria-hidden="true" className={"text-[13px] leading-none " + (on ? "" : "opacity-40")}>
          {on && !sort.desc ? "▲" : "▼"}
        </span>
      </button>
    </th>
  );
}

/** "Show all 128 companies" under a table that shows its first rows. */
export function ShowAll({ shown, total, all, onToggle, noun }: { shown: number; total: number; all: boolean; onToggle: () => void; noun: string }) {
  if (total <= shown && !all) return null;
  return (
    <button type="button" onClick={onToggle} className="tap-y mt-3 text-[15px] font-semibold text-ink underline decoration-ink/40 underline-offset-[3px] hover:text-accent hover:decoration-accent">
      {all ? "Show fewer" : `Show all ${total.toLocaleString("en-IN")} ${noun}`}
    </button>
  );
}

/**
 * A company in a table: its name (opens the stock pop-up), then its ticker and, when given, its industry
 * on a second line.
 */
export function Company({ ticker, name, sub }: { ticker: string; name: string; sub?: ReactNode }) {
  return (
    <div className="min-w-0">
      <StockLink ticker={ticker} title={name} className="tap-y font-semibold text-ink underline decoration-ink/40 underline-offset-[3px] hover:text-accent hover:decoration-accent">
        {shortName(name)}
      </StockLink>
      <div className="mt-0.5 text-[13px] leading-snug text-ink-soft pointer-coarse:mt-1.5">
        <span className="num">{ticker}</span>
        {sub && <> · {sub}</>}
      </div>
    </div>
  );
}

// "Bharat Forge Ltd" reads as "Bharat Forge" in a narrow row.
const shortName = (name: string) => name.replace(/\s+(Ltd\.?|Limited)$/i, "");

export const toneText = (v: number | null | undefined) => (v == null || Math.abs(v) < 0.005 ? "text-ink-soft" : v > 0 ? "text-pos" : "text-danger");

// Deal clients are published in capitals ("GOLDMAN SACHS (SINGAPORE) PTE"); short words that are
// abbreviations stay upper case.
const KEEP_CAPS = new Set(["LLP", "LLC", "PTE", "PLC", "LP", "SA", "SE", "AG", "BV", "B.V.", "UBS", "HSBC", "BNP", "BOFA", "SBI", "HDFC", "ICICI", "LIC", "UTI", "DSP", "AMC", "MF", "II", "III", "FPI", "JP", "J.P.", "ODI", "CLSA", "ABSL", "EPFO", "NPS", "PSU", "GIC", "ADIA", "VCC", "PCC"]);
export function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/(\s+|\(|\))/)
    .map((w) => (KEEP_CAPS.has(w.toUpperCase()) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join("");
}

/** A deal's value in ₹ crore. A fund's small counter-trade on a big deal day can be worth under a crore: "<1", not "0". */
export const dealCrore = (v: number) => (v < 0.5 ? "<1" : Math.round(v).toLocaleString("en-IN"));
