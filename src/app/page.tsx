import { Suspense } from "react";
import Link from "next/link";
import { listSectors } from "@/lib/sector-content";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ReadingList } from "@/components/research/ReadingList";
import { analysisProps } from "@/lib/analysis-props";
import { Opening } from "@/components/landing/Opening";
import { Hero } from "@/components/landing/Hero";
import { TrustStrip } from "@/components/landing/TrustStrip";
import { FeaturedNote } from "@/components/landing/FeaturedNote";
import { featuredNote } from "@/lib/landing/note";
import { listPosts, postLength } from "@/lib/blog/posts";
import { HowPeopleUseIt } from "@/components/landing/HowPeopleUseIt";
import { FaqSection } from "@/components/landing/FaqSection";
import { ensureFinancials } from "@/lib/financials/load";
import { MarketPulse } from "@/components/landing/MarketPulse";
import { getMarketFigures, getMarketStocks, marketTiles } from "@/lib/landing/market-data";
import { IndustrySheetLinks, IndustrySheetProvider } from "@/components/IndustrySheet";
import { sheetIndustries } from "@/lib/landing/sheet-industries";
import { DailyBlock, DailyCard } from "@/components/landing/DailyCard";
import { dailyEnabled } from "@/lib/daily/enabled";

export const metadata = { alternates: { canonical: "/" } };

// The same page for every visitor (deep links such as ?report= are read in the browser), served
// from the cache and rebuilt on the same clock as the cached company table (load.ts); the market
// block's figures come from caches the crons expire.
export const revalidate = 900;

// Landing page: a thin composition of section components (src/components/landing/). Its figures come
// from the sector content, the price store and the latest Daily edition; nothing on it is typed by hand.
export default async function HomePage() {
  await ensureFinancials();
  // Every live industry and policy (the indices are not counted).
  const themes = listSectors().filter((s) => !s.muted && (s.category ?? "sector") !== "index").length;
  const [post] = listPosts();
  const note = featuredNote(post, post ? postLength(post) : null);
  const daily = dailyEnabled();

  return (
    <>
      {/* First in the page, so the opening screen is up before anything else is painted. */}
      <Opening />
      <SiteHeader />
      {/* On phones an industry or policy tile or card opens the industry sheet instead of leaving the page. */}
      <IndustrySheetProvider items={sheetIndustries()}>
        <main className="flex-1">
          <Hero slug="datacenter" />
          <TrustStrip daily={daily} />

          {/* The market by industry: the tiles render now, the figures stream in (promises, read in the browser with use()). */}
          <MarketPulse tiles={marketTiles()} figures={getMarketFigures()} stocks={getMarketStocks()} />

          {note && <FeaturedNote note={note} />}

          {/* The Analysis block, the same one as /docs (Deep dive, Reports, the Charts pop-up). It keeps the old
              Themes section's #themes anchor, so shared links still land here. */}
          <section id="themes" aria-labelledby="analysis-heading" className="group/analysis scroll-mt-20">
            <div className="mx-auto flex max-w-page flex-col gap-5 px-5 pt-12 pb-12 sm:pt-[3.75rem] sm:pb-[3.75rem]">
              {/* Old shared links point at #sectors. */}
              <span id="sectors" aria-hidden className="block scroll-mt-20" />
              <div className="sr">
                <h2 id="analysis-heading" className="font-display text-[1.75rem] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[2.375rem]">
                  Analysis
                </h2>
                {/* The line follows the open tab: the IPOs tab is the only one with the Open/Closed switch (ReadingList's "IPO status" tablist). */}
                <p className="mt-1.5 max-w-2xl text-ink-soft group-has-[[aria-label='IPO_status']]/analysis:hidden">
                  Every covered industry and policy: its supply chain, a ten-slide report and its stocks&rsquo; charts.
                </p>
                <p className="mt-1.5 hidden max-w-2xl text-ink-soft group-has-[[aria-label='IPO_status']]/analysis:block">
                  IPOs taking bids, coming up and recently closed: a deep dive on each, from its offer document and public reporting.
                </p>
              </div>
              {/* A sideways row of each list (the full grid is the Analysis page, /docs). */}
              <IndustrySheetLinks>
                <ReadingList {...analysisProps()} slider />
              </IndustrySheetLinks>
              <Link href="/docs" className="tap-y self-start py-2 font-semibold text-ink underline underline-offset-4 hover:text-accent">
                See all industries, policies and IPOs
              </Link>
            </div>
          </section>

          {/* The Daily's lead is read from the latest edition; until it is in, the block shows its standing line. */}
          {daily && (
            <Suspense fallback={<DailyBlock latest={null} />}>
              <DailyCard />
            </Suspense>
          )}
          <HowPeopleUseIt themes={themes} />
          <FaqSection />
        </main>
      </IndustrySheetProvider>
      <SiteFooter />
    </>
  );
}
