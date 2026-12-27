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
import { basketStock, countedIndustries } from "@/lib/baskets/industry";
import { IndustryChips } from "@/components/baskets/IndustryChips";
import { ensureFinancials } from "@/lib/financials/load";
import { croreShort, fmtDay, NA, signedPct } from "@/lib/format";
import { croreFromLabel, fmtPrice, rangePlace, pctTone } from "@/components/stock/merge";
import { istIsoDate } from "@/lib/ist";
import { changePct } from "@/lib/math";
import { dataAsOf } from "@/lib/sector-content/insights";
import { WatchlistRow } from "./WatchlistRow";
import { WatchlistBacktest, WatchlistNewsGate } from "./WatchlistLive";
import { BriefToggle } from "./BriefToggle";
import { briefEnabled } from "@/lib/brief/prefs";
import { followedSectors } from "@/lib/follows";
import { FollowedChips, FollowedNewsGate } from "./WatchlistFollows";

export const metadata = { title: "Watchlist", robots: { index: false, follow: false } };

// Each news half scrolls in its own box: about four headlines tall on phones, six on desktop.
const NEWS_BOX = "max-h-[28rem] overflow-y-auto lg:max-h-[38rem]";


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
  const watched = rows.map((r) => r.company.ticker);
  const basketable = rows.map((r) => r.company.ticker).filter((t) => basketStock(t));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 pt-6 pb-14 sm:py-14 lg:max-w-page">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Watchlist</h1>
            <p className="mt-1.5 text-base text-ink-soft">
              Companies you&rsquo;ve saved with the heart, and industries you follow.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <BriefToggle initial={brief} />
            {basketable.length > 0 && (
              <WatchlistBacktest tickers={basketable} className="btn" />
            )}
          </div>
        </div>

        {follows.length > 0 && (
          <section aria-labelledby="following-heading">
            <h2 id="following-heading" className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              Industries you follow
            </h2>
            <div className="mt-3">
              <FollowedChips follows={follows} />
            </div>
          </section>
        )}

        {rows.length === 0 ? (
          <div className="border border-line border-t-ink p-8 text-center">
            <p className="text-sm text-ink-soft">
              {follows.length > 0 ? "No companies saved yet." : "Nothing saved yet."} Open any{" "}
              <Link href="/#themes" className="text-ink underline underline-offset-4 hover:text-accent">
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
              // The row's price figures are the price store's, to its last close: the price, its 1-day
              // move and the 52-week marker, the same figures as the company page and the pop-up's
              // Summary. Live prices are for the pop-up's price tag (the card opens it). Before the
              // first stored figures there is no close: the row says it is updating.
              const close = typeof f?.close === "number" && f.close > 0 ? f.close : null;
              const closeDay = close != null ? (f?.closeDay ?? null) : null;
              const day1 = close != null ? (f?.priceRet?.["1D"] ?? null) : null;
              // 0 = the price at saving isn't known (yet - the API fills it just after saving): no move.
              const added = row.priceAtAdd.toNumber();
              const priceAtAdd = added > 0 ? added : null;
              const since = changePct(priceAtAdd, close);
              const low = f?.range?.[0] ?? null;
              const high = f?.range?.[1] ?? null;
              const pe = f?.kpi?.[0] ?? null;
              // Same snapshot market cap as the company page and pop-up (company table).
              const cap = croreFromLabel(f?.mcap);
              const asOf = f?.asOf ?? dataAsOf();
              // Where the last close sits in its 52-week range, 0 (at the low) to 1 (at the high); both run to the same day.
              const pos = rangePlace(close, low, high)?.pos ?? null;
              const rowClass = "flex flex-col gap-2 border border-line border-t-ink bg-bg p-4" + (supplier ? " transition hover:bg-panel" : "");
              const inner = (
                <>
                  {/* Phones: the name and ticker get the full width, the price sits under them; side by side from sm. */}
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <div className="min-w-0">
                      <div className="truncate text-[15px] font-semibold text-ink">{row.company.name}</div>
                      <div className="truncate text-[13px]/[18px] text-ink-soft">
                        <span className="num">{ticker}</span>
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
                    <div className="flex-none sm:text-right">
                      <div className="num text-sm text-ink">
                        {close != null ? fmtPrice(close) : NA}
                        {day1 != null && <span className={" text-[13px]/[18px] " + pctTone(day1, 1)}> {signedPct(day1)}</span>}
                      </div>
                      {/* The price is the last stored close, dated; the move since added is measured from it. */}
                      <div className="num text-[13px] text-ink-soft">
                        {closeDay ? `close ${fmtDay(closeDay, { short: true })}` : "close updating"}
                        {" · "}
                        {since != null ? (
                          <span className={pctTone(since, 1)}>{signedPct(since, 1)}</span>
                        ) : (
                          <span title={close == null ? "The last close is being updated." : "The price when you saved this isn't known yet, so there is no move to show."}>{NA}</span>
                        )}{" "}
                        since added
                      </div>
                    </div>
                  </div>
                  {/* Same three lines on every card (chips; figures; when added), so cards line up
                      whatever the chip widths. */}
                  {/* Its industries, less the broad indices ("In N industries" counts businesses, not
                      index memberships); a company only in an index shows that index. */}
                  {stock ? <IndustryChips industries={countedIndustries(stock).length ? countedIndustries(stock) : stock.industries.slice(0, 1)} /> : null}
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 num text-[13px] text-ink-soft">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      {cap != null && <span>M.cap {croreShort(cap)}</span>}
                      {pe != null && pe > 0 && <span>P/E {pe.toFixed(1)}x</span>}
                      {pos != null && (
                        <span className="flex items-center gap-1.5" title={`52-week range ₹${low!.toLocaleString("en-IN")} to ₹${high!.toLocaleString("en-IN")}, last close ₹${close!.toLocaleString("en-IN")}${closeDay ? ` (${fmtDay(closeDay)})` : ""}`}>
                          52W
                          <span aria-hidden className="relative h-1 w-16 bg-line">
                            <span className="absolute top-1/2 h-2.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-chart" style={{ left: `${pos * 100}%` }} />
                          </span>
                          <span className="sr-only">{Math.round(pos * 100)}% of the way from the 52-week low to the high</span>
                        </span>
                      )}
                      {(cap != null || pe != null) && <span>as of {asOf}</span>}
                    </div>
                    <span className="text-[13px]">
                      added {fmtDay(istIsoDate(row.addedAt.getTime()))}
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
                    <h2 id="stock-news-heading" className="min-w-0 font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                      {feed === "filings" ? "Filings by your stocks" : "News on your stocks"}
                    </h2>
                    <FeedToggle feed={feed} />
                  </div>
                  <p className="mt-1 text-[13px]/[18px] text-ink-soft">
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
                  <h2 id="industry-news-heading" className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                    News from industries you follow
                  </h2>
                  <p className="mt-1 text-[13px]/[18px] text-ink-soft">
                    {rows.length > 0 ? "Leaves out the companies you saved, so no story shows twice." : "The latest from every industry you follow."}
                  </p>
                  <div className="mt-3">
                    {/* Tagged with the industry, so a mixed feed says where each headline comes from. */}
                    <NewsFeed
                      sectorSlugs={follows.map((f) => f.slug)}
                      excludeTickers={watched}
                      limit={20}
                      listClassName={NEWS_BOX}
                      emptyText="No recent headlines from these industries right now. Check back soon."
                    />
                  </div>
                </section>
              </FollowedNewsGate>
            ) : (
              // No follows yet: the half says how to fill it, instead of the page looking one-sided.
              <section aria-labelledby="industry-news-heading" className="min-w-0">
                <h2 id="industry-news-heading" className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                  News from industries you follow
                </h2>
                <p className="mt-1 text-[13px]/[18px] text-ink-soft">You don&rsquo;t follow any industry yet.</p>
                <div className="mt-3 border border-line border-t-ink px-5 py-6 text-sm text-ink-soft">
                  Open any{" "}
                  <Link href="/#themes" className="text-ink underline underline-offset-4 hover:text-accent">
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
