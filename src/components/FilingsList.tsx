import Link from "next/link";
import { findSupplierByTicker } from "@/lib/sector-content";
import { StockLink } from "@/components/stock/StockLink";
import { NewsTime } from "@/components/stock/NewsTime";
import { formatNewsDate } from "@/lib/live/news-date";
import { filingLabel } from "@/lib/filings/classify";
import type { FilingItem } from "@/lib/live/filings";

// An arrow for links that leave the site, kept as text (the selector stops a phone drawing it as an emoji).
const OUT = "↗\uFE0E";
// The columns where the list is wide enough to read as a table: filed, company, what it says, type, filing.
const COLS = "@3xl:grid-cols-[5.5rem_13rem_minmax(0,1fr)_8rem_3.5rem] @3xl:gap-x-6";
const NAME = "tap-y font-semibold text-ink underline decoration-ink/40 underline-offset-[3px] hover:text-accent hover:decoration-accent";

/**
 * Corporate filings as a ruled list: when it was filed, the company, NSE's summary (it opens the filing)
 * with NSE's subject line under it, the type and the PDF. Laid out by the width of the list itself, as
 * NewsList is: a table with column heads where there is room, otherwise each filing stacked.
 */
export function FilingsList({ items, showSector = true }: { items: FilingItem[]; showSector?: boolean }) {
  return (
    <div className="@container">
      <div className="border-t-2 border-ink">
        <div aria-hidden="true" className={"hidden border-b border-ink py-2.5 text-sm font-semibold text-ink-soft @3xl:grid " + COLS}>
          <span>Filed</span>
          <span>Company</span>
          <span>What it says</span>
          <span>Type</span>
          <span className="text-right">Filing</span>
        </div>
        <ul>
          {items.map((f) => (
            <li key={f.url + f.ts} className={"grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b border-line py-4 @3xl:py-3 " + COLS}>
              <NewsTime className="num self-center text-[13px] text-ink-soft @3xl:self-start @3xl:pt-0.5 @3xl:text-sm" label={formatNewsDate(f.ts)} ts={f.ts} />
              <p className="col-span-2 row-start-2 min-w-0 text-[15px] leading-snug text-ink-soft @3xl:col-span-1 @3xl:row-start-auto">
                {findSupplierByTicker(f.ticker) ? (
                  <StockLink ticker={f.ticker} title={f.company} className={NAME}>
                    {displayName(f)}
                  </StockLink>
                ) : (
                  <span title={f.company} className="font-semibold text-ink">
                    {displayName(f)}
                  </span>
                )}
                {showSector && f.sectorSlug && (
                  <>
                    <span aria-hidden="true" className="@3xl:hidden">
                      {" · "}
                    </span>
                    <Link href={`/sector/${f.sectorSlug}`} className="tap-y hover:text-ink hover:underline @3xl:mt-0.5 @3xl:block @3xl:text-sm">
                      {f.sectorName}
                    </Link>
                  </>
                )}
              </p>
              <div className="col-span-2 row-start-3 min-w-0 @3xl:col-span-1 @3xl:row-start-auto">
                <a href={f.url} target="_blank" rel="noopener noreferrer" title={f.summary} className="tap-y line-clamp-3 text-[15px] leading-snug text-ink hover:text-accent hover:underline pointer-coarse:mt-2 @3xl:line-clamp-2 @3xl:text-base @3xl:leading-snug">
                  {f.summary}
                </a>
                <p className="mt-1 flex min-w-0 items-baseline gap-x-3 text-[13px] text-ink-soft pointer-coarse:mt-2.5 @3xl:text-sm">
                  <span className="min-w-0 truncate" title={f.subject}>
                    NSE · {f.subject}
                  </span>
                  <a href={f.url} target="_blank" rel="noopener noreferrer" className="tap-y ml-auto flex-none text-ink underline decoration-ink/40 underline-offset-[3px] hover:text-accent @3xl:hidden">
                    PDF {OUT}
                  </a>
                </p>
              </div>
              <span className="col-start-2 row-start-1 self-center text-[13px] font-semibold text-ink @3xl:col-start-auto @3xl:row-start-auto @3xl:self-start @3xl:text-[15px]">{filingLabel(f.type)}</span>
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="hidden text-right text-[15px] text-ink underline decoration-ink/40 underline-offset-[3px] hover:text-accent @3xl:block">
                PDF {OUT}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** The platform's name for the company when we cover it ("HAL", not "Hindustan Aeronautics Limited"). */
function displayName(f: FilingItem): string {
  return findSupplierByTicker(f.ticker)?.name ?? f.company.replace(/\s+Limited$/i, "");
}
