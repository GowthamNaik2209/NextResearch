import { CompanyIndex } from "./CompanyIndex";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { listCompanyPages } from "@/lib/sector-content/companies";
import { ensureFinancials } from "@/lib/financials/load";
import { shareMeta } from "@/lib/site";
import { JsonLd, itemListLd, webPageLd } from "@/components/JsonLd";

// Rebuilt when the figures change (ensureFinancials links the page to them); this clock, 12 hours, is
// only the backstop (src/lib/backstop.ts).
export const revalidate = 43200;

// A-Z hub of every company page - gives crawlers (and people) one page that links to all
// of them, rather than leaving the company pages discoverable only through sector pages.

export async function generateMetadata(): Promise<Metadata> {
  await ensureFinancials();
  return {
    title: "Indian listed companies by supply chain: A-Z",
    description: "Every covered listed Indian company, A-Z, with the industries, policies and supply-chain layers each one sits in.",
    alternates: { canonical: "/companies" },
    ...shareMeta({ title: "Indian listed companies by supply chain", line: `${listCompanyPages().length} companies, A-Z, by industry and layer.`, path: "/companies" }),
  };
}

export default async function CompaniesPage() {
  await ensureFinancials();
  const companies = listCompanyPages();
  const index = companies.map((c) => ({ slug: c.slug, name: c.name, sectors: [...new Set(c.appearances.map((a) => a.sectorName))] }));

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col gap-10 px-5 pt-6 pb-14 sm:py-14">
        <div>
          <h1 className="font-display text-[34px] font-semibold leading-[1.06] tracking-tight text-ink sm:text-[44px]">Companies</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
            <span className="num">{companies.length}</span> covered companies, A to Z, each with the industries and indices it belongs to.
          </p>
        </div>
        <CompanyIndex companies={index} />
        <JsonLd
          graph={[
            webPageLd({ type: "CollectionPage", path: "/companies", name: "Indian listed companies by supply chain: A-Z" }),
            itemListLd("Covered companies, A-Z", companies.map((c) => ({ name: c.name, path: `/company/${c.slug}` }))),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
