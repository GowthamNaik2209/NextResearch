import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ensureFinancials } from "@/lib/financials/load";
import { shareMeta } from "@/lib/site";
import { JsonLd, webPageLd } from "@/components/JsonLd";
import { ConnectionsGrid } from "@/components/connections/ConnectionsGrid";
import { buildConnectionsGrid } from "@/lib/connections-grid-data";
import { CONNECTIONS_FIRST } from "@/lib/connections-grid";

// Rebuilt when the figures change (ensureFinancials links the page to them); this clock, 12 hours, is
// only the backstop (src/lib/backstop.ts).
export const revalidate = 43200;

export const metadata = {
  title: "Connected companies: Indian stocks that span several supply chains",
  description: "Listed Indian companies that show up in more than one industry or policy supply chain, with every layer each one supplies.",
  alternates: { canonical: "/connections" },
  ...shareMeta({ title: "Companies in several supply chains", line: "Indian stocks that supply more than one industry.", path: "/connections" }),
};

export default async function ConnectionsPage() {
  await ensureFinancials();
  const data = buildConnectionsGrid();
  const total = data.companies.length;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-5 pt-8 pb-14 sm:pt-11 sm:pb-[72px]">
        {/* The grid draws on the server too: the heading, every company and its industries are in the page's HTML. */}
        <ConnectionsGrid data={data}>
          <div className="flex max-w-[760px] flex-col gap-2.5">
            <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-5xl">Connected companies</h1>
            <p className="text-pretty text-[17px] leading-normal text-ink-soft sm:text-[19px]">
              {total} covered companies earn in more than one supply chain.
              {/* Phones keep the count only: the legend under the search box explains the squares. */}
              <span className="max-md:hidden">
                {total > CONNECTIONS_FIRST && (
                  <>
                    {" "}
                    The grid opens on the {CONNECTIONS_FIRST} that span the most.
                  </>
                )}{" "}
                A bigger, bolder square means more of the business sits there.
              </span>
            </p>
          </div>
        </ConnectionsGrid>
        <JsonLd graph={[webPageLd({ type: "CollectionPage", path: "/connections", name: metadata.title, description: metadata.description })]} />
      </main>
      <SiteFooter />
    </>
  );
}
