import { Suspense, type ReactNode } from "react";
import { NewsList } from "@/components/NewsList";
import { getLatestNews, getNewsForSectors, getNewsForTickers } from "@/lib/live/news";
import { classifyTone, type Tone } from "@/lib/news-tone";
import { getStakeMoves } from "@/lib/flows/query";
import { presentableNews } from "@/lib/news-display";
import { isListedTicker } from "@/lib/news-listed";

type Props = {
  /** Limit the feed to one sector. */
  sectorSlug?: string;
  /** Or show news for specific tickers (e.g. a watchlist) instead of the platform feed. */
  tickers?: string[];
  /** Or news across several followed industries (/watchlist), leaving out `excludeTickers`. */
  sectorSlugs?: string[];
  excludeTickers?: string[];
  /** The empty-feed line, when the default ("check back soon") doesn't fit. */
  emptyText?: string;
  /** @deprecated Has no effect: the industry shows beside the company at every width. */
  sectorOnPhones?: boolean;
  limit: number;
  showSector?: boolean;
  /** Note the company's quarterly FII/DII stake move beside its headlines when it is notable. */
  stakeTags?: boolean;
  /** Classes for the box around the headlines (e.g. a max height + overflow-y-auto, so the list
   * scrolls in place); the source line stays under the box. */
  listClassName?: string;
  /** Show only headlines of this tone. */
  tone?: Tone;
  /** Above the list once headlines have loaded: gets each tone's count (the tone filter). */
  header?: (counts: Record<Tone, number>) => ReactNode;
};

/**
 * Latest headlines (live from Google News, curated fallback). Wrapped in <Suspense> with a
 * skeleton so the page shell renders immediately while headlines load - use <NewsFeed> as is.
 */
export function NewsFeed(props: Props) {
  return (
    <Suspense fallback={<NewsSkeleton rows={Math.min(props.limit, 5)} withHeader={!!props.header} className={props.listClassName} />}>
      <NewsFeedContent {...props} />
    </Suspense>
  );
}

/** A few spare headlines, so dropping grey-market and stale IPO stories still fills the list. */
export const NEWS_SPARE = 6;

/** The line under a list of headlines: where they come from. */
export function NewsSourceLine({ live }: { live: boolean }) {
  return <p className="mt-3 text-[13px] text-ink-soft">{live ? "Live headlines via Google News, refreshed every 15 minutes." : "The live feed is unavailable right now. These are curated headlines."}</p>;
}

async function NewsFeedContent({ sectorSlug, tickers, sectorSlugs, excludeTickers, emptyText, limit, showSector = true, stakeTags = false, listClassName, tone, header }: Props) {
  const fetched = tickers
    ? await getNewsForTickers(tickers, limit + NEWS_SPARE)
    : sectorSlugs
      ? await getNewsForSectors(sectorSlugs, limit + NEWS_SPARE, excludeTickers)
      : await getLatestNews({ sectorSlug, limit: limit + NEWS_SPARE });
  const live = fetched.live;
  const all = presentableNews(fetched.items, isListedTicker).slice(0, limit);
  const tones = all.map((n) => classifyTone(n.headline).tone);
  const counts: Record<Tone, number> = { pos: 0, neg: 0, neu: 0 };
  for (const t of tones) counts[t]++;
  const items = tone ? all.filter((_, i) => tones[i] === tone) : all;
  const stakes = stakeTags && items.length ? await getStakeMoves([...new Set(items.map((n) => n.ticker))]) : undefined;
  return (
    <div className="flex flex-col gap-4">
      {header?.(counts)}
      {items.length === 0 ? (
        <p className="border-y border-line py-6 text-[15px] text-ink-soft">
          {all.length > 0 ? "No headlines of this kind in the latest news. Pick All to see every headline." : (emptyText ?? "No recent headlines right now. Check back soon.")}
        </p>
      ) : (
        <div>
          <div className={listClassName}>
            <NewsList items={items} showSector={showSector} stakes={stakes} />
          </div>
          <NewsSourceLine live={live} />
        </div>
      )}
    </div>
  );
}

/** Ruled rows of grey bars standing in for headlines while they load. */
export function NewsSkeleton({ rows, withHeader, className }: { rows: number; withHeader: boolean; className?: string }) {
  // The header row (the tone filter) keeps its place while loading, so the list doesn't jump down.
  return (
    <div className="flex flex-col gap-4">
      {withHeader && <div aria-hidden="true" className="h-9 w-72 max-w-full animate-pulse bg-panel" />}
      <div aria-busy="true" aria-label="Loading headlines" className={"border-t-2 border-ink " + (className ?? "")}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="animate-pulse space-y-2.5 border-b border-line py-4">
            <div className="h-3 w-1/3 bg-panel-2" />
            <div className="h-5 w-4/5 bg-panel-2" />
            <div className="h-3 w-1/5 bg-panel-2" />
          </div>
        ))}
      </div>
    </div>
  );
}
