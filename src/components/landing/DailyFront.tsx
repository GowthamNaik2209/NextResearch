import type { CSSProperties, ReactNode } from "react";
import type { EditionData, MarketPart, Story } from "@/lib/daily/types";
import { signedCrore } from "@/lib/daily/format";
import { storiesAfterLead } from "@/lib/daily/stories";
import { Kicker, Label, Num, Pct, Signed, Txt, dayLong, dayMid, dayShort, grouped, industryName, timeOf } from "@/components/daily/ui";

// The front page of one Daily edition as a small picture for the home page: the nameplate, the lead, the
// Nifty line and the market figures (or the closed-day line), "In 30 seconds" and the first top stories,
// all read from the edition as stored, so the picture is always the edition the headline beside it is
// from. It is drawn at a fixed page width and scaled down to its frame, like a printed page seen small.
// A picture only: no links, no headings, hidden from screen readers (the frame's link opens the edition).

export type FrontEdition = { editionDate: string; covers: string; marketDay: boolean; data: EditionData };

// The page's own width in each layout (one column on phones and tablets, two from 1024px), and the frame's
// shape. The page is scaled by frame width / page width: tan(atan2(a, b)) is how CSS divides two lengths.
const FRAME = "[--page:390px] aspect-[39/37] md:[--page:760px] md:aspect-[16/10] lg:[--page:900px] lg:aspect-[5/4]";
const SCALE: CSSProperties = { scale: "tan(atan2(100cqw, var(--page)))" };

function Row({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_7.5rem] items-baseline gap-x-4 border-b border-line py-2">
      <span>{label}</span>
      <span className="text-right font-semibold">{value}</span>
      <span className="text-right text-label">{children}</span>
    </div>
  );
}

function Market({ m }: { m: MarketPart }) {
  const soft = <span className="font-normal text-ink-soft">not available</span>;
  return (
    <div className="border-t-2 border-ink">
      <Row label="Nifty 50" value={m.nifty != null ? <Num>{grouped(m.nifty)}</Num> : soft}>
        <Pct v={m.niftyPct} />
      </Row>
      <Row label="Sensex" value={m.sensex != null ? <Num>{grouped(m.sensex)}</Num> : soft}>
        <Pct v={m.sensexPct} />
      </Row>
      <Row label="India VIX" value={m.vix != null ? <Num>{grouped(m.vix, 2)}</Num> : soft}>
        {m.vix != null && <Pct v={m.vixPct} />}
      </Row>
      {m.breadth && <Row label="NSE breadth, up : down" value={<Num>{`${grouped(m.breadth.up)} : ${grouped(m.breadth.down)}`}</Num>} />}
      {m.fii && <Row label="FII net, cash" value={<Signed text={signedCrore(m.fii.day)} v={m.fii.day} />} />}
      {m.dii && <Row label="DII net, cash" value={<Signed text={signedCrore(m.dii.day)} v={m.dii.day} />} />}
    </div>
  );
}

