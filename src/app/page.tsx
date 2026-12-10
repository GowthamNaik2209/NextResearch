import { listSectors } from "@/lib/sector-content";
import { buildIdeas, dataAsOfRange } from "@/lib/sector-content/insights";
import { buildHeroThemeRows, getPlatformStats } from "@/lib/sector-content/stats";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ReadingList } from "@/components/research/ReadingList";
import { analysisProps } from "@/lib/analysis-props";
import { IdeasSection } from "@/components/IdeasSection";
import { Hero } from "@/components/landing/Hero";
import { StatsStrip } from "@/components/landing/StatsStrip";
import { FeaturedThesis } from "@/components/landing/FeaturedThesis";
import { UpdatesSection } from "@/components/landing/UpdatesSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { CompanyFeatures } from "@/components/landing/CompanyFeatures";
import { FaqSection } from "@/components/landing/FaqSection";
import { ClosingCta } from "@/components/landing/ClosingCta";
import { stagingSessionUser } from "@/lib/staging-user";
import { ensureFinancials } from "@/lib/financials/load";
import { MarketPulse } from "@/components/landing/MarketPulse";
import { getMarketFigures, getMarketStocks, marketTiles } from "@/lib/landing/market-data";
import { IndustrySheetLinks, IndustrySheetProvider } from "@/components/IndustrySheet";
import { sheetIndustries } from "@/lib/landing/sheet-industries";
import { PhoneDailyCard } from "@/components/landing/PhoneDailyCard";
import { dailyEnabled } from "@/lib/daily/enabled";
import Link from "next/link";

export const metadata = { alternates: { canonical: "/" } };

// The same page for every visitor (deep links such as ?report= are read in the browser), served
// from the cache and rebuilt on the same clock as the cached company table (load.ts); the market
// block's figures come from caches the crons expire.
export const revalidate = 900;

// Landing page: a thin composition of section components (src/components/landing/). All the
// numbers on it come from the sector content via src/lib/sector-content/{stats,insights}.ts.
export default async function HomePage() {
  await ensureFinancials();
  const sectors = listSectors();
  // The sector previewed in the hero and featured below: Data Center if it has a thesis,
  // otherwise the first live sector that does.
  const featured = sectors.find((s) => s.slug === "datacenter" && s.thesisSummary?.length) ?? sectors.find((s) => s.thesisSummary?.length && !s.muted);

  return (
    <>
      <SiteHeader />
      {/* Phones (below md) get a shorter home: the hero's question and search, the market by industry
          (its tiles open the industry sheet), the stock screens, the Daily, How it works and the FAQ.
          The rest stays in the HTML for wider screens and is reached from the tab bar on phones. */}
      <IndustrySheetProvider items={sheetIndustries()}>
      <main className="flex-1">
        <section className="border-b border-line">
          <Hero featured={featured} themeRows={buildHeroThemeRows(featured?.slug)} />
          <div className="max-md:hidden">
            <StatsStrip stats={getPlatformStats()} />
          </div>
        </section>

        {/* The market by industry: the tiles render now, the figures stream in (promises, read in the browser with use()). */}
        <MarketPulse tiles={marketTiles()} figures={getMarketFigures()} stocks={getMarketStocks()} />

        {featured && (
          <div className="max-md:hidden">
            <FeaturedThesis sector={featured} />
          </div>
        )}

        {/* The Analysis block, the same one as /docs (Deep dive, Reports, the Charts pop-up). It keeps the old
            Themes section's #themes anchor, so the hero's buttons and shared links still land here. */}
        <section id="themes" aria-labelledby="analysis-heading" className="mx-auto flex max-w-page scroll-mt-20 flex-col gap-6 px-5 pb-20">
          {/* Old shared links point at #sectors. */}
          <span id="sectors" aria-hidden className="block scroll-mt-20" />
          <div>
            <h2 id="analysis-heading" className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Analysis
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
              Every covered industry and policy: its supply chain, a ten-slide report and its stocks&rsquo; charts.
            </p>
          </div>
          {/* A sideways row of each list (the full grid is the Themes page, /docs); on phones an industry
              or policy card opens the industry sheet. */}
          <IndustrySheetLinks>
            <ReadingList {...analysisProps()} slider />
          </IndustrySheetLinks>
          <Link
            href="/docs"
            className="tap-target self-start rounded-full border border-btn px-4 py-2 text-sm font-semibold text-ink hover:bg-accent/10"
          >
            See all industries, policies &amp; IPOs &rarr;
          </Link>
        </section>

        <section className="mx-auto max-w-page px-5 pb-20">
          <IdeasSection ideas={buildIdeas()} asOf={dataAsOfRange()} />
        </section>

        {dailyEnabled() && <PhoneDailyCard />}
        <div className="max-md:hidden">
          <UpdatesSection />
        </div>
        <HowItWorks />
        <div className="max-md:hidden">
          <CompanyFeatures />
        </div>
        <FaqSection />
        <ClosingCta staging={stagingSessionUser()} />
      </main>
      </IndustrySheetProvider>
      <SiteFooter />
    </>
  );
}
