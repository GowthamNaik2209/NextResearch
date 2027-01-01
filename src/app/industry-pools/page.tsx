import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd, breadcrumbLd, itemListLd, webPageLd } from "@/components/JsonLd";
import { PoolsFinder } from "@/components/protables/IndustryFinder";
import { ensureFinancials } from "@/lib/financials/load";
import { poolGroups } from "@/lib/protables/finder";
import { poolsHref } from "@/lib/protables/finder-search";
import { shareMeta } from "@/lib/site";

// Industry pools' own page: pick an industry, policy or index, and its pools open over that industry's page
// (charts/IndustryFullView.tsx). Rebuilt when the figures change; this clock is only the backstop.
export const revalidate = 43200;

const PATH = "/industry-pools";

export const metadata = {
  title: "Industry pools: where an industry's revenue and profit sit",
  description: "Pick an Indian industry, policy or index and see how its revenue, profit and market value split across each step of the supply chain and the listed companies in it.",
  alternates: { canonical: PATH },
  ...shareMeta({ title: "Industry pools", line: "Where an industry's revenue and profit sit.", path: PATH }),
};

export default async function IndustryPoolsPage() {
  await ensureFinancials();
  const groups = poolGroups();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col gap-10 px-5 pt-8 pb-14 sm:pt-11 sm:pb-[72px]">
        <header className="flex max-w-[760px] flex-col gap-2.5">
          <p className="font-semibold text-accent">Industry pools</p>
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-balance text-ink sm:text-5xl">See where an industry&rsquo;s money sits</h1>
          <p className="text-pretty text-[17px] leading-normal text-ink-soft sm:text-[19px]">How much of its revenue, profit and market value each step holds, and which companies hold it.</p>
        </header>
        <PoolsFinder groups={groups} />
        <section aria-labelledby="about-industry-pools" className="grid gap-x-14 gap-y-4 border-t border-ink pt-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <h2 id="about-industry-pools" className="font-display text-[1.75rem] leading-[1.1] font-semibold tracking-tight text-ink">
            What Industry pools does
          </h2>
          <div className="flex max-w-[680px] flex-col gap-3 text-[17px] leading-relaxed text-ink">
            <p>An industry is a chain of steps, from raw material to the finished product; the charts call them layers. An index splits by industry instead. Industry pools adds up the listed covered companies at each step, so you can see where most of the revenue is, and whether the profit is in the same place.</p>
            <p>Switch between revenue, profit, margin and market value, or look at the companies one by one. From most steps you can open the companies in a Pro table.</p>
            <p className="text-[15px] text-ink-soft">Figures come from company filings and each day&rsquo;s closing prices, and cover each company as a whole, not only its work in that industry. So companies with only a small link to the industry are left out of the totals unless you add them; the counts above include them. This is for research, not investment advice.</p>
          </div>
        </section>
        <JsonLd
          graph={[
            webPageLd({ type: "CollectionPage", path: PATH, name: metadata.title, description: metadata.description }),
            breadcrumbLd([["Industry pools", PATH]]),
            itemListLd("Industry pools by industry, policy and index", groups.flatMap((g) => g.items.map((i) => ({ name: i.name, path: poolsHref(i.slug) })))),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
