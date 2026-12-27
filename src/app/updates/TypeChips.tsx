import Link from "next/link";
import { InfoTip } from "@/components/InfoTip";
import { FILING_TYPES, type FilingType } from "@/lib/filings/classify";
import type { Period } from "@/lib/flows/periods";
import { updatesHref } from "./controls";
import { FilterRow, OPTION, OPTION_OFF } from "./FilterRow";

// Filters the filings by type, as ToneChips does the headlines by tone. A type with no filings
// right now is shown but can't be picked.
export function TypeChips({ counts, active, sector, period }: { counts: Record<FilingType, number>; active?: FilingType; sector?: string; period?: Period }) {
  const total = FILING_TYPES.reduce((n, t) => n + counts[t.type], 0);
  const chips: { type?: FilingType; label: string; n: number }[] = [{ label: "All", n: total }, ...FILING_TYPES.map((t) => ({ ...t, n: counts[t.type] }))];
  return (
    <FilterRow
      label="Filter by filing type"
      after={
        <InfoTip label="What counts as a filing here">
          Announcements covered companies made to NSE in the last 7 days: results, orders, deals and stake changes, dividends and buybacks, credit ratings, management changes and other material events. Routine notices (call schedules, newspaper copies, trading-window dates) are left out. The summary is NSE&rsquo;s own; open the PDF for the full filing.
        </InfoTip>
      }
    >
      {chips.map((c) => {
        const on = c.type === active;
        const body = (
          <>
            {c.label}
            <span className="num font-normal text-ink-soft">{c.n}</span>
          </>
        );
        // A type with nothing in it can't be picked; one already picked (a shared link) stays a link.
        return c.n === 0 && !on ? (
          <span key={c.label} aria-disabled="true" className={OPTION_OFF}>
            {body}
          </span>
        ) : (
          <Link key={c.label} href={updatesHref({ sector, view: "filings", type: c.type, period })} scroll={false} aria-current={on ? "true" : undefined} className={OPTION}>
            {body}
          </Link>
        );
      })}
    </FilterRow>
  );
}
