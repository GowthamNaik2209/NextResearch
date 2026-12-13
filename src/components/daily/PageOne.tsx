import type { ReactNode } from "react";
import Link from "next/link";
import type { EditionData, MarketPart, Story } from "@/lib/daily/types";
import { signedCr } from "@/lib/daily/format";
import { storiesAfterLead } from "@/lib/daily/stories";
import { NiftyChart } from "./NiftyChart";
import { CELL, CompanyName, Go, Kicker, Label, Num, Out, Pct, RULED, Signed, Txt, dayDate, dayMid, dayShort, grouped, industryName, timeOf } from "./ui";

function Stat({ label, value, children }: { label: string; value: ReactNode; children: ReactNode }) {
  return (
    <div className={CELL}>
      <Label className="block">{label}</Label>
      <span className="block whitespace-nowrap font-mono text-story font-medium tabular-nums">{value}</span>
      {children}
    </div>
  );
}

/** The six figures under the chart: Nifty, Sensex, India VIX, breadth, FII and DII (3×2; 2×3 on phones). */
function Stats({ m }: { m: MarketPart }) {
  const flow = (f: { day: number; month: number } | null) =>
    f ? (
      <>
        <Signed text={signedCr(f.day)} v={f.day} className="block text-story font-medium" />
        <Label className="whitespace-nowrap">Month so far {signedCr(f.month)}</Label>
      </>
    ) : (
      <Label>not published by NSE at press time</Label>
    );
  return (
    <div className="mt-3.5 overflow-hidden border-t border-line">
      <div className={`${RULED} grid-cols-2 sm:grid-cols-3`}>
        <Stat label="Nifty 50" value={m.nifty != null ? grouped(m.nifty) : "not available"}>
          <Pct v={m.niftyPct} className="text-label" />
        </Stat>
        <Stat label="Sensex" value={m.sensex != null ? grouped(m.sensex) : "not available"}>
          <Pct v={m.sensexPct} className="text-label" />
        </Stat>
        <Stat label="India VIX" value={m.vix != null ? grouped(m.vix, 2) : "not available"}>
          {m.vix != null ? <Pct v={m.vixPct} className="text-label" /> : <Label>not published by NSE at press time</Label>}
        </Stat>
        <Stat label="NSE breadth" value={m.breadth ? `${grouped(m.breadth.up)} : ${grouped(m.breadth.down)}` : "not available"}>
          <Label>up : down</Label>
        </Stat>
        <div className={CELL}>
          <Label className="block">FII net, cash</Label>
          {flow(m.fii)}
        </div>
        <div className={CELL}>
          <Label className="block">DII net, cash</Label>
          {flow(m.dii)}
        </div>
      </div>
    </div>
  );
}

/** Closed days: "Markets were closed on <day>; last close <date>: Nifty <x>, Sensex <y>", the date linked to that close's edition when it was published. */
function ClosedLine({ covers, closed }: { covers: string; closed: NonNullable<EditionData["closed"]> }) {
  const parts = [
    closed.nifty != null ? (
      <span key="n">
        Nifty <Num>{grouped(closed.nifty)}</Num>
        {closed.niftyPct != null && (
          <>
            {" "}
            (<Pct v={closed.niftyPct} />)
          </>
        )}
      </span>
    ) : null,
    closed.sensex != null ? (
      <span key="s">
        Sensex <Num>{grouped(closed.sensex)}</Num>
        {closed.sensexPct != null && (
          <>
            {" "}
            (<Pct v={closed.sensexPct} />)
          </>
        )}
      </span>
    ) : null,
  ].filter(Boolean);
  return (
    <p className="mt-4 border-y border-line py-3">
      Markets were closed on {dayMid(covers)}; last close{" "}
      {closed.lastEdition && /^\d{4}-\d{2}-\d{2}$/.test(closed.lastEdition) ? (
        <Link href={`/daily/${closed.lastEdition}`} className="font-medium text-accent hover:underline">
          {dayShort(closed.lastClose)}
        </Link>
      ) : (
        dayShort(closed.lastClose)
      )}
      {parts.length ? ": " : "."}
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 && ", "}
          {p}
        </span>
      ))}
      {parts.length ? "." : ""}
    </p>
  );
}

