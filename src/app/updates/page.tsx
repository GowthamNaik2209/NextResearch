import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FilingsFeed } from "@/components/FilingsFeed";
import { FlowsView } from "@/components/flows/FlowsView";
import { listSectors } from "@/lib/sector-content";
import { ensureFinancials } from "@/lib/financials/load";
import { shareMeta } from "@/lib/site";
import type { Tone } from "@/lib/news-tone";
import { IndustrySelect } from "./IndustrySelect";
import { ViewSwitch } from "./ViewSwitch";
import { NewsView } from "./NewsView";
import { TypeChips } from "./TypeChips";
import { TONES, parseFilingType, parseHideMoves, parseView, parseWatch } from "./controls";
import { PeriodSelect } from "./PeriodSelect";
import { parsePeriod } from "@/lib/flows/periods";
import { FaqSection } from "@/components/FaqSection";
import { JsonLd, webPageLd } from "@/components/JsonLd";
import { FLOWS_FAQ, faqJsonLd } from "@/lib/faq";

// The three views are three pages to search engines: news, corporate filings (?view=filings) and the
// FII / DII flows (?view=flows), each with its own title and canonical. Other filters (industry, tone,
// price-move stories, type, period) fold into their view's canonical.
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const view = parseView((await searchParams).view);
  if (view === "filings")
    return {
      title: "Corporate filings: results, orders and deals from covered companies",
      description:
        "The latest material NSE announcements from covered companies: results, order wins, acquisitions, dividends and buybacks, ratings and management changes.",
      alternates: { canonical: "/updates?view=filings" },
      ...shareMeta({ title: "Corporate filings", line: "Results, orders and deals, straight from NSE.", path: "/updates?view=filings" }),
    };
  if (view === "flows")
    return {
      title: "FII and DII flows today: cash, futures, sector flows and stake changes",
      description:
        "Where FIIs and DIIs are putting money in Indian stocks: daily cash flows, index-futures positioning, sector flows, stake changes and bulk and block deals.",
      alternates: { canonical: "/updates?view=flows" },
      ...shareMeta({ title: "FII and DII flows", line: "Where institutional money is moving.", path: "/updates?view=flows" }),
    };
  return {
    title: "Updates: industry, policy and company news",
    description: "The latest news across covered industries, policies and listed companies in India, by industry and tone, with corporate filings and FII and DII flows alongside.",
    alternates: { canonical: "/updates" },
    ...shareMeta({ title: "Industry and company news", line: "The latest across every covered industry, policy and company.", path: "/updates" }),
  };
}

const GROUP = { policy: "Policies", index: "Indices" } as const;

export default async function UpdatesPage({ searchParams }: { searchParams: Promise<{ sector?: string; view?: string; tone?: string; moves?: string; watch?: string; type?: string; period?: string }> }) {
  await ensureFinancials();
  const params = await searchParams;
  const sectors = listSectors().filter((s) => !s.muted);
  // Ignore an unknown ?sector= or ?tone= value rather than showing an empty page.
  const active = sectors.find((s) => s.slug === params.sector);
  const view = parseView(params.view);
  const type = parseFilingType(params.type);
  const tone = TONES.find((t) => t === params.tone) as Tone | undefined;
  const hideMoves = parseHideMoves(params.moves);
  const watch = parseWatch(params.watch);
  const period = parsePeriod(params.period);

  return (
    <>
      <SiteHeader />
      {/* The page width of the site's data pages. The heading keeps a reading width, with the industry picker
          beside it where there is room; the open view's tab is underlined. */}
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col gap-6 px-5 pt-8 pb-16 sm:pt-11 sm:pb-[4.5rem]">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div className="max-w-[45rem]">
            <h1 className="font-display text-4xl/[1.05] font-semibold tracking-tight text-ink sm:text-[3.25rem]/[1.05]">Updates</h1>
            <p className="mt-2.5 text-[17px] leading-normal text-ink-soft sm:text-[19px]">Headlines and filings on covered companies, plus FII and DII flows.</p>
          </div>
          <IndustrySelect
            options={sectors.map((s) => ({ slug: s.slug, name: s.name, group: s.category === "policy" || s.category === "index" ? GROUP[s.category] : "Industries" }))}
            active={active?.slug}
            view={view}
            period={period}
          />
        </div>
        <ViewSwitch view={view} sector={active?.slug} period={period} />
        {/* key: switching industry or view shows the loading state again instead of the previous one */}
        {view === "flows" ? (
          <>
            <PeriodSelect period={period} sector={active?.slug} />
            <FlowsView key={`flows-${active?.slug ?? "all"}-${period}`} period={period} sectorSlug={active?.slug} sectorName={active?.name} />
            <div className="max-w-3xl">
              <FaqSection faqs={FLOWS_FAQ} headingClassName="font-display text-2xl font-semibold text-ink" />
            </div>
          </>
        ) : view === "filings" ? (
          <FilingsFeed
            key={`filings-${active?.slug ?? "all"}-${type ?? "all"}`}
            sectorSlug={active?.slug}
            type={type}
            limit={30}
            showSector={!active}
            header={(counts) => <TypeChips counts={counts} active={type} sector={active?.slug} period={period} />}
          />
        ) : (
          // With one industry picked, every row would repeat its name, so the list leaves it out.
          <NewsView
            key={`news-${active?.slug ?? "all"}-${tone ?? "all"}-${hideMoves ? "hide" : "show"}-${watch ? "watch" : "pick"}`}
            sectorSlug={active?.slug}
            sectorName={active?.name}
            tone={tone}
            hideMoves={hideMoves}
            watch={watch}
            period={period}
          />
        )}
        <JsonLd
          graph={
            view === "flows"
              ? [webPageLd({ path: "/updates?view=flows", name: "FII and DII flows" }), faqJsonLd(FLOWS_FAQ)]
              : view === "filings"
                ? [webPageLd({ type: "CollectionPage", path: "/updates?view=filings", name: "Corporate filings from covered companies" })]
                : [webPageLd({ type: "CollectionPage", path: "/updates", name: "Industry, policy and company news" })]
          }
        />
      </main>
      <SiteFooter />
    </>
  );
}
