import { Suspense, cache } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { InfoTip } from "@/components/InfoTip";
import { BasketIdeas } from "@/components/baskets/BasketIdeas";
import { BasketsJump } from "@/components/baskets/BasketsJump";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { basketStock, listIndustryBaskets } from "@/lib/baskets/industry";
import { BasketsPanel, BasketsSummary, IndustryBaskets, type IndustryRow, type SavedRow } from "@/components/baskets/BasketsTable";
import { industrySeriesKey } from "@/components/baskets/series";
import { toSaved } from "@/lib/baskets/store";
import { industryFigures } from "@/lib/baskets/industry-figures";
import { readBasketReturnsCached } from "@/lib/baskets/basket-returns";
import { ensureFinancials } from "@/lib/financials/load";
import { ensureRiskStats, riskStatsLoading } from "@/lib/baskets/projection-risk-data";
import { ProjectionStatsPending } from "@/components/baskets/ProjectionStatsPending";
import { basketCases } from "@/lib/baskets/projection-data";
import { midSentence, shareMeta } from "@/lib/site";
import type { BasketFigures } from "@/lib/baskets/stats";
import { FaqSection } from "@/components/FaqSection";
import { JsonLd, breadcrumbLd, itemListLd, webPageLd } from "@/components/JsonLd";
import { ideaCatalog } from "@/lib/baskets/ideas";
import { basketsFaq, faqJsonLd } from "@/lib/faq";

export const metadata = {
  title: "Stock baskets: build your own from any mix of Indian industries",
  description:
    "Create a stock basket from any mix of the industries NextResearch maps, from EVs and railways to defence, pharma, hospitals and capital markets, or start from a rule-based basket re-ranked daily: biggest gainers, highest ROCE, scarce suppliers, companies in 3+ industries, recent listings, consistent compounders, growth at a reasonable price, turnarounds and widening margins. Each one shows its past performance against the Nifty 50 and is shareable by link.",
  alternates: { canonical: "/baskets" },
  ...shareMeta({ title: "Stock baskets", line: "Mix any Indian industries, with past performance against the Nifty 50.", path: "/baskets" }),
};

// The industry table and the summary strip above it read the same figures: worked out once per request.
const figures = cache(industryFigures);

