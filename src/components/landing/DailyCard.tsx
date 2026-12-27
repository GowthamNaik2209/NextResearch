import Link from "next/link";
import { editionView, latestEditionDate } from "@/lib/daily/page-data";
import { dailyLead, editionDay, type DailyLead } from "@/lib/landing/daily-lead";
import { DailyFront, type FrontEdition } from "./DailyFront";

// The home page's pointer to the Daily: the latest edition's lead headline with where it comes from,
// Read today's edition, and that same edition's front page as a small picture (DailyFront), drawn from
// the edition this block has already read.

type Latest = { editionDate: string; lead: DailyLead; edition: FrontEdition };

/** The latest published edition's lead. Null when there is none, or it cannot be read in a few seconds: the block then shows its standing line. */
async function latestLead(): Promise<Latest | null> {
  const read = async (): Promise<Latest | null> => {
    const now = new Date();
    const date = await latestEditionDate(now);
    const view = date ? await editionView(date, now) : null;
    const lead = view ? dailyLead(view.data) : null;
    return view && lead ? { editionDate: view.editionDate, lead, edition: { editionDate: view.editionDate, covers: view.covers, marketDay: view.marketDay, data: view.data } } : null;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([read(), new Promise<null>((done) => (timer = setTimeout(() => done(null), 6000)))]);
  } catch (e) {
    console.error("[landing] the Daily's lead could not be read", e);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function DailyCard() {
  return <DailyBlock latest={await latestLead()} />;
}

export function DailyBlock({ latest }: { latest: Latest | null }) {
  return (
    <section id="daily" aria-labelledby="daily-card-h" className="band scroll-mt-20">
      <div className="sr mx-auto grid max-w-page grid-cols-1 items-center gap-x-16 gap-y-8 px-5 py-12 sm:py-[3.75rem] lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3.5">
          <p className="eyebrow text-[15px]">NextResearch Daily{latest ? ` · ${editionDay(latest.editionDate)}` : ""}</p>
          <h2 id="daily-card-h" className="font-display text-[1.75rem] leading-[1.08] font-semibold tracking-tight text-balance text-ink [overflow-wrap:anywhere] sm:text-[2.375rem]">
            {latest ? latest.lead.headline : "Be on top of the markets every day"}
          </h2>
          <p className="text-sm text-ink-soft">
            {latest ? (latest.lead.source ? `Source: ${latest.lead.source.replace(/\.$/, "")}.` : "From the latest edition.") : "Out at midnight: the market, flows, results and what is ahead for covered companies."}
          </p>
          <Link href="/daily" className="btn btn-solid btn-lg self-start px-5">
            Read today&rsquo;s edition
          </Link>
        </div>
        {/* The picture opens the edition too; the button above is the link for keyboards and readers. */}
        <div className="relative min-w-0">
          <DailyFront edition={latest?.edition ?? null} />
          <Link href="/daily" tabIndex={-1} aria-hidden className="absolute inset-0" />
        </div>
      </div>
    </section>
  );
}
