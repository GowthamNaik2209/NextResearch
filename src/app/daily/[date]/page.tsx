import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ensureFinancials } from "@/lib/financials/load";
import { JsonLd, breadcrumbLd } from "@/components/JsonLd";
import { Edition, type PersonalProp } from "@/components/daily/Edition";
import { dayDate } from "@/components/daily/ui";
import { getCurrentUser } from "@/lib/auth";
import { editionView, latestEditionDate } from "@/lib/daily/page-data";
import { personalFor } from "@/lib/daily/personal";
import { latestPublished } from "@/lib/daily/read";
import { NOT_FOUND_METADATA, shareMeta } from "@/lib/site";
import { editionDescription, editionHeadline, editionLd } from "../meta";

// One edition's permanent page. A date that is not a real "YYYY-MM-DD", one still in the future (before
// its 12:00 am IST publish time) or one never built is a 404. Dynamic, so the gate is read per request
// and a signed-in reader's section never lands in a shared cache.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ date: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  const view = await editionView(date, new Date()).catch(() => null);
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

/** The reader's section: their own on the latest edition (signed in), the sign-up card there (signed out), today's-edition pointer on past ones. */
async function personalOn(date: string, userId: string | null, now: Date): Promise<PersonalProp> {
  if ((await latestEditionDate(now)) !== date) return "archive";
  if (!userId) return "signed-out";
  const latest = await latestPublished(now);
  return latest && latest.editionDate === date ? personalFor(userId, latest) : "archive";
}

export default async function EditionPage({ params }: Props) {
  const { date } = await params;
  const now = new Date();
  const view = await editionView(date, now);
  if (!view) notFound();
  // Company names and home industries on the page come from the company table's snapshot.
  await ensureFinancials();
  const user = await getCurrentUser();
  const personal = await personalOn(date, user?.id ?? null, now);
  return (
    <>
      <SiteHeader />
      <main className="flex w-full min-w-0 flex-1 flex-col">
        <Edition meta={view} data={view.data} personal={personal} />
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
