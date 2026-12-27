import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd, breadcrumbLd, itemListLd, webPageLd } from "@/components/JsonLd";
import { LINK, Txt, dayLong, dayMid } from "@/components/daily/ui";
import { coversFor } from "@/lib/daily/dates";
import { listEditions } from "@/lib/daily/read";
import { byMonth, pickEdition, validDay } from "@/lib/daily/archive";
import { dailyEnabled } from "@/lib/daily/enabled";
import { displayLine } from "@/lib/daily/display";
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
      <main className="mx-auto w-full min-w-0 max-w-page flex-1 px-4 pb-14 pt-6 text-body [--daily-label:0.875rem] sm:px-5 sm:pt-8">
        <h1 className="border-y border-t-4 border-double border-ink pb-3 pt-2.5 font-display text-lead font-semibold tracking-tight text-balance">All editions of NextResearch Daily</h1>
        <p className="border-b-4 border-double border-ink py-3 text-ink-soft">
          Each edition covers one day in Indian markets and is published at midnight IST.{" "}
          <Link href="/daily" className={`whitespace-nowrap font-semibold text-ink ${LINK}`}>
            Today&apos;s edition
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
                  className="num min-h-10 rounded-sm border border-line bg-bg px-3 text-body text-ink [color-scheme:light_dark]"
                />
              </label>
              <button type="submit" className="btn">
                Open edition
              </button>
            </form>
            <p className="mt-2 text-label text-ink-soft">
              {oldest === newest ? `The first edition came out on ${dayLong(oldest)}.` : `Editions run from ${dayLong(oldest)} to ${dayLong(newest)}.`}
              <span className="max-md:hidden"> Each is dated the morning it came out and covers the day before.</span>
            </p>
            {raw != null && !pick ? (
              <p role="status" className="mt-4 border-y border-line py-3 font-medium">
                That is not a date. Pick a day from the calendar.
              </p>
            ) : pick && !pick.exact ? (
              <p role="status" className="mt-4 border-y border-line py-3 font-medium">
                No edition is dated {dayLong(want!)}.
                {pick.before || pick.after ? " Nearest: " : " "}
                {pick.before ? (
                  <Link href={`/daily/${pick.before}`} className={`font-semibold ${LINK}`}>
                    {dayMid(pick.before)}
                  </Link>
                ) : null}
                {pick.before && pick.after ? " or " : null}
                {pick.after ? (
                  <Link href={`/daily/${pick.after}`} className={`font-semibold ${LINK}`}>
                    {dayMid(pick.after)}
                  </Link>
                ) : null}
              </p>
            ) : null}
            {byMonth(editions).map((g) => (
              <section key={g.month} aria-label={monthName(g.month)} className="mt-9">
                <h2 className="border-b-2 border-ink pb-2 font-display text-sec font-semibold tracking-tight">{monthName(g.month)}</h2>
                <ol className="m-0 list-none p-0">
                  {g.items.map((e) => (
                    <li key={e.editionDate} className="border-b border-line">
                      <Link href={`/daily/${e.editionDate}`} className="group grid grid-cols-1 gap-x-8 gap-y-0.5 py-3 hover:bg-panel sm:grid-cols-[15rem_minmax(0,1fr)]">
                        <span className="text-label">
                          <span className="block font-semibold">{dayLong(e.editionDate)}</span>
                          <span className="block text-ink-soft">Covers {dayMid(coversFor(e.editionDate))}</span>
                        </span>
                        <span className="font-display text-story font-medium group-hover:underline group-hover:decoration-accent group-hover:underline-offset-4 [overflow-wrap:anywhere]">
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
            itemListLd("NextResearch Daily editions", (editions ?? []).map((e) => ({ name: displayLine(e.headline), path: `/daily/${e.editionDate}` }))),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
