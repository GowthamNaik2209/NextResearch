import { SiteHeader } from "@/components/SiteHeader";
import { IndustrySheetLinks, IndustrySheetProvider } from "@/components/IndustrySheet";
import { sheetIndustries } from "@/lib/landing/sheet-industries";
import { SiteFooter } from "@/components/SiteFooter";
import { ReadingList } from "@/components/research/ReadingList";
import { analysisProps } from "@/lib/analysis-props";
import { ensureFinancials } from "@/lib/financials/load";
import { themeNames, shareMeta } from "@/lib/site";
import { JsonLd, itemListLd, webPageLd } from "@/components/JsonLd";
import { listSectors } from "@/lib/sector-content";
import { buildDeck } from "@/lib/sector-content/reports";
import type { Metadata } from "next";

// The same page for every visitor (deep links such as ?report= are read in the browser), served
// from the cache and rebuilt on the same clock as the cached company table (load.ts).
export const revalidate = 900;

export async function generateMetadata(): Promise<Metadata> {
  await ensureFinancials();
  return {
    title: "Analysis: deep dives, research reports and stock charts for Indian industries, policies and IPOs",
    description: `Every industry and policy NextResearch maps - ${themeNames(10)} - as a deep dive into its supply chain and listed companies, a curated 10-slide research report, and a chart of its listed stocks' past performance as a basket against the Nifty 50, plus prospectus summaries of upcoming IPOs.`,
    alternates: { canonical: "/docs" },
    ...shareMeta({ title: "Analysis: industries, policies and IPOs", line: "Deep dives, 10-slide reports and basket charts.", path: "/docs" }),
  };
}

export default async function DocsPage() {
  await ensureFinancials();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col gap-6 px-5 pt-6 pb-14 sm:py-14">
        <div>
          <h1 className="font-display text-4xl leading-[1.05] font-semibold tracking-tight text-ink sm:text-5xl">Analysis</h1>
          {/* Phones get the one-line version; the full account of the views starts at tablet width. */}
          <p className="mt-3 text-base leading-relaxed text-ink-soft md:hidden">
            Every covered industry and policy: its supply chain, a ten-slide report and its stocks&rsquo; charts.
          </p>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink-soft max-md:hidden">
            Every covered industry and policy, two ways. Deep dive maps its supply chain: the layers, who supplies them and
            which companies are listed. Reports are ten-slide summaries for investors: latest developments, value chain, PESTLE,
            the listed beneficiaries and their financials, and the research behind it. Each industry&rsquo;s Charts button shows the
            price chart of any of its listed stocks, picked by layer; Baskets shows their past performance together against the Nifty 50. The IPOs tab summarises the
            prospectus of each big upcoming issue.
          </p>
        </div>
        {/* Phones: an industry or policy card opens the industry sheet (IndustrySheet), not the overview. */}
        <IndustrySheetProvider items={sheetIndustries()}>
          <IndustrySheetLinks>
            <ReadingList {...analysisProps()} />
          </IndustrySheetLinks>
        </IndustrySheetProvider>
        <JsonLd
          graph={[
            webPageLd({ type: "CollectionPage", path: "/docs", name: "Analysis: industries, policies and IPOs" }),
            itemListLd(
              "Research reports",
              listSectors()
                .filter((s) => !s.muted && buildDeck(s.slug))
                .map((s) => ({ name: `${s.name}: research report`, path: `/docs/${s.slug}` })),
            ),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