export default async function BasketsPage() {
  await ensureFinancials();
  await ensureRiskStats();
  // Read now: the load can finish during the awaits below, after the stocks were built on stand-ins.
  const statsLoading = riskStatsLoading();
  const user = await getCurrentUser();
  // A failed read of the signed-in user's own rows must not take the page down: the basket ideas
  // below don't need the database. The error is logged (Vercel runtime logs, "[baskets]").
  let mineFailed = false;
  const mine = user
    ? await prisma.basket
        .findMany({ where: { userId: user.id }, include: { items: { orderBy: { addedAt: "asc" } } }, orderBy: { createdAt: "desc" } })
        .catch((e: unknown) => {
          console.error("[baskets] loading the user's baskets failed", e);
          mineFailed = true;
          return [];
        })
    : [];

  // Plain rows for the tables (figures load in the browser). Tickers the content no longer lists
  // are left out, as on the basket page, so both read the same backtest.
  // The weighting and weights read as the basket page reads them (toSaved), so a row and its page
  // backtest the same basket.
  const mineRows: SavedRow[] = mine.map((row) => {
    const b = toSaved(row, user?.id ?? null);
    const stocks = b.items.map((i) => basketStock(i.ticker)).filter((s) => s !== null);
    return {
      kind: "saved",
      id: b.id,
      name: b.name,
      isPublic: b.isPublic,
      weighting: b.weighting,
      weights: b.weighting === "custom" ? b.weights : null,
      tickers: stocks.map((s) => s.ticker),
      names: stocks.map((s) => s.name),
      // Next year's Bear, Base and Bull at the basket's own weighting (docs/PROJECTIONS.md).
      proj: stocks.length ? basketCases(stocks, b.weighting, b.weighting === "custom" ? b.weights : null)["1"] : null,
    };
  });
  const mineCount = user && !mineFailed ? mine.length : null;
  const createHref = user ? "/baskets/new" : "/login?next=/baskets/new";
  const ideas = ideaCatalog();
  const faqs = basketsFaq(ideas.filter((i) => !i.id.startsWith("top-")).map((i) => midSentence(i.title)).concat("the biggest gainers over 6 months to 5 years"));
  const industryRows: IndustryRow[] = listIndustryBaskets().map((b) => ({ kind: "industry", slug: b.slug, name: b.name, category: b.category, count: b.stocks.length, proj: b.stocks.length ? basketCases(b.stocks, "equal")["1"] : null }));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-5 pt-6 pb-14 sm:py-14 lg:max-w-page">
        {statsLoading && <ProjectionStatsPending />}
        {/* The section switch and Create basket sit in the free space right of the intro on wide screens and drop below it otherwise. */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
          <div className="min-w-0 lg:flex-1">
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Baskets</h1>
          </div>
          <div className="lg:mt-1 lg:flex-none">
            <BasketsJump createHref={createHref} />
          </div>
        </div>

        {/* Order: ready-made ideas first, then your own (create + saved), then the industry and policy baskets. */}
        <section aria-labelledby="ideas-h" id="ideas" className="flex scroll-mt-24 flex-col gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 id="ideas-h" tabIndex={-1} className="outline-none font-display text-lg font-bold text-ink sm:text-xl">
                Rule-based baskets
              </h2>
              <InfoTip label="About rule-based baskets">
                Each list is picked by a fixed rule (past return, company figures, industry maps) and re-ranked daily; tap a card&rsquo;s i for its rule. Where a card shows a return, it is how
                today&rsquo;s picks did over the period shown. They are picked with today&rsquo;s figures, so it is not what following the rule over that period would have earned. Returns
                shown are past performance, not a recommendation or forecast.
              </InfoTip>
            </div>
            <p className="mt-0.5 text-xs text-ink-soft sm:text-sm">Lists picked by a fixed rule, re-ranked daily. Open one to see its past performance, or copy it to your baskets.</p>
          </div>
          <BasketIdeas />
        </section>

        {/* One summary for the two tables below (yours, then industry & policy). The Nifty's figure
            streams in from the server; the strip shows at its final size meanwhile. */}
        <div className="mt-4">
          <Suspense fallback={<BasketsSummary mineCount={mineCount} />}>
            <Summary mineCount={mineCount} />
          </Suspense>
        </div>

        <section aria-labelledby="mine-h" id="mine" className="mt-2 flex scroll-mt-24 flex-col gap-2">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 id="mine-h" tabIndex={-1} className="outline-none font-display text-lg font-bold text-ink sm:text-xl">
                Your baskets
              </h2>
              <p className="mt-0.5 text-xs text-ink-soft sm:text-sm">Pick industries and stocks, choose a weighting, and save it to follow.</p>
            </div>
            {/* The primary Create basket is in the switch at the top; this copy is the quieter one. */}
            <Link href={createHref} className="inline-flex min-h-11 flex-none items-center rounded-md border border-btn px-4 text-sm font-semibold text-accent hover:bg-accent hover:text-bg sm:min-h-10 pointer-coarse:min-h-11">
              Create basket
            </Link>
          </div>
          <BasketsPanel title="Saved" rows={mineRows}>
            {!user ? (
              <>
                <Link href="/login?next=/baskets" className="font-semibold text-accent hover:underline">
                  Sign in
                </Link>{" "}
                to create your own baskets, build them from your watchlist and share them by link. The rule-based baskets above are open to everyone.
              </>
            ) : mineFailed ? (
              <>Your saved baskets couldn&rsquo;t load right now. Reload in a moment; the rule-based baskets above still work.</>
            ) : (
              <>No baskets yet. Tap &ldquo;Create basket&rdquo; to build one from any mix of industries, or copy one of the rule-based baskets above.</>
            )}
          </BasketsPanel>
        </section>

        <section aria-labelledby="industry-h" id="industry" className="mt-4 flex scroll-mt-24 flex-col gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 id="industry-h" tabIndex={-1} className="outline-none font-display text-lg font-bold text-ink sm:text-xl">
                Industry &amp; policy baskets
              </h2>
              <InfoTip label="What the columns mean">
                <b>Period</b>: the menu above the heatmap picks the span (1D to 3Y) for the heatmap and the return, drawdown and vs Nifty columns; 1Y by default. <b>Return</b>: bought at the start of the period and not rebalanced. <b>Drawdown</b>: the deepest fall from a high in that period (a column from tablet width up).{" "}
                <b>vs Nifty</b>: the basket&rsquo;s return minus the Nifty 50&rsquo;s, in percentage points.{" "}
                <b>Bear · Base · Bull</b>: the basket&rsquo;s projected return over the next year in each case (a model projection, not a forecast; columns from tablet width, and in the Sort menu on phones).{" "}
                Tap a column heading to sort (again to reverse), or use the Sort menu on a phone.
              </InfoTip>
            </div>
            <p className="mt-0.5 text-xs text-ink-soft sm:text-sm">Every listed stock on each industry or policy map, at equal weight.</p>
          </div>
          {/* The figures are worked out on the server and stream in; until then the rows show loading. */}
          <Suspense fallback={<IndustryBaskets rows={industryRows} deferred />}>
            <IndustryTable rows={industryRows} />
          </Suspense>
        </section>
        <FaqSection faqs={faqs} headingClassName="mt-4 font-display text-lg font-bold text-ink sm:text-xl" />
        <JsonLd
          graph={[
            breadcrumbLd([["Baskets", "/baskets"]]),
            webPageLd({ type: "CollectionPage", path: "/baskets", name: "Stock baskets", description: metadata.description }),
            itemListLd("Rule-based stock baskets", ideas.map((i) => ({ name: i.title, path: `/baskets/ideas/${i.id}` }))),
            itemListLd("Industry and policy stock baskets", industryRows.map((r) => ({ name: `${r.name} basket`, path: `/baskets/industry/${r.slug}` }))),
            faqJsonLd(faqs),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}

async function IndustryTable({ rows }: { rows: IndustryRow[] }) {
  // Every period from the stored table (the figures the landing page and the morning brief read, so
  // an industry's return is the same everywhere); the page's own backtests only where it has none.
  const [{ figs, benchRet }, stored] = await Promise.all([figures(), readBasketReturnsCached()]);
  const bySeriesKey = (bySlug: Record<string, BasketFigures>) => Object.fromEntries(Object.entries(bySlug).map(([slug, f]) => [industrySeriesKey(slug), f]));
  const seed = {
    figs: bySeriesKey({ ...figs, ...(stored["1Y"] ?? {}) }),
    benchRet,
    byPeriod: Object.fromEntries(Object.entries(stored).map(([p, bySlug]) => [p, bySeriesKey(bySlug)])),
  };
  return <IndustryBaskets rows={rows} seed={seed} />;
}

async function Summary({ mineCount }: { mineCount: number | null }) {
  const { benchRet } = await figures();
  return <BasketsSummary mineCount={mineCount} benchRet={benchRet} />;
}
