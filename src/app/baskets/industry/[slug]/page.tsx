import { notFound } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PublicBasketDetail } from "@/components/baskets/PublicBasketDetail";
import { stagingSessionUser } from "@/lib/staging-user";
import { getIndustryBasket } from "@/lib/baskets/industry";
import { compareProps } from "@/lib/baskets/page-props";
import { ensureFinancials } from "@/lib/financials/load";
import { ensureRiskStats, riskStatsLoading } from "@/lib/baskets/projection-risk-data";
import { ProjectionStatsPending } from "@/components/baskets/ProjectionStatsPending";
import { categoryWord } from "@/lib/sector-content/core";
import { NOT_FOUND_METADATA, metaDescription, shareMeta } from "@/lib/site";
import { JsonLd, breadcrumbLd, itemListLd, webPageLd } from "@/components/JsonLd";
import { companySlug } from "@/lib/sector-content/companies";
import { isoDay } from "@/lib/financials/rows";
import { dataAsOf } from "@/lib/sector-content/insights";

// A cached page, re-rendered at most every 15 minutes (it can go out before the day's price
// statistics are in, so it keeps the short clock): the stock
// list and figures are the database snapshot. "Signed in?" is read in the browser.
export const revalidate = 900;
// A first visit on a fresh server can wait up to 25 s for the price statistics (below).
export const maxDuration = 60;

// None is built ahead: a basket page reads its stocks' price history (500 for the Nifty 500), too
// slow for the build, which runs far from the database. Each renders on its first visit and is then
// served from the cache like the rest.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  await ensureFinancials();
  const { slug } = await params;
  const b = getIndustryBasket(slug);
  if (!b) return NOT_FOUND_METADATA;
  return {
    title: `${b.name} stock basket: past performance of ${b.stocks.length} listed stocks`,
    description: metaDescription(
      `${b.category === "index" ? `All ${b.stocks.length} ${b.name} stocks` : b.sideStocks.length ? `The ${b.stocks.length} core listed ${b.name} companies` : `All ${b.stocks.length} listed ${b.name} stocks`} as one basket: past performance against the Nifty 50${b.indices[0] ? ` and the ${b.indices[0].name}` : ""}, with each stock's return and contribution.`,
    ),
    alternates: { canonical: `/baskets/industry/${b.slug}` },
    ...shareMeta({ title: `${b.name} stock basket`, line: `${b.stocks.length} stocks, past performance against the Nifty 50.`, path: `/baskets/industry/${b.slug}`, image: `/sector/${b.slug}/opengraph-image` }),
  };
}

export default async function IndustryBasketPage({ params }: { params: Promise<{ slug: string }> }) {
  await ensureFinancials();
  // Cached for 15 minutes: waits for the day's price statistics rather than caching a copy on stand-ins.
  await ensureRiskStats({ waitMs: 25_000 });
  // Read now: the load can finish during the awaits below, after the stocks were built on stand-ins.
  const statsLoading = riskStatsLoading();
  const { slug } = await params;
  const b = getIndustryBasket(slug);
  if (!b) notFound();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-4xl lg:max-w-page flex-1 flex-col gap-4 px-5 pt-6 pb-14 sm:py-14">
        {statsLoading && <ProjectionStatsPending />}
        {/* Back to the theme or index the basket is built from (where "Open industry basket" opens it), and to the hub. */}
        <nav aria-label="Back" className="-my-1 flex flex-wrap items-center gap-x-5 text-sm text-ink-soft">
          <Link href={`/sector/${b.slug}`} className="inline-flex min-h-8 items-center text-balance underline underline-offset-4 hover:text-ink pointer-coarse:min-h-10">
            &larr; Back to {b.name} {b.category === "index" ? "index" : "theme"}
          </Link>
          <Link href="/baskets" className="inline-flex min-h-8 items-center underline underline-offset-4 hover:text-ink pointer-coarse:min-h-10">
            All baskets
          </Link>
        </nav>
        <PublicBasketDetail
          mode="industry"
          id={b.slug}
          name={b.category === "index" ? `${b.name} basket` : `${b.name} ${categoryWord(b.category)} basket`}
          description={b.category === "index"
              ? `All ${b.stocks.length} stocks in the ${b.name} today: ${b.tagline}. Past performance counts today's members held over the whole period, so it can beat the index itself, which swapped in these winners along the way.`
              : b.sideStocks.length
                ? `The ${b.stocks.length} core companies on the ${b.name} map (${b.sideStocks.length} that supply or serve it, or earn little from it, are left out): ${b.tagline}`
                : `All ${b.stocks.length} listed companies on the ${b.name} map: ${b.tagline}`}
          stocks={b.stocks}
          addPrices={{}}
          weighting="equal"
          isOwner={false}
          isPublic
          staging={stagingSessionUser()}
          universe={null}
          watchlist={[]}
          {...compareProps(b.slug)}
        />
        <JsonLd
          graph={[
            breadcrumbLd([
              ["Baskets", "/baskets"],
              [`${b.name} basket`, `/baskets/industry/${b.slug}`],
            ]),
            webPageLd({ path: `/baskets/industry/${b.slug}`, name: `${b.name} stock basket`, dateModified: isoDay(dataAsOf()) }),
            itemListLd(`Stocks in the ${b.name} basket`, b.stocks.map((s) => ({ name: `${s.name} (${s.ticker})`, path: `/company/${companySlug(s.ticker)}` }))),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
