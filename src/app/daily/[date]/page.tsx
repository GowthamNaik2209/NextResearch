import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ensureFinancials } from "@/lib/financials/load";
import { JsonLd, breadcrumbLd } from "@/components/JsonLd";
import { DailyEmpty } from "@/components/daily/Empty";
import { Edition, type PersonalProp } from "@/components/daily/Edition";
import { dayDate } from "@/components/daily/ui";
import { getCurrentUser } from "@/lib/auth";
import { dailyEnabled } from "@/lib/daily/enabled";
import { editionOrError, latestEditionDate, personalOn } from "@/lib/daily/page-data";
import { NOT_FOUND_METADATA, UNAVAILABLE_ROBOTS, shareMeta } from "@/lib/site";
import { editionDescription, editionHeadline, editionLd } from "../meta";

// One edition's permanent page. A date that is not a real "YYYY-MM-DD", one not yet published (before its
// stored publish time) or one never built is a 404. A failed read (the tables not migrated, the database
// down) is logged and shows the could-not-load state, not indexed: never a crash, never a false 404. Dynamic, so the gate is read per request and a signed-in reader's
// section never lands in a shared cache.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ date: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!dailyEnabled()) return NOT_FOUND_METADATA;
  const { date } = await params;
  const view = await editionOrError(date, new Date());
  if (view === "error") return { title: "NextResearch Daily", robots: UNAVAILABLE_ROBOTS, openGraph: null, twitter: null };
  if (!view) return NOT_FOUND_METADATA;
  const title = `${editionHeadline(view)} · NextResearch Daily, ${dayDate(view.editionDate)}`;
  const line = view.data.lead?.dek || `Indian markets on ${dayDate(view.covers)}, in one edition.`;
  return {
    title: { absolute: title },
    description: editionDescription(view),
    alternates: { canonical: `/daily/${view.editionDate}` },
    ...shareMeta({ title: `NextResearch Daily, ${dayDate(view.editionDate)}`, line, path: `/daily/${view.editionDate}`, type: "article" }),
  };
}

export default async function EditionPage({ params }: Props) {
  // DAILY_ENABLED=0 takes the Daily off the site.
  if (!dailyEnabled()) notFound();
  const { date } = await params;
  const now = new Date();
  const view = await editionOrError(date, now);
  if (view === "error") {
    return (
      <>
        <SiteHeader />
        <main className="flex w-full min-w-0 flex-1 flex-col">
          <DailyEmpty>This edition could not be loaded just now. Please try again in a minute.</DailyEmpty>
        </main>
        <SiteFooter />
      </>
    );
  }
  if (!view) notFound();
  // Company names and home industries on the page come from the company table's snapshot.
  await ensureFinancials();
  const user = await getCurrentUser();
  // The reader's section (page-data personalOn); a failed read is its could-not-load state, not the page's.
  const personal: PersonalProp = await personalOn(date, user?.id ?? null, now);
  // The masthead's Today button shows as current when this date is the newest published edition. A failed
  // read only leaves it as a plain link.
  const latest = (await latestEditionDate(now).catch(() => null)) === view.editionDate;
  return (
    <>
      <SiteHeader />
      <main className="flex w-full min-w-0 flex-1 flex-col">
        <Edition meta={view} data={view.data} personal={personal} latest={latest} />
        <JsonLd
          graph={[
            breadcrumbLd([
              ["NextResearch Daily", "/daily"],
              ["All editions", "/daily/editions"],
              [dayDate(view.editionDate), `/daily/${view.editionDate}`],
            ]),
            editionLd(view),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
