import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { IpoGrid } from "@/components/ipo/IpoGrid";
import { getIpoDeck, ipoCards } from "@/lib/analysis-props";
import { ensureFinancials } from "@/lib/financials/load";
import { shareMeta } from "@/lib/site";
import { JsonLd, itemListLd, webPageLd } from "@/components/JsonLd";

export const metadata: Metadata = {
  title: "Upcoming IPOs in India: prospectus summaries",
  description:
    "Ten-slide summaries of upcoming Indian mainboard IPOs - issue structure, business model, DRHP financials, use of proceeds, shareholding, peer valuation and risk factors.",
  alternates: { canonical: "/ipos" },
  ...shareMeta({ title: "Upcoming IPOs in India", line: "Each prospectus in ten slides.", path: "/ipos", image: null }),
};

export default async function IposPage({ searchParams }: { searchParams: Promise<{ ipo?: string }> }) {
  await ensureFinancials();
  const { ipo } = await searchParams;
  // Cards only; a deck loads when opened, except the one a ?ipo= link opens (see analysis-props.ts).
  const ipos = ipoCards();
  const initialDeck = ipo ? (getIpoDeck(ipo) ?? undefined) : undefined;
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col gap-6 px-5 pt-6 pb-14 sm:py-14">
        <div>
          <h1 className="font-display text-4xl leading-[1.05] font-semibold tracking-tight text-ink sm:text-5xl">IPOs</h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink-soft sm:text-lg">
            Mainboard issues in the pipeline and recent listings, each prospectus read for you.
          </p>
        </div>
        <IpoGrid ipos={ipos} initial={ipo} initialDeck={initialDeck} />
        <p className="border-t border-line pt-4 text-[13px] text-ink-soft">
          From offer documents and dated reporting; terms can change until the final prospectus. Not investment advice.
        </p>
        <JsonLd
          graph={[
            webPageLd({ type: "CollectionPage", path: "/ipos", name: "Upcoming IPOs in India: prospectus summaries", description: String(metadata.description) }),
            // Names only: each IPO opens in a viewer on this page (?ipo= is canonical to /ipos), not a page of its own.
            itemListLd("Upcoming and recent Indian IPOs", ipos.map((i) => ({ name: `${i.name} IPO` }))),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
