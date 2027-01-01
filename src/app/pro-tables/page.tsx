import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd, breadcrumbLd, itemListLd, webPageLd } from "@/components/JsonLd";
import { ProTag } from "@/components/ProTag";
import { IndustryFinder } from "@/components/protables/IndustryFinder";
import { ensureFinancials } from "@/lib/financials/load";
import { proTableGroups } from "@/lib/protables/finder";
import { proTableHref } from "@/lib/protables/finder-search";
import { shareMeta } from "@/lib/site";

// Pro tables' own page: pick an industry, policy or index, and its table opens over that industry's page
// (charts/IndustryFullView.tsx); a stock or one of the reader's baskets opens on /pro-tables/compare. Rebuilt when the figures change; this clock is only the backstop.
export const revalidate = 43200;

const PATH = "/pro-tables";

export const metadata = {
  title: "Pro tables: compare Indian stocks by industry",
  description: "Put Indian industries, stocks or your own baskets in one table and compare the listed companies on growth, margins, valuation, returns, chart readings and shareholding.",
  alternates: { canonical: PATH },
  ...shareMeta({ title: "Pro tables", line: "Compare listed companies on the figures you choose.", path: PATH }),
};

export default async function ProTablesPage() {
  await ensureFinancials();
  const groups = proTableGroups();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col gap-10 px-5 pt-8 pb-14 sm:pt-11 sm:pb-[72px]">
        <header className="flex max-w-[760px] flex-col gap-2.5">
          <p className="font-semibold text-accent">Pro tables</p>
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-balance text-ink sm:text-5xl">Select your stocks or basket and do your analysis</h1>
          <p className="text-pretty text-[17px] leading-normal text-ink-soft sm:text-[19px]">Compare companies side by side, on the figures you choose: a whole industry, single stocks, your own basket, or a mix of them.</p>
        </header>
        <IndustryFinder groups={groups} />
        <section aria-labelledby="about-pro-tables" className="grid gap-x-14 gap-y-4 border-t border-ink pt-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <h2 id="about-pro-tables" className="font-display text-[1.75rem] leading-[1.1] font-semibold tracking-tight text-ink">
            What Pro tables does
          </h2>
          <div className="flex max-w-[680px] flex-col gap-3 text-[17px] leading-relaxed text-ink">
            <p>Open an industry, a stock or one of your baskets, then add others to the same table. Each company shows once, with its industry beside it, and you choose what to compare: growth, margins, valuation, returns, chart readings and who owns the shares. Sort by any column.</p>
            <p>Keep only the companies that pass a chart test, such as a price above its 200-day average. Turn the list into a basket, or download it to Excel <ProTag what="Excel download" />.</p>
            <p className="text-[15px] text-ink-soft">Figures come from company filings and each day&rsquo;s closing prices. This is for research, not investment advice.</p>
          </div>
        </section>
        <JsonLd
          graph={[
            webPageLd({ type: "CollectionPage", path: PATH, name: metadata.title, description: metadata.description }),
            breadcrumbLd([["Pro tables", PATH]]),
            itemListLd("Pro tables by industry, policy and index", groups.flatMap((g) => g.items.map((i) => ({ name: i.name, path: proTableHref(i.slug) })))),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
