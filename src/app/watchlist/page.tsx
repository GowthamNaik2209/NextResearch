import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { NewsFeed } from "@/components/NewsFeed";
import { FilingsFeed } from "@/components/FilingsFeed";
import { FeedToggle } from "./FeedToggle";
import { findSupplierByTicker, primarySector } from "@/lib/sector-content";
import { getQuote, type Quote } from "@/lib/live/yahoo";
import { basketStock, countedIndustries } from "@/lib/baskets/industry";
import { IndustryChips } from "@/components/baskets/IndustryChips";
import { ensureFinancials } from "@/lib/financials/load";
import { parseRupees } from "@/lib/financials/rows";
import { croreShort, fmtDay, NA, signedPct } from "@/lib/format";
import { croreFromLabel, fmtPrice, freshQuote, pctTone } from "@/components/stock/merge";
import { dataAsOf } from "@/lib/sector-content/insights";
import { WatchlistRow } from "./WatchlistRow";
import { WatchlistBacktest, WatchlistNewsGate } from "./WatchlistLive";
import { BriefToggle } from "./BriefToggle";
import { briefEnabled } from "@/lib/brief/prefs";
import { followedSectors } from "@/lib/follows";
import { FollowedChips, FollowedNewsGate } from "./WatchlistFollows";

export const metadata = { title: "Watchlist", robots: { index: false, follow: false } };

// Each news half scrolls in its own box: about four headlines tall on phones, six on desktop.
const NEWS_BOX = "max-h-[28rem] overflow-y-auto rounded-2xl lg:max-h-[38rem]";


// Live quotes for the saved stocks, at most 8 asked of Yahoo at once (a pool, not batches in
// series). Started without waiting: the cards render from the snapshot and each price streams in.
async function quotes(tickers: string[]): Promise<Map<string, Quote>> {
  const out = new Map<string, Quote>();
  const queue = [...tickers];
  await Promise.all(
    Array.from({ length: Math.min(8, queue.length) }, async () => {
      for (let t = queue.shift(); t; t = queue.shift()) {
        const q = await getQuote(t).catch(() => null);
        if (q) out.set(t, q);
      }
    }),
  );
  return out;
}

// What a card shows with a live quote (null: the snapshot). The snapshot version is the fallback
// while the quotes stream, so the page never waits on Yahoo before its first HTML.
type WithQuote = (q: Quote | null) => ReactNode;
async function Quoted({ live, ticker, render }: { live: Promise<Map<string, Quote>>; ticker: string; render: WithQuote }) {
  return render(freshQuote((await live).get(ticker)));
}
function Live({ live, ticker, render }: { live: Promise<Map<string, Quote>>; ticker: string; render: WithQuote }) {
  return (
    <Suspense fallback={render(null)}>
      <Quoted live={live} ticker={ticker} render={render} />
    </Suspense>
  );
}

