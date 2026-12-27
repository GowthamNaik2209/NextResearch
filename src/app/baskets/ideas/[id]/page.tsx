import { notFound } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BasketDetail } from "@/components/baskets/BasketDetail";
import { getCurrentUser } from "@/lib/auth";
import { getIdea, ideaStockInfo } from "@/lib/baskets/ideas-data";
import { screensAwaitingFigures } from "@/lib/baskets/kpi-screens";
import { ideaCatalog } from "@/lib/baskets/ideas";
import { basketStock, dominantIndustry } from "@/lib/baskets/industry";
import { compareProps } from "@/lib/baskets/page-props";
import { ensureFinancials } from "@/lib/financials/load";
import { ensureRiskStats, riskStatsLoading } from "@/lib/baskets/projection-risk-data";
import { ProjectionStatsPending } from "@/components/baskets/ProjectionStatsPending";
import { sep } from "@/lib/format";
import { NOT_FOUND_METADATA, shareMeta } from "@/lib/site";
import { JsonLd, breadcrumbLd, itemListLd, webPageLd } from "@/components/JsonLd";
import { companySlug } from "@/lib/sector-content/companies";

// A rule-based basket (a "basket idea" in the code): today's list for one rule, as a basket anyone can chart and save as their own.
// The list moves with prices, so the page is rendered per request from the day's cached lists.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// The day's lists couldn't be read (being rebuilt after a deploy or a new trading day, or prices
// slow): "unavailable", which the page shows as "being updated", not as a missing page (404).
// null: no idea by that id.
const loadIdea = (id: string) =>
  getIdea(id).catch((e: unknown) => {
    console.error(`[ideas] idea ${id}: lists unavailable`, e);
    return "unavailable" as const;
  });

const dayOf = (iso: string) => sep(new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  await ensureFinancials();
  const { id } = await params;
  // An id that isn't a rule is a 404 straight away, without waiting on the day's lists.
  if (!ideaCatalog().some((i) => i.id === id)) return NOT_FOUND_METADATA;
  const got = await loadIdea(id);
  if (got === "unavailable") return { title: "Rule-based basket", robots: { index: false } };
  if (!got) {
    // A rule with no stocks today is still its page (the sitemap lists every rule): not a 404.
    const rule = ideaCatalog().find((i) => i.id === id);
    if (!rule) return NOT_FOUND_METADATA;
    return {
      title: `${rule.title}: a rule-based stock basket`,
      description: `${rule.blurb} Re-ranked daily on NextResearch.`,
      alternates: { canonical: `/baskets/ideas/${id}` },
      ...shareMeta({ title: rule.title, line: "A rule-based stock basket, re-ranked daily.", path: `/baskets/ideas/${id}` }),
    };
  }
  return {
    title: `${got.idea.title}: a rule-based stock basket`,
    description: `${got.idea.blurb} Re-ranked daily, with past performance against the Nifty 50 on NextResearch.`,
    alternates: { canonical: `/baskets/ideas/${id}` },
    ...shareMeta({ title: got.idea.title, line: "A rule-based stock basket, re-ranked daily.", path: `/baskets/ideas/${id}` }),
  };
}

export default async function IdeaPage({ params }: { params: Promise<{ id: string }> }) {
  await ensureFinancials();
  await ensureRiskStats();
  // Read now: the load can finish during the awaits below, after the stocks were built on stand-ins.
  const statsLoading = riskStatsLoading();
  const { id } = await params;
  if (!ideaCatalog().some((i) => i.id === id)) notFound();
  const [got, user] = await Promise.all([loadIdea(id), getCurrentUser()]);
  if (got === "unavailable") return <Updating />;
  if (!got) {
    const rule = ideaCatalog().find((i) => i.id === id);
    if (!rule) notFound();
    return <EmptyToday title={rule.title} blurb={rule.blurb} rule={rule.rule} awaiting={screensAwaitingFigures(ideaStockInfo())[id]} />;
  }
  const { idea, asOf } = got;
  const stocks = idea.stocks.map((s) => basketStock(s.ticker)).filter((s) => s !== null);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-4xl lg:max-w-page flex-1 flex-col gap-4 px-5 pt-6 pb-14 sm:py-14">
        {statsLoading && <ProjectionStatsPending />}
        <Link href="/baskets#ideas" className="-my-1 inline-flex min-h-8 items-center self-start text-sm text-ink-soft underline underline-offset-4 hover:text-ink pointer-coarse:min-h-10">
          &larr; Rule-based baskets
        </Link>
        <BasketDetail
          mode="idea"
          id={idea.id}
          name={idea.title}
          description={`${idea.rule} As of ${dayOf(asOf)}.`}
          stocks={stocks}
          addPrices={{}}
          weighting="equal"
          isOwner={false}
          isPublic
          signedIn={!!user}
          universe={null}
          watchlist={[]}
          initialRange={idea.range}
          joinAtListing={idea.joinAtListing}
          pickedOn={Object.fromEntries(idea.stocks.map((s) => [s.ticker, s.stat]))}
          {...compareProps(dominantIndustry(stocks.map((s) => s.ticker)))}
        />
        <JsonLd
          graph={[
            breadcrumbLd([
              ["Baskets", "/baskets"],
              [idea.title, `/baskets/ideas/${idea.id}`],
            ]),
            webPageLd({ path: `/baskets/ideas/${idea.id}`, name: `${idea.title}: a rule-based stock basket`, description: idea.rule, dateModified: asOf.slice(0, 10) }),
            itemListLd(`${idea.title}: today's stocks`, stocks.map((s) => ({ name: `${s.name} (${s.ticker})`, path: `/company/${companySlug(s.ticker)}` }))),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}

// A rule with no stocks today: its rule in full, and why the list is empty (its figures not yet
// added, or no covered company passing it today).
function EmptyToday({ title, blurb, rule, awaiting }: { title: string; blurb: string; rule: string; awaiting?: string }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3 px-5 pt-6 pb-14 sm:py-14">
        <Link href="/baskets#ideas" className="-my-1 inline-flex min-h-8 items-center self-start text-sm text-ink-soft underline underline-offset-4 hover:text-ink pointer-coarse:min-h-10">
          &larr; Rule-based baskets
        </Link>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
        <p className="max-w-xl text-base leading-relaxed text-ink-soft">{blurb}</p>
        <div className="flex max-w-xl flex-col gap-1 border-t border-b border-line border-t-ink py-3">
          <h2 className="eyebrow">The rule</h2>
          <p className="text-base leading-relaxed text-ink">{rule}</p>
        </div>
        <p className="max-w-xl text-base leading-relaxed text-ink-soft">
          {awaiting ?? "No covered company meets this rule today."} The list is re-ranked after each trading day.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}

function Updating() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3 px-5 pt-6 pb-14 sm:py-14">
        <Link href="/baskets#ideas" className="-my-1 inline-flex min-h-8 items-center self-start text-sm text-ink-soft underline underline-offset-4 hover:text-ink pointer-coarse:min-h-10">
          &larr; Rule-based baskets
        </Link>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Today&rsquo;s list is being updated</h1>
        <p className="max-w-xl text-base leading-relaxed text-ink-soft">The rule-based baskets are re-ranked from the latest closing prices. Reload in a minute to see this one.</p>
      </main>
      <SiteFooter />
    </>
  );
}
