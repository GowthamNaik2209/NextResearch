import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd, breadcrumbLd, itemListLd, webPageLd } from "@/components/JsonLd";
import { Txt, dayLong, dayMid } from "@/components/daily/ui";
import { coversFor } from "@/lib/daily/dates";
import { listEditions } from "@/lib/daily/read";
import { dailyEnabled } from "@/lib/daily/enabled";
import { NOT_FOUND_METADATA, UNAVAILABLE_ROBOTS, shareMeta } from "@/lib/site";

// Every published edition, newest first. Dynamic: a new edition joins the list at midnight IST.
export const dynamic = "force-dynamic";

const DESCRIPTION = "Every edition of NextResearch Daily, newest first: one permanent page per day in Indian markets, each published at midnight IST.";

const METADATA: Metadata = {
  title: "All editions of NextResearch Daily",
  description: DESCRIPTION,
  alternates: { canonical: "/daily/editions" },
  ...shareMeta({ title: "NextResearch Daily: all editions", line: "One edition per day in Indian markets.", path: "/daily/editions" }),
};

// DAILY_ENABLED=0 takes the Daily off the site: this page is a 404.
// The list is read once per request (cache) for both the head and the page: when it fails the page is its
// could-not-load state and the head says noindex.
const editionList = cache(async () => {
  try {
    return await listEditions(new Date());
  } catch (e) {
    console.error("[daily] listing editions failed", e);
    return null;
  }
});

export async function generateMetadata(): Promise<Metadata> {
  if (!dailyEnabled()) return NOT_FOUND_METADATA;
  return (await editionList()) ? METADATA : { ...METADATA, robots: UNAVAILABLE_ROBOTS };
}

export default async function EditionsPage() {
  if (!dailyEnabled()) notFound();
  const editions = await editionList();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full min-w-0 max-w-page flex-1 px-4 pb-14 pt-6 text-body sm:px-5">
        <h1 className="font-display text-sec font-bold">All editions of NextResearch Daily</h1>
        <p className="mt-2 max-w-[66ch] text-ink-soft">
          Each edition covers one day in Indian markets and is published at midnight IST.{" "}
          <Link href="/daily" className="whitespace-nowrap font-medium text-accent hover:underline">
            Today&apos;s edition ›
          </Link>
        </p>
        {editions == null ? (
          <p className="mt-6 text-ink-soft">The list of editions could not be loaded just now. Please try again in a minute.</p>
        ) : editions.length ? (
          <ol className="mt-6 list-none border-t border-line p-0">
            {editions.map((e) => (
              <li key={e.editionDate} className="border-b border-line py-3">
                <Link href={`/daily/${e.editionDate}`} className="group block">
                  <span className="block text-label text-ink-soft">
                    {dayLong(e.editionDate)} · covers {dayMid(coversFor(e.editionDate))}
                  </span>
                  <span className="font-display text-story font-medium group-hover:underline group-hover:decoration-accent [overflow-wrap:anywhere]">
                    <Txt>{e.headline}</Txt>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-6 text-ink-soft">No edition has been published yet.</p>
        )}
        <JsonLd
          graph={[
            breadcrumbLd([
              ["NextResearch Daily", "/daily"],
              ["All editions", "/daily/editions"],
            ]),
            webPageLd({ type: "CollectionPage", path: "/daily/editions", name: "All editions of NextResearch Daily", description: DESCRIPTION }),
            itemListLd("NextResearch Daily editions", (editions ?? []).map((e) => ({ name: e.headline, path: `/daily/${e.editionDate}` }))),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