export default async function WatchlistPage({ searchParams }: { searchParams: Promise<{ feed?: string }> }) {
  const [sp, user] = await Promise.all([searchParams, getCurrentUser(), ensureFinancials()]);
  const feed = sp.feed === "filings" ? "filings" : "news";
  if (!user) redirect(feed === "filings" ? "/login?next=%2Fwatchlist%3Ffeed%3Dfilings" : "/login?next=/watchlist");

  // On when it can't be read (a database blip), as it is for everyone who hasn't turned it off.
  // Follows: none shown when they can't be read (a database blip) - the stocks still render.
  const [rows, brief, follows] = await Promise.all([
    prisma.watchlist.findMany({
      where: { userId: user.id },
      // Identity only: the figures come from the company table installed by ensureFinancials()
      // (supplier.f), the same copy every other page shows.
      select: { id: true, priceAtAdd: true, addedAt: true, company: { select: { ticker: true, name: true } } },
      orderBy: { addedAt: "desc" },
    }),
    briefEnabled(user.id).catch(() => true),
    followedSectors(user.id).catch((e) => {
      console.error("watchlist follows read failed", e);
      return [];
    }),
  ]);
  const live = quotes(rows.map((r) => r.company.ticker));
  const watched = rows.map((r) => r.company.ticker);
  const basketable = rows.map((r) => r.company.ticker).filter((t) => basketStock(t));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 pt-6 pb-14 sm:py-14 lg:max-w-page">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-ink">Watchlist</h1>
            <p className="mt-1 text-sm text-ink-soft">
              Companies you&rsquo;ve saved with the heart, and industries you follow.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <BriefToggle initial={brief} />
            {basketable.length > 0 && (
              <WatchlistBacktest tickers={basketable} className="min-h-10 rounded-lg border border-btn px-4 text-sm font-semibold text-ink hover:bg-accent/10" />
            )}
          </div>
        </div>

        {follows.length > 0 && (
          <section aria-labelledby="following-heading">
            <h2 id="following-heading" className="font-display text-lg font-bold text-ink">
              Industries you follow
            </h2>
            <div className="mt-3">
              <FollowedChips follows={follows} />
            </div>
          </section>
        )}

        {rows.length === 0 ? (
          <div className="rounded-2xl border border-line bg-panel p-8 text-center">
            <p className="text-sm text-ink-soft">
              {follows.length > 0 ? "No companies saved yet." : "Nothing saved yet."} Open any{" "}
              <Link href="/#themes" className="text-accent hover:underline">
                industry
              </Link>
              {follows.length > 0
                ? " and tap the heart next to a listed company to keep it here."
                : " and tap Follow industry to see its news here, or the heart next to a listed company to keep the company."}
            </p>
          </div>
        ) : (
          // Side by side from desktop width; every card has the same three lines, so a row lines up.
          // grid-cols-1 (minmax(0, 1fr)) on phones too: an implicit column grew to a truncated line's full
          // width and pushed the cards off the screen.
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3">
            {rows.map((row) => {
              const ticker = row.company.ticker;
              const supplier = findSupplierByTicker(ticker);
              const stock = basketStock(ticker);
              const f = supplier?.f;
              // Home industry by the one rule every page uses (primarySector); the basket draft made
              // by "Save as a basket" labels the stock the same way.
              const homeSlug = primarySector(ticker);
              const home = stock?.industries.find((i) => i.slug === homeSlug) ?? stock?.industries[0] ?? null;
              // The live price once its quote is in, the snapshot's until then (the card's first HTML).
              const priceOf = (q: Quote | null) => q?.price ?? parseRupees(f?.price);
              // 0 = the live price at saving isn't known (yet - the API fills it just after saving): no move.
              const added = row.priceAtAdd.toNumber();
              const priceAtAdd = added > 0 ? added : null;
              const low = f?.range?.[0] ?? null;
              const high = f?.range?.[1] ?? null;
              const pe = f?.kpi?.[0] ?? null;
              // Same snapshot market cap as the company page and pop-up (company table).
              const cap = croreFromLabel(f?.mcap);
              const asOf = f?.asOf ?? dataAsOf();
              // Where today's price sits in its 52-week range, 0 (at the low) to 1 (at the high).
              const posOf = (current: number | null) => (current != null && low != null && high != null && high > low ? Math.min(1, Math.max(0, (current - low) / (high - low))) : null);
              const rowClass = "flex flex-col gap-2 rounded-xl border border-line bg-panel p-4" + (supplier ? " transition hover:border-accent" : "");
              const inner = (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-ink">{row.company.name}</div>
                      <div className="truncate text-xs text-ink-soft">
                        <span className="font-mono">{ticker}</span>
                        {/* A saved stock has no "picked from" industry (a basket uses that), so name its home
                            industry with the layer: "Artillery & armoured systems" alone read
                            as wrong for Bharat Forge saved from the EV explorer. */}
                        {home && (
                          <>
                            {" "}
                            · {stock!.layerIn[home.slug] ?? stock!.layer} ({home.name})
                          </>
                        )}
                      </div>
                    </div>
                    <Live
                      live={live}
                      ticker={ticker}
                      render={(q) => {
                        const current = priceOf(q);
                        const since = current != null && priceAtAdd != null ? ((current - priceAtAdd) / priceAtAdd) * 100 : null;
                        return (
                          <div className="flex-none text-right">
                            <div className="font-mono text-sm text-ink">
                              {fmtPrice(current)}
                              {q?.changePct != null && <span className={" text-xs " + pctTone(q.changePct, 1)}> {signedPct(q.changePct)}</span>}
                            </div>
                            {/* The price is the only live figure in the row; say so, and date the rest. */}
                            <div className="font-mono text-[11px] text-ink-soft">
                              {q ? <span className="text-pos">live</span> : `snapshot ${asOf}`}
                              {" · "}
                              {since != null ? (
                                <span className={pctTone(since, 1)}>{signedPct(since, 1)}</span>
                              ) : (
                                <span title="The live price when you saved this isn't known yet, so there is no move to show.">{NA}</span>
                              )}{" "}
                              since added
                            </div>
                          </div>
                        );
                      }}
                    />
                  </div>
                  {/* Same three lines on every card (chips; figures; when added), so cards line up
                      whatever the chip widths. */}
                  {/* Its industries, less the broad indices ("In N industries" counts businesses, not
                      index memberships); a company only in an index shows that index. */}
                  {stock ? <IndustryChips industries={countedIndustries(stock).length ? countedIndustries(stock) : stock.industries.slice(0, 1)} /> : null}
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-[11px] text-ink-soft">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      {cap != null && <span>M.cap {croreShort(cap)}</span>}
                      {pe != null && pe > 0 && <span>P/E {pe.toFixed(1)}x</span>}
                      <Live
                        live={live}
                        ticker={ticker}
                        render={(q) => {
                          const pos = posOf(priceOf(q));
                          return (
                            <>
                              {pos != null && (
                                <span className="flex items-center gap-1.5" title={`52-week range ₹${low!.toLocaleString("en-IN")} – ₹${high!.toLocaleString("en-IN")} (as of ${asOf})`}>
                                  52W
                                  <span aria-hidden className="relative h-1.5 w-16 rounded-full bg-line">
                                    <span className="absolute top-1/2 h-2.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-accent" style={{ left: `${pos * 100}%` }} />
                                  </span>
                                  <span className="sr-only">{Math.round(pos * 100)}% of the way from the 52-week low to the high</span>
                                </span>
                              )}
                              {(cap != null || pe != null || pos != null) && <span>as of {asOf}</span>}
                            </>
                          );
                        }}
                      />
                    </div>
                    <span className="text-[10px]">
                      added {fmtDay(row.addedAt)}
                      {priceAtAdd != null && ` at ${fmtPrice(priceAtAdd)}`}
                    </span>
                  </div>
                </>
              );
              return (
                <WatchlistRow key={row.id} ticker={ticker} name={row.company.name} opens={!!supplier} className={rowClass}>
                  {inner}
                </WatchlistRow>
              );
            })}
          </div>
        )}

        {/* The news in two halves, side by side from desktop width (stacked on phones, stocks first):
            the saved stocks' headlines and the followed industries'. Each list scrolls in its own box,
            so a long one doesn't push the other down. A half that's gone (every stock removed, every
            follow undone) leaves no gap: the columns are made per cell (grid-flow-col), so the other
            half takes the full width. */}
        {(rows.length > 0 || follows.length > 0) && (
          <div className="mt-4 grid grid-cols-1 gap-8 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none lg:gap-6">
            {rows.length > 0 && (
              <WatchlistNewsGate tickers={watched}>
                <section aria-labelledby="stock-news-heading">
                  {/* The toggle's negative margin keeps this row as tall as the heading beside it (the
                      followed-industries half), so both lists start level on desktop. Wraps on a narrow phone. */}
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <h2 id="stock-news-heading" className="min-w-0 font-display text-lg font-bold text-ink">
                      {feed === "filings" ? "Filings by your stocks" : "News on your stocks"}
                    </h2>
                    <FeedToggle feed={feed} />
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">
                    {feed === "filings" ? "Material announcements the companies you saved made to NSE." : "Headlines on the companies you saved."}
                  </p>
                  <div className="mt-3">
                    {feed === "filings" ? (
                      <FilingsFeed key="filings" tickers={watched} limit={20} showSector={false} listClassName={NEWS_BOX} />
                    ) : (
                      <NewsFeed key="news" tickers={watched} limit={20} showSector={false} listClassName={NEWS_BOX} />
                    )}
                  </div>
                </section>
              </WatchlistNewsGate>
            )}

            {follows.length > 0 ? (
              <FollowedNewsGate slugs={follows.map((f) => f.slug)}>
                <section aria-labelledby="industry-news-heading" className="min-w-0">
                  <h2 id="industry-news-heading" className="font-display text-lg font-bold text-ink">
                    News from industries you follow
                  </h2>
                  <p className="mt-1 text-xs text-ink-soft">
                    {rows.length > 0 ? "Leaves out the companies you saved, so no story shows twice." : "The latest from every industry you follow."}
                  </p>
                  <div className="mt-3">
                    {/* Tagged with the industry, so a mixed feed says where each headline comes from. */}
                    <NewsFeed
                      sectorSlugs={follows.map((f) => f.slug)}
                      excludeTickers={watched}
                      sectorOnPhones
                      limit={20}
                      listClassName={NEWS_BOX}
                      emptyText="No recent headlines from these industries right now — check back soon."
                    />
                  </div>
                </section>
              </FollowedNewsGate>
            ) : (
              // No follows yet: the half says how to fill it, instead of the page looking one-sided.
              <section aria-labelledby="industry-news-heading" className="min-w-0">
                <h2 id="industry-news-heading" className="font-display text-lg font-bold text-ink">
                  News from industries you follow
                </h2>
                <p className="mt-1 text-xs text-ink-soft">You don&rsquo;t follow any industry yet.</p>
                <div className="mt-3 rounded-2xl border border-line bg-panel px-5 py-6 text-sm text-ink-soft">
                  Open any{" "}
                  <Link href="/#themes" className="text-accent hover:underline">
                    industry
                  </Link>{" "}
                  and tap Follow industry: its headlines show here, beside your stocks&rsquo; news.
                </div>
              </section>
            )}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
