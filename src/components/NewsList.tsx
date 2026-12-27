import Link from "next/link";
import type { NewsItem } from "@/lib/sector-content/insights";
import { findSupplierByTicker } from "@/lib/sector-content";
import { StockLink } from "@/components/stock/StockLink";
import { NewsTime } from "@/components/stock/NewsTime";
import { ToneTag } from "@/components/ToneLight";
import { cleanSource } from "@/lib/live/news";
import { classifyTone } from "@/lib/news-tone";
import type { StakeMove } from "@/lib/flows/query";
import { stakeTag } from "@/components/flows/format";

/**
 * Headlines as a ruled list: when it was published, the company (and its industry), the headline with its
 * source and tag, then the tone. The row is laid out by the width of the list itself, not the screen's, so
 * it reads the same in a full-width page, a half-width column or a phone: three columns where there is
 * room, otherwise the time and tone on one line above the story.
 */
export function NewsList({
  items,
  showSector = true,
  stakes,
}: {
  items: NewsItem[];
  showSector?: boolean;
  /** Quarterly FII/DII moves, noted on each company's headlines. */
  stakes?: Map<string, StakeMove>;
}) {
  return (
    <div className="@container">
      <ul className="border-t-2 border-ink">
        {items.map((n) => {
          const { tone, reason } = classifyTone(n.headline);
          const stake = stakes && stakeTag(stakes.get(n.ticker));
          return (
            <li key={n.url + n.headline} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b border-line py-4 @2xl:grid-cols-[5.5rem_minmax(0,1fr)_12rem] @2xl:gap-x-6">
              <NewsTime className="num self-center text-[13px] text-ink-soft @2xl:self-start @2xl:pt-1 @2xl:text-sm" label={n.date} ts={n.ts} />
              <div className="col-span-2 row-start-2 min-w-0 @2xl:col-span-1 @2xl:row-start-auto">
                {/* The company opens its stock pop-up; the industry's name is the way to its page. Touch screens
                    space the lines out so each link's 36px tap area (tap-y) has room. */}
                <p className="text-[15px] leading-snug text-ink-soft">
                  {findSupplierByTicker(n.ticker) ? (
                    <StockLink ticker={n.ticker} className="tap-y font-semibold text-ink underline decoration-ink/40 underline-offset-[3px] hover:text-accent hover:decoration-accent">
                      {n.company}
                    </StockLink>
                  ) : (
                    <Link href={`/sector/${n.sectorSlug}`} className="tap-y font-semibold text-ink underline decoration-ink/40 underline-offset-[3px] hover:text-accent hover:decoration-accent">
                      {n.company}
                    </Link>
                  )}
                  {showSector && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <Link href={`/sector/${n.sectorSlug}`} className="tap-y hover:text-ink hover:underline">
                        {n.sectorName}
                      </Link>
                    </>
                  )}
                </p>
                <a
                  href={n.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap-y mt-1 block font-display text-lg/[1.25] font-medium text-ink hover:text-accent hover:underline pointer-coarse:mt-3 @2xl:text-xl/[1.25]"
                >
                  {n.headline}
                </a>
                <p className="mt-1 text-[13px] text-ink-soft pointer-coarse:mt-2.5 @2xl:text-sm">
                  {cleanSource(n.source)}
                  {reason && <> · {reason}</>}
                  {/* A narrow list has no room for the holdings note beside the tone, so it ends this line. */}
                  {stake && (
                    <span title={stake.title} className="num @2xl:hidden">
                      {" · "}
                      {stake.text}
                    </span>
                  )}
                </p>
              </div>
              <div className="col-start-2 row-start-1 self-center @2xl:col-start-auto @2xl:row-start-auto @2xl:flex @2xl:flex-col @2xl:gap-0.5 @2xl:self-start @2xl:pt-0.5">
                <ToneTag tone={tone} reason={reason} />
                {stake && (
                  <span title={stake.title} className="num hidden text-[13px] text-ink-soft @2xl:block">
                    {stake.text}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
