import type { ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ensureFinancials } from "@/lib/financials/load";
import { JsonLd, breadcrumbLd, webPageLd } from "@/components/JsonLd";
import { Edition, type PersonalProp } from "@/components/daily/Edition";
import { getCurrentUser } from "@/lib/auth";
import { editionView, latestEditionDate, type EditionView } from "@/lib/daily/page-data";
import { personalFor } from "@/lib/daily/personal";
import { latestPublished } from "@/lib/daily/read";
import { dailyEnabled } from "@/lib/daily/enabled";
import { NOT_FOUND_METADATA, shareMeta } from "@/lib/site";
import { DAILY_DESCRIPTION, DAILY_TITLE, editionLd } from "./meta";

// The latest published edition. Dynamic, so the 12:00 am IST gate is read on every request and the
// signed-in reader's own section is never in a shared cache; the edition itself is read cached
// (page-data.ts).
export const dynamic = "force-dynamic";

const METADATA: Metadata = {
  title: { absolute: DAILY_TITLE },
  description: DAILY_DESCRIPTION,
  alternates: { canonical: "/daily" },
  ...shareMeta({ title: "NextResearch Daily", line: "Yesterday in Indian markets, in one edition, out at midnight.", path: "/daily" }),
};

// DAILY_ENABLED=0 takes the Daily off the site: this page is a 404.
export async function generateMetadata(): Promise<Metadata> {
  return dailyEnabled() ? METADATA : NOT_FOUND_METADATA;
}

async function read(userId: string | null, now: Date): Promise<{ view: EditionView | null; personal: PersonalProp }> {
  if (!userId) {
    const date = await latestEditionDate(now);
    return { view: date ? await editionView(date, now) : null, personal: "signed-out" };
  }
  // The personal section is worked out only for the latest published edition (personalFor's contract).
  const latest = await latestPublished(now);
  if (!latest) return { view: null, personal: null };
  const [view, personal] = await Promise.all([editionView(latest.editionDate, now), personalFor(userId, latest)]);
  return { view, personal };
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-16 text-center sm:px-5">
      <h1 className="font-display text-mast font-bold tracking-tight">NextResearch Daily</h1>
      <p className="mx-auto mt-4 max-w-[60ch] text-body text-ink-soft">{children}</p>
    </div>
  );
}

export default async function DailyPage() {
  if (!dailyEnabled()) notFound();
  // Company names and home industries on the page come from the company table's snapshot.
  await ensureFinancials();
  const user = await getCurrentUser();
  const now = new Date();
  let got: { view: EditionView | null; personal: PersonalProp } | null = null;
  try {
    got = await read(user?.id ?? null, now);
  } catch (e) {
    console.error("[daily] reading the latest edition failed", e);
  }
  const view = got?.view ?? null;
  return (
    <>
      <SiteHeader />
      <main className="flex w-full min-w-0 flex-1 flex-col">
        {view ? (
          <Edition meta={view} data={view.data} personal={got!.personal} />
        ) : got ? (
          <Empty>
            No edition has been published yet. Each edition covers one day in Indian markets and goes live at 12:00 am IST the next
            morning.
          </Empty>
        ) : (
          <Empty>Today&apos;s edition could not be loaded just now. Please try again in a minute.</Empty>
        )}
        <JsonLd
          graph={[
            breadcrumbLd([["NextResearch Daily", "/daily"]]),
            webPageLd({ type: "CollectionPage", path: "/daily", name: "NextResearch Daily", description: DAILY_DESCRIPTION }),
            ...(view ? [editionLd(view)] : []),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
