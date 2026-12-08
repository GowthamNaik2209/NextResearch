import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd, breadcrumbLd, itemListLd, webPageLd } from "@/components/JsonLd";
import { Txt, dayLong, dayMid } from "@/components/daily/ui";
import { coversFor } from "@/lib/daily/dates";
import { listEditions } from "@/lib/daily/read";
import { byMonth, pickEdition, validDay } from "@/lib/daily/archive";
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

type Props = { searchParams: Promise<{ date?: string | string[] }> };

const monthName = (month: string) =>
  new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));

// A picked date (?date=) is a lookup, not a page of its own: its result is never indexed.
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  if (!dailyEnabled()) return NOT_FOUND_METADATA;
  const picked = (await searchParams).date != null;
  return (await editionList()) && !picked ? METADATA : { ...METADATA, robots: UNAVAILABLE_ROBOTS };
}

export default async function EditionsPage({ searchParams }: Props) {
  if (!dailyEnabled()) notFound();
  const editions = await editionList();
  const raw = (await searchParams).date;
  const want = validDay(raw);
  const dates = (editions ?? []).map((e) => e.editionDate);
  // The date picker: an edition carrying the picked date opens straight away; otherwise the nearest ones are offered.
  const pick = want && editions ? pickEdition(dates, want) : null;
  if (pick?.exact) redirect(`/daily/${pick.exact}`);
  const oldest = dates[dates.length - 1];
  const newest = dates[0];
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
          <>
            <form method="get" action="/daily/editions" className="mt-6 flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-label text-ink-soft">
                Find an edition by date
                <input
                  type="date"
                  name="date"
                  required
                  min={oldest}
                  max={newest}
                  defaultValue={want ?? newest}
                  className="min-h-10 rounded-lg border border-line bg-panel px-3 font-mono text-body text-ink [color-scheme:light_dark]"
                />
              </label>
              <button type="submit" className="tap-target min-h-10 rounded-full border border-accent px-4 text-label font-medium text-accent hover:bg-panel-2">
                Open edition
              </button>
            </form>
            <p className="mt-2 text-label text-ink-soft">
              {oldest === newest ? `The first edition came out on ${dayLong(oldest)}.` : `Editions run from ${dayLong(oldest)} to ${dayLong(newest)}.`} Each is
              dated the morning it came out and covers the day before.
            </p>
            {raw != null && !pick ? (
              <p role="status" className="mt-4 rounded-lg border border-line bg-panel px-4 py-3">
                That is not a date. Pick a day from the calendar.
              </p>
            ) : pick && !pick.exact ? (
              <p role="status" className="mt-4 rounded-lg border border-line bg-panel px-4 py-3">
                No edition is dated {dayLong(want!)}.
                {pick.before || pick.after ? " Nearest: " : " "}
                {pick.before ? (
                  <Link href={`/daily/${pick.before}`} className="font-medium text-accent hover:underline">
                    {dayMid(pick.before)}
                  </Link>
                ) : null}
                {pick.before && pick.after ? " or " : null}
                {pick.after ? (
                  <Link href={`/daily/${pick.after}`} className="font-medium text-accent hover:underline">
                    {dayMid(pick.after)}
                  </Link>
                ) : null}
              </p>
            ) : null}
            {byMonth(editions).map((g) => (
              <section key={g.month} aria-label={monthName(g.month)} className="mt-8">
                <h2 className="font-display text-story font-bold">{monthName(g.month)}</h2>
                <ol className="mt-2 list-none border-t border-line p-0">
                  {g.items.map((e) => (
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
              </section>
            ))}
          </>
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
