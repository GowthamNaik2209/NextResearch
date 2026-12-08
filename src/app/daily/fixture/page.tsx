import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ensureFinancials } from "@/lib/financials/load";
import { Edition, type PersonalProp } from "@/components/daily/Edition";
import type { EditionData, PersonalPart } from "@/lib/daily/types";
import OPEN from "@/lib/daily/__fixtures__/edition-2026-12-07.json";
import CLOSED from "@/lib/daily/__fixtures__/edition-2026-12-06.json";
import PREVIEW from "@/lib/daily/__fixtures__/preview-2026-12-07.json";
import { brief30 } from "@/lib/daily/stories";
import type { PreviewPart } from "@/lib/daily/types";

// The fixture editions (7 Dec 2026, a market day, from the approved mock-up's data; ?closed=1 for the
// closed Sunday before it, with its spotlight; ?closed=preview for that Sunday as Monday's preview edition, with What
// to expect instead of the spotlight), for the rendering test and local checks. Only when
// DAILY_FIXTURE=1; a 404 everywhere else. Kept out of search.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "NextResearch Daily fixture",
  robots: { index: false, follow: false },
};

type Fixture = { editionDate: string; covers: string; marketDay: boolean; data: EditionData; personal: PersonalPart };

/** The closed Sunday as Monday's preview edition: What to expect in, the spotlight out (as build.ts's withPreview and oneFeature). */
function previewData(d: EditionData): EditionData {
  const { spotlight: _spot, ...rest } = d;
  void _spot;
  const out: EditionData = { ...rest, preview: PREVIEW as PreviewPart };
  return { ...out, brief30: brief30(out, false) };
}

type Props = { searchParams: Promise<{ closed?: string; reader?: string }> };

const READERS = [
  ["in", "Signed in"],
  ["out", "Signed out"],
  ["past", "Past edition"],
  ["failed", "Watchlist failed"],
] as const;

export default async function DailyFixturePage({ searchParams }: Props) {
  if (process.env.DAILY_FIXTURE !== "1") notFound();
  const { closed, reader = "in" } = await searchParams;
  await ensureFinancials();
  const base = (closed === "1" || closed === "preview" ? CLOSED : OPEN) as unknown as Fixture;
  const f: Fixture =
    closed === "preview" ? { ...base, data: previewData(base.data) } : base;
  const personal: PersonalProp = reader === "out" ? "signed-out" : reader === "past" ? "archive" : reader === "failed" ? null : f.personal;
  const href = (c: string | undefined, r: string) =>
    `/daily/fixture?${new URLSearchParams({ ...(c === "1" || c === "preview" ? { closed: c } : {}), ...(r !== "in" ? { reader: r } : {}) })}`;
  const chip = (on: boolean) => `inline-flex min-h-10 items-center whitespace-nowrap rounded-full border border-accent px-3.5 ${on ? "bg-accent text-bg" : "text-ink"}`;
  return (
    <>
      <div className="border-b border-line bg-panel-2 text-label">
        <div className="mx-auto flex max-w-page flex-wrap items-center gap-x-3.5 gap-y-2 px-4 py-2 sm:px-5">
          <span>
            <b>Fixture</b>: the edition of {f.editionDate}, covering {f.covers}. The watchlist, follows and baskets are samples.
          </span>
          <span className="flex flex-wrap gap-1.5 sm:ml-auto">
            <Link href={href(undefined, reader)} className={chip(closed !== "1" && closed !== "preview")}>
              Market day
            </Link>
            <Link href={href("1", reader)} className={chip(closed === "1")}>
              Closed day
            </Link>
            <Link href={href("preview", reader)} className={chip(closed === "preview")}>
              Preview day
            </Link>
            {READERS.map(([r, label]) => (
              <Link key={r} href={href(closed, r)} className={chip(reader === r)}>
                {label}
              </Link>
            ))}
          </span>
        </div>
      </div>
      <SiteHeader />
      <main className="flex w-full min-w-0 flex-1 flex-col">
        <Edition meta={{ editionDate: f.editionDate, covers: f.covers, marketDay: f.marketDay, prev: f.covers }} data={f.data} personal={personal} />
      </main>
      <SiteFooter />
    </>
  );
}