/** The Nifty 50's closes over the past month as one plain ink line. */
function NiftyLine({ points }: { points: { day: string; close: number }[] }) {
  const W = 600;
  const H = 150;
  const closes = points.map((p) => p.close);
  const lo = Math.min(...closes);
  const hi = Math.max(...closes);
  const y = (v: number) => 8 + ((hi - v) * (H - 16)) / Math.max(hi - lo, 1);
  const pts = points.map((p, i) => `${((i * W) / (points.length - 1)).toFixed(1)},${y(p.close).toFixed(1)}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-[150px] w-full border-b border-line">
        <polyline points={pts} fill="none" stroke="var(--ink)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      </svg>
      <p className="mt-1.5 text-label text-ink-soft">Nifty 50, daily closes over the past month.</p>
    </div>
  );
}

function StoryLine({ s }: { s: Story }) {
  const time = timeOf(s.publishedAt);
  return (
    <div className="border-b border-line py-3">
      {s.sectorSlug && <Kicker>{industryName(s.sectorSlug)}</Kicker>}
      <p className="my-0.5 font-display text-story font-medium leading-snug text-pretty [overflow-wrap:anywhere]">
        <Txt>{s.headline}</Txt>
      </p>
      <Label>
        {s.source}
        {time && `, ${time}`}
        {s.companyName && ` · ${s.companyName}`}
      </Label>
    </div>
  );
}

function Page({ e }: { e: FrontEdition }) {
  const { data, covers, marketDay } = e;
  const m = data.market;
  const month = m?.niftyMonth ?? [];
  const closed = !marketDay ? data.closed : undefined;
  // Beside the lead go as many stories as its height holds; the rest run in two columns under it, as on the edition's page one.
  const all = storiesAfterLead(data);
  const beside = month.length >= 2 ? 4 : m ? 3 : 2;
  const stories = all.slice(0, beside);
  const more = all.slice(beside, beside + 6);
  const brief = data.brief30 ?? [];
  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3.5">
        <Kicker>{marketDay ? `Markets · ${dayMid(covers)}'s close` : `The day's news · ${dayMid(covers)}`}</Kicker>
        {data.lead && (
          <p className="font-display text-lead font-semibold tracking-tight text-balance [overflow-wrap:anywhere]">
            <Txt>{data.lead.headline}</Txt>
          </p>
        )}
        {data.lead?.dek && (
          <p className="text-story text-ink-soft">
            <Txt>{data.lead.dek}</Txt>
          </p>
        )}
        {month.length >= 2 && <NiftyLine points={month} />}
        {m && <Market m={m} />}
        {closed && (
          <p className="border-y border-line py-3">
            Markets were closed on {dayMid(covers)}; last close {dayShort(closed.lastClose)}
            {closed.nifty != null && (
              <>
                : Nifty <Num>{grouped(closed.nifty)}</Num>
                {closed.niftyPct != null && (
                  <>
                    {" "}
                    (<Pct v={closed.niftyPct} />)
                  </>
                )}
              </>
            )}
            .
          </p>
        )}
        {more.length > 0 && (
          <div className="grid grid-cols-1 gap-x-10 max-lg:hidden lg:grid-cols-2">
            {more.map((s) => (
              <StoryLine key={s.url} s={s} />
            ))}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-6 lg:[--daily-sec:22px]">
        {brief.length > 0 && (
          <div className="bg-panel px-5 pb-5 pt-4">
            <p className="font-display text-sec font-semibold tracking-tight">In 30 seconds</p>
            <ol className="m-0 mt-2 flex list-decimal flex-col gap-1.5 pl-5">
              {brief.map((l, i) => (
                <li key={i} className="[overflow-wrap:anywhere]">
                  <Txt>{/[.!?]$/.test(l) ? l : `${l}.`}</Txt>
                </li>
              ))}
            </ol>
          </div>
        )}
        {stories.length > 0 && (
          <div>
            <p className="border-b-2 border-ink pb-2 font-display text-sec font-semibold tracking-tight">Top stories</p>
            {stories.map((s) => (
              <StoryLine key={s.url} s={s} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** The framed miniature. With no edition (none published yet, or it could not be read) the frame holds the nameplate alone. */
export function DailyFront({ edition }: { edition: FrontEdition | null }) {
  return (
    <div className={`relative w-full min-w-0 overflow-hidden border border-line bg-bg [container-type:inline-size] ${FRAME}`}>
      <div
        aria-hidden
        inert
        style={SCALE}
        className="pointer-events-none absolute top-0 left-0 w-(--page) origin-top-left px-5 pt-4 text-body text-ink select-none [--daily-mast:38px] md:px-7 md:[--daily-mast:60px] lg:px-8"
      >
        <p className="border-y border-t-4 border-double border-ink pt-2 pb-3 text-center font-display text-mast font-semibold tracking-tight whitespace-nowrap">
          NextResearch Daily
        </p>
        <p className="mb-6 border-b-4 border-double border-ink py-2 text-label">
          {edition ? (
            <>
              <b className="font-semibold">{dayLong(edition.editionDate)}</b> <span className="text-ink-soft">· Covers {dayMid(edition.covers)} · Out at midnight IST</span>
            </>
          ) : (
            <span className="text-ink-soft">Out at midnight IST</span>
          )}
        </p>
        {edition && <Page e={edition} />}
      </div>
    </div>
  );
}