/** One top story: its industry (linked to the map), the headline (linked out to the publisher), source, time and company. */
function StoryItem({ s }: { s: Story }) {
  const time = timeOf(s.publishedAt);
  return (
    <li className="border-b border-line py-3 first:pt-0">
      {s.sectorSlug && <Go href={`/sector/${s.sectorSlug}`}>{industryName(s.sectorSlug)}</Go>}
      <h3 className="my-0.5 font-display text-story font-medium leading-snug text-pretty [overflow-wrap:anywhere]">
        <Out href={s.url}>
          <Txt>{s.headline}</Txt>
        </Out>
      </h3>
      {/* Phones: every byline row is at least 40 px tall, with or without a company link, so card spacing is even. */}
      <p className="max-sm:flex max-sm:min-h-10 max-sm:items-center">
        <Label>
          {s.source}
          {time && (
            <>
              , <span className="whitespace-nowrap">{time}</span>
            </>
          )}
          {s.companyName && s.companySlug ? (
            <>
              {" · "}
              <CompanyName name={s.companyName} slug={s.companySlug} className="text-accent" tall />
            </>
          ) : null}
        </Label>
      </p>
    </li>
  );
}

/** Page one: the lead (headline, dek, Nifty chart and stats, or the closed-day line) beside the first top stories, the rest under the lead. */
export function PageOne({ data, covers, marketDay }: { data: EditionData; covers: string; marketDay: boolean }) {
  const m = data.market;
  // A story that leads the page is not listed again under Top stories.
  const stories = storiesAfterLead(data);
  const month = m?.niftyMonth ?? [];
  const first = month[0];
  const last = month[month.length - 1];
  if (!data.lead && !m && !stories.length && !data.closed) return null;
  // Beside the lead go as many stories as its height holds (the chart and figures take about five); the
  // rest run in two columns under the lead, so the left column has no empty space below the figures.
  const beside = month.length >= 2 ? 5 : m ? 3 : 2;
  const side = stories.slice(0, beside);
  const more = stories.slice(beside);
  return (
    <div id="p1" className="scroll-mt-36 grid grid-cols-1 border-b border-line pb-6 pt-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <div className="lg:col-start-1 lg:row-start-1 lg:pr-7">
        <Kicker>{marketDay ? `Markets · ${dayMid(covers)}'s close` : `The day's news · ${dayMid(covers)}`}</Kicker>
        {data.lead && (
          <>
            <h2 className="mb-2.5 font-display text-lead font-bold text-balance [overflow-wrap:anywhere]">
              {/* A story lead opens the story at its publisher, as the top stories do. */}
              {data.lead.storyUrl ? (
                <Out href={data.lead.storyUrl}>
                  <Txt>{data.lead.headline}</Txt>
                </Out>
              ) : (
                <Txt>{data.lead.headline}</Txt>
              )}
            </h2>
            {data.lead.dek && (
              <p className="mb-3.5 max-w-[66ch] text-ink-soft">
                <Txt>{data.lead.dek}</Txt>
              </p>
            )}
          </>
        )}
        {month.length >= 2 && first && last && (
          <>
            <NiftyChart
              points={month}
              label={`Nifty 50 closes, ${dayDate(first.day)} to ${dayDate(last.day)}, from ${grouped(first.close)} to ${grouped(last.close)}`}
            />
            <p className="mt-1.5 text-label text-ink-soft">Nifty 50, daily closes over the past month. Source: NextResearch price store.</p>
          </>
        )}
        {m && <Stats m={m} />}
        {!marketDay && data.closed && <ClosedLine covers={covers} closed={data.closed} />}
      </div>
      {side.length > 0 && (
        <aside aria-label="Top stories" className="mt-5 border-t border-line pt-5 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
          <Kicker>Top stories</Kicker>
          <ul className="m-0 list-none p-0">
            {side.map((s) => (
              <StoryItem key={s.url} s={s} />
            ))}
          </ul>
        </aside>
      )}
      {more.length > 0 && (
        <section aria-label="More top stories" className="lg:col-start-1 lg:row-start-2 lg:pr-7 lg:pt-6">
          <ul className="m-0 grid list-none grid-cols-1 gap-x-7 p-0 sm:grid-cols-2 [&>li:first-child]:pt-3 sm:[&>li:nth-child(2)]:pt-3 lg:[&>li:first-child]:pt-0 lg:[&>li:nth-child(2)]:pt-0">
            {more.map((s) => (
              <StoryItem key={s.url} s={s} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
