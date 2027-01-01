import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MixTable } from "@/components/protables/MixTable";

// One Pro table over several picks (?mix=industry:railways,stock:TATAPOWER; lib/mix): industries,
// policies, indices, single stocks, the reader's baskets and their watchlist, put together with
// "+ Add". The page itself is the same for everyone and static: the browser reads the picks from the
// link and asks /api/pro-tables/mix for the table. Kept out of search: any set of picks is an address.
export const metadata = {
  title: "Compare companies in a Pro table",
  description: "Put industries, single stocks, your baskets and your watchlist in one table and compare them on the figures you choose.",
  robots: { index: false, follow: true },
};

export default function CompareMixPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full min-w-0 max-w-[1600px] flex-1 flex-col gap-3 px-4 pt-5 pb-14 sm:px-6 lg:px-8">
        <nav aria-label="Back" className="-my-1 text-sm text-ink-soft">
          <Link href="/pro-tables" className="inline-flex min-h-8 items-center underline underline-offset-4 hover:text-ink pointer-coarse:min-h-10">
            &larr; Pro tables
          </Link>
        </nav>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Compare companies</h1>
        <Suspense fallback={<p className="min-h-[480px] text-sm text-ink-soft">Loading&hellip;</p>}>
          <MixTable />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
