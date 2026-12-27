import type { SectorSupplier } from "@/lib/sector-content";
import type { StockApi } from "./types";
import { ExtLink } from "./SummaryView";
import { NewsTime } from "./NewsTime";
import { SectionHead } from "./parts";

export function NewsView({ ticker, name, supplier, api }: { ticker: string; name: string; supplier: SectorSupplier; api: StockApi | null }) {
  const items = api?.news ?? [];
  const tl = supplier.f?.tl;
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <SectionHead sub={items.length > 0 ? (api?.newsLive ? "Live headlines from Google News, refreshed every 15 minutes." : "The live feed is unavailable right now, so these are curated headlines.") : undefined}>Recent news</SectionHead>
        {items.length > 0 ? (
          <ul className="border-t-2 border-ink">
            {items.map((n) => (
              // The whole row is the link's tap area.
              <li key={n.url + n.headline} className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 border-b border-line py-3">
                <a href={n.url} target="_blank" rel="noopener noreferrer" className="min-w-0 text-[15px] font-medium leading-snug text-ink after:absolute after:inset-0 after:content-[''] hover:text-accent sm:text-base">
                  {n.headline}
                </a>
                <span className="text-[13px] text-ink-soft sm:text-sm">
                  {n.source} &middot; <NewsTime label={n.date} ts={n.ts} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="border-t-2 border-ink pt-3 text-[15px] text-ink-soft">No recent headlines for {name}. The links below have the latest coverage.</p>
        )}
      </section>
      <section className="flex flex-col gap-3">
        <SectionHead>More coverage</SectionHead>
        <ul className="flex flex-col gap-2.5 text-[15px]">
          <li>
            <ExtLink href={`https://news.google.com/search?q=${encodeURIComponent(name + " share")}&hl=en-IN&gl=IN&ceid=IN:en`}>Google News</ExtLink>
          </li>
          {tl && (
            <li>
              <ExtLink href={`https://trendlyne.com/latest-news/${tl[0]}/${encodeURIComponent(ticker)}/${tl[1]}/`}>Latest news and announcements on Trendlyne</ExtLink>
            </li>
          )}
          <li>
            <ExtLink href={`https://www.nseindia.com/get-quotes/equity?symbol=${encodeURIComponent(ticker)}`}>Exchange filings and announcements on NSE</ExtLink>
          </li>
        </ul>
      </section>
    </div>
  );
}
